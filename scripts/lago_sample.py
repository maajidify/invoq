"""Price Invoq's sample in the local upstream Lago demo. Run with uv run python."""
import os
import sys
import time
from pathlib import Path

import httpx

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from main import DealSpec, SAMPLE_SPEC, meter_unit_size


def reconcile():
    usage = DealSpec.model_validate(SAMPLE_SPEC).metered_usage
    size = meter_unit_size(usage.unit_label)
    api = httpx.Client(base_url="http://127.0.0.1:3001/api/v1",
                       headers={"Authorization": "Bearer " + os.environ["LAGO_API_KEY"]})
    code = "invoq-sample-inference"
    plan = "invoq-sample-graduated-v1"

    def ensure(path, key, payload):
        response = api.get(f"{path}/{key}")
        if response.status_code == 404:
            response = api.post(path, json=payload)
        if response.is_error:
            raise RuntimeError(f"{path}: {response.status_code} {response.text[:500]}")
        response.raise_for_status()
        return response.json()

    metric = ensure("billable_metrics", code, {"billable_metric": {
        "name": "Invoq inference units", "code": code, "aggregation_type": "sum_agg", "field_name": "units"}})
    ranges = []
    start = 0
    for tier in usage.tiers:
        end = tier.up_to // size if tier.up_to is not None else None
        ranges.append({"from_value": start, "to_value": end, "flat_amount": "0", "per_unit_amount": str(tier.unit_amount_usd)})
        if end is not None:
            start = end + 1
    ensure("plans", plan, {"plan": {"name": "Invoq usage reconciliation", "code": plan,
        "interval": "monthly", "pay_in_advance": False, "amount_cents": 0, "amount_currency": "USD",
        "charges": [{"billable_metric_id": metric["billable_metric"]["lago_id"],
                     "charge_model": "graduated", "pay_in_advance": False, "properties": {"graduated_ranges": ranges}}]}})
    api.post("customers", json={"customer": {"external_id": plan, "name": "Invoq sample", "currency": "USD"}}).raise_for_status()
    ensure("subscriptions", plan, {"subscription": {"external_id": plan, "external_customer_id": plan, "plan_code": plan}})
    for _ in range(2):
        r = api.post("events", json={"event": {"external_subscription_id": plan, "transaction_id": plan + "-500",
                     "code": code, "properties": {"units": 500 // size}}})
        if r.status_code == 422 and "value_already_exist" in r.json().get("error_details", {}).get("transaction_id", []):
            continue
        r.raise_for_status()
    for _ in range(30):
        r = api.get(f"customers/{plan}/current_usage", params={"external_subscription_id": plan, "apply_taxes": "false"})
        r.raise_for_status()
        if r.json()["customer_usage"]["amount_cents"] == 25:
            print("Lago priced 500 sample events at USD 0.25 after replaying the same transaction.")
            return
        time.sleep(1)
    raise RuntimeError("Lago did not report the expected 25 cents.")


if __name__ == "__main__":
    reconcile()
