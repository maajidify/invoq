import os
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

from fastapi.testclient import TestClient

import main


class VendorAccess(TestCase):
    def test_deal_belongs_only_to_the_account_that_created_it(self):
        with TemporaryDirectory() as directory, patch.dict(os.environ, {"DATABASE_URL": ""}), patch.object(
            main, "DATABASE_PATH", Path(directory) / "test.db"
        ), TestClient(main.app, headers={"X-Invoq-Request": "1"}) as client:
            self.assertEqual(client.post("/api/parse-contract", data={"sample_id": "sample-a"}).status_code, 401)
            with patch.dict(main.app.dependency_overrides, {main.vendor_id: lambda: "first-vendor"}):
                created = client.post("/api/parse-contract", data={"sample_id": "sample-a"})
                self.assertEqual(created.status_code, 200)
                deal_id = created.json()["deal_id"]
                self.assertEqual(client.get(f"/api/deal/{deal_id}").status_code, 200)

            with patch.dict(main.app.dependency_overrides, {main.vendor_id: lambda: "second-vendor"}):
                self.assertEqual(client.get(f"/api/deal/{deal_id}").status_code, 404)
                self.assertEqual(client.get(f"/api/deal/{deal_id}/billing").status_code, 404)
                operations = {
                    "provision-stripe": {"billing_email": "demo@example.com", "billing_address": {
                        "line1": "1 Test St", "city": "Boston", "postal_code": "02101"
                    }},
                    "simulate-usage": {"event_id": "test-meter-event"},
                    "send-invoice-email": {"recipient": "demo@example.com"},
                }
                for path, fields in operations.items():
                    with self.subTest(path=path):
                        response = client.post(f"/api/{path}", json={"deal_id": deal_id, **fields})
                        self.assertEqual(response.status_code, 404)
