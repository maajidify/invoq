import hashlib
import hmac
import json
import os
import tempfile
import time
from pathlib import Path
from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import patch

from fastapi.testclient import TestClient

import main


class StripeWorkflow(TestCase):
    def setUp(self):
        self.secret = os.urandom(24).hex()
        directory = self.enterContext(tempfile.TemporaryDirectory())
        self.enterContext(patch.dict(os.environ, {"DATABASE_URL": "", "STRIPE_SECRET_KEY": "sk_test_mock",
                                                  "STRIPE_WEBHOOK_SECRET": self.secret}))
        self.enterContext(patch.object(main, "DATABASE_PATH", Path(directory) / "test.db"))
        self.enterContext(patch.dict(main.app.dependency_overrides, {main.vendor_id: lambda: "vendor"}))
        self.client = self.enterContext(TestClient(main.app))
        self.header = {"X-Invoq-Request": "1"}
        deal = self.client.post("/api/parse-contract", data={"sample_id": "sample-a"}, headers=self.header).json()
        self.id = deal["deal_id"]
        self.state = dict(invoice_status="open", customer_id="cus_test", setup_invoice_id="in_test",
                          meter_id="meter", meter_event_name="demo", metered_price_id="price", subscription_id="sub")
        main.persist_stripe_state(self.id, self.state, "provisioned")

    def deliver(self, event_id, kind, invoice="in_test", valid=True):
        now = int(time.time())
        body = json.dumps(dict(object="event", id=event_id, type=kind, created=now, livemode=False,
                              data={"object":{"id":invoice,"customer":"cus_test","metadata":{"deal_id":self.id}}})).encode()
        sig = hmac.new(self.secret.encode(), str(now).encode()+b"."+body, hashlib.sha256).hexdigest()
        return self.client.post("/api/webhooks/stripe", content=body, headers={"Stripe-Signature":f"t={now},v1={sig if valid else 'invalid'}"})

    def test_signature_duplicate_order_and_invoice_matching(self):
        status_url = f"/api/deal/{self.id}/payment-status"
        self.assertEqual(self.deliver("bad", "invoice.paid", valid=False).status_code, 400)
        self.deliver("unrelated", "invoice.paid", invoice="in_other")
        self.assertEqual(self.client.get(status_url).json()["status"], "open")
        self.assertEqual(self.deliver("failure", "invoice.payment_failed").json()["status"], "processed")
        self.assertEqual(self.client.get(status_url).json()["status"], "payment_failed")
        self.assertEqual(self.deliver("paid", "invoice.paid").json()["status"], "processed")
        self.assertEqual(self.deliver("paid", "invoice.paid").json()["status"], "duplicate_ignored")
        self.deliver("late", "invoice.payment_failed")
        self.assertEqual(self.client.get(status_url).json()["status"], "paid")
        self.assertEqual(self.client.post("/api/simulate-usage", json={}).status_code, 403)

    def test_partial_burst_retry_then_read_only_refresh(self):
        req = {"deal_id":self.id, "event_id":"one-demo-burst"}
        record = SimpleNamespace(to_dict=lambda: {"pricing":{"price_details":{"price":"price"}}, "amount":100,
            "quantity":20,"pretax_credit_amounts":[{"type":"discount","amount":12},{"type":"credit_balance_transaction","amount":88}]})
        preview = SimpleNamespace(id="preview", total=30000, lines=SimpleNamespace(data=[record],has_more=False))
        create = self.enterContext(patch.object(main.stripe.billing.MeterEvent,"create",
            side_effect=[True,main.stripe.APIConnectionError("timeout"),True]))
        self.enterContext(patch.object(main.stripe.Invoice, "create_preview", return_value=preview))
        self.enterContext(patch.object(main.time, "sleep"))
        summaries = self.enterContext(patch.object(main.stripe.billing.Meter,"list_event_summaries",
            side_effect=[SimpleNamespace(data=[]),SimpleNamespace(data=[]),SimpleNamespace(data=[SimpleNamespace(aggregated_value=20)])]))
        self.assertEqual(self.client.post("/api/simulate-usage",json=req,headers=self.header).status_code,502)
        result=self.client.post("/api/simulate-usage",json=req,headers=self.header).json()
        self.assertEqual(result["summary"]["status"],"processing")
        refresh=self.client.get(f"/api/deal/{self.id}/usage/one-demo-burst").json()
        self.assertEqual(refresh["summary"]["status"],"counted")
        self.assertEqual(refresh["preview"]["credits_expected_usd"],"0.88")
        self.assertEqual([c.kwargs["payload"]["value"] for c in create.call_args_list],["12","8","8"])
        self.assertEqual(create.call_args_list[1],create.call_args_list[2])
        self.assertNotEqual(create.call_args_list[0].kwargs["identifier"],create.call_args_list[1].kwargs["identifier"])
        self.assertEqual(summaries.call_args.kwargs["start_time"]%60,0)
