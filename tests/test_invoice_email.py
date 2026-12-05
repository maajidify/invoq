import os
from unittest import TestCase
from unittest.mock import patch

import httpx
from fastapi import HTTPException

import main


class InvoiceEmail(TestCase):
    def setUp(self):
        self.record = {
            "status": "provisioned",
            "spec": main.SAMPLE_SPEC,
            "stripe": {
                "setup_invoice_id": "in_test",
                "hosted_invoice_url": "https://invoice.stripe.com/example",
                "portal_url": "https://invoq.golnk.in/portal/example",
            },
        }
        self.request = main.EmailRequest(deal_id="test-deal-123", recipient="buyer@example.com")
        self.enterContext(patch.object(main, "load_record", return_value=self.record))
        self.enterContext(patch.dict(os.environ, {"SMTP_HOST": "", "RESEND_API_KEY": "", "RESEND_FROM": ""}))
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
