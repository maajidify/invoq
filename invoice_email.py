"""Buyer-facing setup invoice message, shared by Resend, SMTP and previews."""
from __future__ import annotations

from datetime import datetime, timezone
from decimal import Decimal
from html import escape
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from main import DealSpec, Evidence
    from stripe import Invoice


def citation(source: Evidence) -> str:
    return f"{source.clause_id} · page {source.page}"


def render_invoice_email(spec: DealSpec, state: dict, portal_url: str, invoice: Invoice | None) -> tuple[str, str, str]:
    reference = (invoice.number if invoice else None) or state["setup_invoice_id"]
    subject = f"Invoq · Setup invoice {reference}"
    invoice_url = (invoice.hosted_invoice_url if invoice else None) or state.get("hosted_invoice_url")
    total = sum((fee.amount_usd for fee in spec.one_time_fees), Decimal("0"))
    amount_label = "Contract setup total"
    action = "View Stripe invoice"
    details = [f"Net {spec.client.payment_terms_days} · {citation(spec.client.payment_terms_evidence)}"]
    if invoice:
        details.insert(0, f"Invoice status · {invoice.status.capitalize()}")
        if invoice.status == "open":
            amount_label = "Amount remaining"
            total = Decimal(invoice.amount_remaining) / 100
            if total > 0:
                action = "Pay setup invoice"
            if invoice.due_date:
                due = datetime.fromtimestamp(invoice.due_date, timezone.utc)
                details.insert(0, f"Due {due:%d %b %Y} (UTC)")
        elif invoice.status == "paid":
            amount_label = "Amount paid"
            total = Decimal(invoice.amount_paid) / 100
    amount = f"${total:,.2f} USD"

    # Keep both MIME parts in the same reading order and use the same source values.
    text = ["Invoq Billing · Stripe sandbox", subject, f"Billed to {spec.client.name}",
            f"{amount_label} · {amount}", *details]
    if invoice_url:
        text.append(f"{action}: {invoice_url}")

    sections = []
    fee_rows = [(fee.label, f"${fee.amount_usd:,.2f}", citation(fee)) for fee in spec.one_time_fees]
    if fee_rows:
        sections.append(("Setup charges", fee_rows))
    schedule = []
    start = 1
    for phase in spec.subscription_phases:
        months = phase.duration_months
        if months is None:
            period = f"Month {start} onward"
        elif months == 1:
            period = f"Month {start}"
        else:
            period = f"Months {start}–{start + months - 1}"
        schedule.append((f"{period} · {phase.label}", f"${phase.monthly_amount_usd:,.2f} / month", citation(phase)))
        start += months or 0
    sections.append(("Subscription schedule", schedule))

    usage = spec.metered_usage
    usage_rows = []
    lower = 1
    for tier in usage.tiers:
        limit = tier.up_to
        band = f"{lower:,}–{limit:,} events" if limit is not None else f"{lower:,} events onward"
        rate = format(tier.unit_amount_usd, ",.8f").rstrip("0")
        dollars, cents = rate.split(".")
        usage_rows.append((band, f"${dollars}.{cents.ljust(2, '0')} per {usage.unit_label}", citation(usage)))
        if limit is not None:
            lower = limit + 1
    sections.append(("Graduated usage rates", usage_rows))
    if spec.credit_commitments:
        sections.append(("Credits for metered usage", [
            (credit.label, f"${credit.amount_usd:,.2f} grant", citation(credit)) for credit in spec.credit_commitments
        ]))

    blocks = []
    for title, rows in sections:
        if title == "Subscription schedule":
            note = "Subscriptions and metered usage are billed separately from this setup invoice."
            blocks.append(f'<p style="margin:28px 0 0;color:#484450">{note}</p>')
            text.extend(["", note])
        text.extend(["", title])
        html_rows = []
        for label, value, source in rows:
            text.append(f"{label} · {value} ({source})")
            html_rows.append(f"""<tr><th scope="row" align="left" style="padding:10px 8px 10px 0;border-top:1px solid #e4e1ea;font-weight:normal">
                {escape(label)}<br><small style="color:#575263">{escape(source)}</small></th>
                <td align="right" style="padding:10px 0 10px 6px;border-top:1px solid #e4e1ea;vertical-align:top">{escape(value)}</td></tr>""")
        blocks.append(f"""<h2 style="margin:24px 0 8px;font-size:18px">{title}</h2>
            <table aria-label="{title}" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">{''.join(html_rows)}</table>""")

    text.extend(["", "Contract excerpts"])
    excerpts = []
    for source in [*spec.one_time_fees, spec.client.payment_terms_evidence]:
        text.append(f"{citation(source)} · “{source.verbatim_quote}”")
        excerpts.append(f'<p style="margin:12px 0"><strong>{escape(citation(source))}</strong><br>“{escape(source.verbatim_quote)}”</p>')
    portal_link = ""
    if portal_url:
        text.extend(["", f"Client billing portal: {portal_url}"])
        portal_link = f'<p style="margin:24px 0 0"><a href="{escape(portal_url)}" style="color:#47358c">Open client billing portal</a></p>'
    button = ""
    if invoice_url:
        button = f'<p style="margin:16px 0 0"><a href="{escape(invoice_url)}" style="display:inline-block;background:#332953;color:white;text-decoration:none;border:12px solid #332953;border-radius:6px;font-weight:bold">{action}</a></p>'
    body = f"""<!doctype html><html lang="en"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1"><title>{escape(subject)}</title></head>
    <body style="margin:0;background:#f4f3f6;color:#24202c;font:15px/1.5 Arial,Helvetica,sans-serif">
    <div style="max-width:580px;margin:auto;padding:20px;background:#fff;overflow-wrap:anywhere">
    <p style="margin:0 0 18px;font-size:15px"><strong>Invoq Billing</strong> &nbsp;·&nbsp; Stripe sandbox</p>
    <h1 style="margin:0;font:32px Georgia,serif">Setup invoice</h1>
    <p style="margin:6px 0 18px">{escape(reference)}<br>Billed to <strong>{escape(spec.client.name)}</strong></p>
    <div style="background:#f2eff8;padding:18px;border-radius:8px">
    {amount_label}<br><strong style="font-size:28px">{amount}</strong>
    <p style="margin:8px 0;color:#484450">{'<br>'.join(map(escape, details))}</p>{button}</div>
    {''.join(blocks)}
    <h2 style="margin:26px 0 4px;font-size:18px">Contract excerpts</h2>{''.join(excerpts)}
    {portal_link}</div></body></html>"""
    return subject, body, "\n".join(text)
