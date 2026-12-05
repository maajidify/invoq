<div align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=12,13,14&height=190&section=header&text=Invoq&fontSize=58&fontColor=ffffff&fontAlignY=38&desc=Contract%20terms%2C%20verified%20before%20they%20become%20billing.&descAlignY=60&descSize=16" alt="Invoq — Contract terms, verified before they become billing" width="100%" />

  ![Python 3.12](https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white)
  ![FastAPI](https://img.shields.io/badge/API-FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
  ![uv](https://img.shields.io/badge/packages-uv-DE5FE9?style=flat-square)
  ![Stripe test mode](https://img.shields.io/badge/Stripe-test%20mode-635BFF?style=flat-square&logo=stripe&logoColor=white)
</div>

Invoq turns commercial terms in an enterprise contract into a reviewable Stripe Billing setup. It extracts cited terms, checks each value against the source PDF, and requires human approval before creating Stripe objects.

> Built for Indian SaaS and services teams billing enterprise customers abroad in USD.

## What it does

<table>
  <tr>
    <td width="50%" valign="top">
      <strong>Read the contract</strong><br />
      Extract page-aware text and tables from PDFs, then produce a structured proposal with Groq.
    </td>
    <td width="50%" valign="top">
      <strong>Check the evidence</strong><br />
      Verify quotes, values, currency, buyer country, phase durations, and usage tiers before approval.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>Provision Stripe Billing</strong><br />
      Create test-mode customers, prices, a usage meter, a subscription schedule, credits, and a setup invoice.
    </td>
    <td width="50%" valign="top">
      <strong>Hand off to the client</strong><br />
      Share the hosted invoice and read-only portal, refresh payment status, and simulate metered usage.
    </td>
  </tr>
</table>

## How the pipeline works

```mermaid
graph LR
    A[PDF upload or sample] --> B[FastAPI intake]
    B --> C[pdfplumber pages and tables]
    C --> D{Source}
    D -->|Uploaded PDF| E[Groq structured extraction]
    D -->|Known sample| F[Sample extraction]
    E --> G[Pydantic schema]
    F --> G
    G --> H[Deterministic evidence audit]
    H --> I[(SQLite deal record)]
    H -->|All checks pass + approval| J[Stripe Billing test mode]
    J --> K[Invoice, portal, usage preview]
```

The model proposes contract terms; deterministic Python validates and compiles them. A passing audit is required server-side, so browser state alone cannot unlock provisioning.

## Quick start

Requires Python 3.12 and [uv](https://docs.astral.sh/uv/).

```bash
uv sync
cp .env.example .env
uv run uvicorn main:app --reload
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000). Set `NEON_AUTH_BASE_URL` to your branch’s Managed Better Auth URL, then enable the Google provider as described under Vendor access. Choose a PDF or load the built-in sample. The sample uses a known extraction and works without provider keys; uploaded contracts require `FIREWORKS_API_KEY` or `GROQ_API_KEY`.

Set `STRIPE_SECRET_KEY` to a **test-mode** key to enable provisioning, usage simulation, and live invoice status. Never use a live-mode key with this demo. Visit `/api/docs` for the interactive API reference and `/healthz` for service status.

## Deploy on Cloudflare and Render

Cloudflare serves the UI at `invoq.golnk.in`. Its Worker forwards API, health, OpenAPI and portal requests to FastAPI on Render. Neon Postgres stores the deal evidence and Stripe object IDs across API restarts.

1. Create the Render service from [the Invoq Blueprint](https://dashboard.render.com/blueprint/new?repo=https://github.com/maajidify/invoq). Enter the pooled Neon `DATABASE_URL`, the Fireworks key and the Stripe sandbox key in Render. Set `FIREWORKS_MODEL` there if your Fireworks deployment requires a specific model.
2. Open `/healthz` on the HTTPS service URL assigned by Render. From the repo root, run `wrangler secret put API_ORIGIN` and enter that service origin. Deploy with `wrangler deploy`. The origin binding survives later Git builds.
3. Open [public API health](https://invoq.golnk.in/healthz), then load the sample, approve provisioning and open the portal. Restart the Render service and reopen the same portal to verify persistence. Free Render services can take about a minute to wake after 15 idle minutes.

## Configuration

Copy `.env.example` to `.env`; keep `.env` out of Git.

| Variable | Required for | Notes |
| --- | --- | --- |
| `GROQ_API_KEY` | Uploaded PDF extraction | Sample contract does not call Groq. |
| `GROQ_MODEL` | Uploaded PDF extraction | Defaults to `openai/gpt-oss-120b` for strict JSON Schema output. |
| `STRIPE_SECRET_KEY` | Stripe operations | Use a Stripe test-mode key only. |
| `FIREWORKS_API_KEY`, `FIREWORKS_MODEL` | Uploaded PDF extraction | Fireworks takes precedence when configured. |
| `DATABASE_URL` | Hosted persistence | Pooled Neon PostgreSQL connection string with TLS. Local runs read the Neon CLI’s `.env.local`; deployment uses the Render environment. |
| `DATABASE_PATH` | Persistence | Defaults to `./invoq.db` (SQLite). |
| `BASE_URL` | Public portal links | Set this to the deployed HTTPS origin. |
| `RESEND_API_KEY`, `RESEND_FROM` | Invoice email through Resend | The default sender is `Invoq Billing <billing@invoq.golnk.in>`. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Email delivery | Optional alternative when Resend is unconfigured. Without either provider the app shows a preview. |

### Sending invoice emails from the deployed app

Add `invoq.golnk.in` in Resend and publish the DNS records Resend provides in Cloudflare. Once Resend verifies the domain, create a sending-only key scoped to it and save the key as `RESEND_API_KEY` on the Render service `invoq-api`. Apply the environment change. Check `/healthz` for `invoice_email_mode` set to `resend`. This field reports the configured transport. The Resend email log shows delivery outcomes.

In the provisioned deal, enter a recipient and select **Send invoice email**. The message includes the cited setup fees, hosted Stripe invoice and client portal link. Resend deduplicates identical invoice email requests for 24 hours.

## Vendor access

Neon Managed Better Auth handles Google sign-in for new and returning vendors. Configure the branch’s auth URL as `NEON_AUTH_BASE_URL` on Render and add the public HTTPS origin to Neon’s trusted domains. For local development, trust the local origin and set `BASE_URL` to that same origin. Vendor API requests use an HTTP-only session cookie. Send `X-Invoq-Request: 1` on API POST requests.

The landing page links to `/sign-in`. To enable Google on the public site, register a Google Web OAuth client with authorized redirect URI `{NEON_AUTH_BASE_URL}/callback/google`, configure that client in Neon’s Google provider settings, and set `INVOQ_GOOGLE_SIGN_IN=true` on Render. Local team testing can use Neon’s shared Google client with the same flag. Neon verifies Google’s response and Invoq exchanges the one-time verifier for its HTTP-only session.

Every new deal belongs to the account that parsed it. Historical deals have no recorded owner and need an explicit ownership assignment for vendor access. Existing tokenized client portal URLs remain usable.

## API

| Route | Purpose |
| --- | --- |
| `POST /api/parse-contract` | Parse a multipart `pdf_file` or `sample_id=sample-a`; return extracted terms and trust audit. |
| `GET /api/sample-pdf/sample-a` | Download the generated sample contract PDF. |
| `GET /api/deal/{deal_id}` | Retrieve a saved deal review and provisioning state. |
| `POST /api/provision-stripe` | Recheck the saved audit and provision after approval. |
| `POST /api/simulate-usage` | Submit 2,000 raw events in two idempotent batches and check the meter summary and upcoming invoice. |
| `GET /api/deal/{deal_id}/billing` | Refresh the Stripe setup invoice’s status. |
| `POST /api/send-invoice-email` | Send a clause-cited email through Resend or SMTP, or return a preview. |
| `GET /api/deal/{deal_id}/usage/{burst_id}` | Refresh the Stripe summary and invoice preview without submitting usage. |
| `POST /api/webhooks/stripe` | Verify Stripe’s signature and record sandbox invoice payment outcomes. |
| `GET /api/deal/{deal_id}/payment-status` | Read the vendor’s latest persisted payment status. |
| `GET /portal/{token}` | Open the client’s read-only invoice status page. |
| `GET /healthz` | Check service availability and provider configuration flags. |

## Stripe sandbox demo

Register the snapshot events `invoice.paid` and `invoice.payment_failed` at `https://invoq.golnk.in/api/webhooks/stripe` in the same Stripe sandbox used for provisioning. Save the endpoint signing secret as `STRIPE_WEBHOOK_SECRET` on the API service. For local tests, use `stripe listen --events invoice.paid,invoice.payment_failed --forward-to localhost:8000/api/webhooks/stripe` and use the listener’s signing secret locally.

1. Provision a sample deal and open the hosted setup invoice. Try the declined test card `4000 0000 0000 0002`, then pay with `4242 4242 4242 4242`. Use a future expiry and a three-digit CVC. Watch the invoice badge in the vendor workspace and inspect the two deliveries in Stripe Workbench. Resending the same event returns `duplicate_ignored`.
2. Choose **Simulate 2,000 events**. The sample reports 1,200 and 800 raw events as 12 and 8 billable units. The summary is the Stripe total for that customer, meter and UTC minute. Use **Refresh summary & preview** while Stripe aggregates usage. The preview shows the invoice-period metered quantity, charges and projected billing credits, which can update after the summary.
3. Check the hosted invoice against its Stripe invoice record. Invoq uses Stripe Hosted Invoices for settlement.

## Current boundaries

- Stripe calls use test mode and require a valid sandbox key and compatible account capabilities.
- The invoice preview reports estimated totals and expected credit application. It does not prove a credit grant was consumed; that requires a finalized usage invoice and confirmation from Stripe billing records.
- Scanned PDFs and OCR are not supported. PDFs are limited to 20 MB and 30 pages.
- The sample extraction is a known fixture. Uploaded contracts use Groq and can be blocked when evidence or schema checks fail.
- Invoq checks commercial evidence; it does not provide legal advice or approve contracts on the vendor’s behalf.

## Project files

```text
Invoq/
├── main.py          # FastAPI app, extraction, trust audit, Stripe and email flows
├── index.html       # Upload, review, approval, and billing interface
├── pyproject.toml   # Runtime dependencies
├── uv.lock          # Resolved dependency lockfile
├── .env.example     # Local configuration template
└── INVOQ_PLAN.md    # Product scope and implementation plan
```

See [INVOQ_PLAN.md](INVOQ_PLAN.md) for the full product scope, trust model, billing workflow, and demo plan.
