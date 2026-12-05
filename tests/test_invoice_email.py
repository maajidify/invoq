import os
from copy import deepcopy
from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import patch

import httpx
from fastapi import HTTPException

import main


class InvoiceEmail(TestCase):
    def setUp(self):
        self.record = {
            "status": "provisioned",
            "spec": deepcopy(main.SAMPLE_SPEC),
            "stripe": {
                "setup_invoice_id": "in_test",
                "hosted_invoice_url": "https://invoice.stripe.com/example",
                "portal_url": "https://invoq.golnk.in/portal/example",
            },
        }
        self.request = main.EmailRequest(deal_id="test-deal-123", recipient="buyer@example.com")
        self.enterContext(patch.object(main, "load_record", return_value=self.record))
        self.enterContext(patch.dict(os.environ, {"SMTP_HOST": "", "RESEND_API_KEY": "", "RESEND_FROM": "", "STRIPE_SECRET_KEY": ""}))
        self.post = self.enterContext(patch.object(main.httpx, "post"))

    def send(self):
        return main.send_invoice_email(self.request, "vendor")

    def test_preview_needs_no_provider(self):
        result = self.send()
        self.assertEqual(result["mode"], "preview")
        self.assertFalse(result["sent"])
        self.post.assert_not_called()

    def test_resend_payload_and_retry(self):
        os.environ["RESEND_API_KEY"] = "test-key"
        self.post.return_value = httpx.Response(200, json={"id": "test-id"}, request=httpx.Request("POST", "https://api.resend.com/emails"))
        self.assertEqual(self.send()["status"], "queued")
        self.send()
        first, second = self.post.call_args_list
        self.assertEqual(first, second)
        self.assertTrue(first.kwargs["headers"]["Idempotency-Key"])
        payload = first.kwargs["json"]
        self.assertEqual(payload["from"], "Invoq Billing <billing@invoq.golnk.in>")
        self.assertEqual(payload["to"], [self.request.recipient])
        for body in (payload["html"], payload["text"]):
            self.assertIn(main.SAMPLE_SPEC["one_time_fees"][0]["clause_id"], body)
            self.assertIn(self.record["stripe"]["hosted_invoice_url"], body)
            self.assertIn(self.record["stripe"]["portal_url"], body)

    def test_uncertain_send_does_not_retry_over_smtp(self):
        os.environ.update(RESEND_API_KEY="test-key", SMTP_HOST="smtp.example.com")
        self.post.side_effect = httpx.ReadTimeout("timeout")
        with patch.object(main.smtplib, "SMTP") as smtp, self.assertRaises(HTTPException) as err:
            self.send()
        self.assertEqual(err.exception.status_code, 502)
        smtp.assert_not_called()

    def test_open_invoice_uses_stripe_balance_and_original_due_date(self):
        invoice = SimpleNamespace(number="ACME-0042", status="open", due_date=1797033600,
                                  amount_remaining=12500, hosted_invoice_url="https://invoice.stripe.com/current")
        os.environ["STRIPE_SECRET_KEY"] = "sk_test_mock"
        with patch.object(main.stripe.Invoice, "retrieve", return_value=invoice):
            result = self.send()
        self.assertIn("ACME-0042", result["subject"])
        for body in (result["html"], result["text"]):
            for term in ("$125.00 USD", "12 Dec 2026", "Pay setup invoice", "$500.00", "Months 1–3",
                         "Month 4 onward", "$300.00 / month", "10,001 events onward", "$150.00 grant", invoice.hosted_invoice_url):
                self.assertIn(term, body)

    def test_paid_invoice_and_fractional_rates(self):
        invoice = SimpleNamespace(number="DEMO-1", status="paid", amount_paid=50000, hosted_invoice_url=None)
        self.record["spec"]["metered_usage"]["tiers"][0]["unit_amount_usd"] = "0.00001250"
        self.record["spec"]["client"]["name"] = "Buyer <International>"
        os.environ["STRIPE_SECRET_KEY"] = "sk_test_mock"
        with patch.object(main.stripe.Invoice, "retrieve", return_value=invoice):
            result = self.send()
        for body in (result["html"], result["text"]):
            self.assertIn("Amount paid", body)
            self.assertIn("$0.0000125 per 100 inference events", body)
            self.assertNotIn("Pay setup invoice", body)
        self.assertIn("Buyer &lt;International&gt;", result["html"])
        self.assertIn("Buyer <International>", result["text"])

    def test_unavailable_invoice_uses_contract_terms(self):
        os.environ["STRIPE_SECRET_KEY"] = "sk_test_mock"
        self.record["spec"]["credit_commitments"] = []
        with patch.object(main.stripe.Invoice, "retrieve", side_effect=main.stripe.APIConnectionError("offline")):
            result = self.send()
        for body in (result["html"], result["text"]):
            self.assertIn("Contract setup total", body)
            self.assertIn("Net 7", body)
            self.assertNotIn("Amount remaining", body)
            self.assertNotIn("Credits for metered usage", body)
