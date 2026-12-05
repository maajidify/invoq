<div align="center">

# Invoq

**Turn a signed contract into a Stripe billing schedule you can trace back to the page.**

[Open the live app](https://invoq.golnk.in/) · [Watch the 40-second demo](https://invoq.golnk.in/media/invoq-demo.mp4) · [Explore the sample](https://invoq.golnk.in/#sample) · [Download its PDF](https://invoq.golnk.in/api/sample-pdf/sample-a)

<!-- readme-gen:start:badges -->
![Stripe sandbox](https://img.shields.io/badge/Stripe-sandbox-635BFF?style=flat-square&logo=stripe&logoColor=white)
![Python 3.12](https://img.shields.io/badge/Python-3.12-306998?style=flat-square&logo=python&logoColor=white)
<!-- readme-gen:end:badges -->

</div>

When a contract moves from $300 to $900 a month, finance needs to know **when the price changes and which clause authorizes it**. Invoq reads the PDF, checks the proposed terms against their source, and lets a vendor approve the Stripe setup. It handles one-time fees, ramp pricing, graduated usage and promotional credits for Indian SaaS and services teams billing overseas customers in USD.

[![Invoq’s public sample showing the $300 ramp subscription beside Section 2.3 on page 1, which limits the rate to the first three months.](docs/images/sample-agreement.png)](https://invoq.golnk.in/#sample)

Built for the Stripe × The Product Folks *Make it Count* buildathon, Track 1 · Usage-Based, “Contracts that bill themselves.”

[One-page project brief](docs/invoq-project-brief.pdf) · [Architecture](#how-the-deployed-services-fit-together) · [Local setup](#run-locally) · [Deployment](#configure-and-deploy) · [API and troubleshooting](#api-and-troubleshooting)

## Try the demo

1. Open **Explore the sample** above and select **Ramp subscription**. The original clause appears beside the price. This preview is public.
2. For the full flow, sign in with Google, select **Review sample agreement**, review the checks, and choose **Approve & provision** with test buyer details. Open the hosted setup invoice to try a sandbox payment.
3. In the vendor workspace, choose **Simulate 2,000 events** once. Use **Refresh summary & preview** to watch Stripe count the usage and calculate the projected credit.

## What the sandbox rehearsal verified

| Check | Observed result |
| --- | --- |
| Declined payment, then successful payment | Stripe delivered signed `invoice.payment_failed` and `invoice.paid` events through the public Cloudflare endpoint. Invoq showed the failure, then the public client portal showed **PAID**. The rehearsal initiated both attempts through the Stripe sandbox API. |
| Two events on a sum meter | The sample sent 1,200 and 800 raw events with distinct identifiers. At 100 events per billable unit, Stripe counted **12 + 8 = 20 units**. The minute summary initially showed zero while Stripe processed the events. |
| Usage and credit reconciliation | The upcoming invoice showed **$1.00** in usage, **$1.00** in projected billing credit and a **$300.00** total for the ramp month. The preview covers the billing period. A finalized usage invoice establishes the actual credit consumed. |

To rehearse the browser payment flow, open the hosted **setup** invoice. Use Stripe’s declined test card `4000 0000 0000 0002`, then `4242 4242 4242 4242` with a future expiry and a three-digit CVC. Watch the vendor invoice badge and the event deliveries in Stripe Workbench. To demonstrate metering, send one burst and refresh until the summary catches up. The interface shows both event identifiers and the invoice preview ID.

## Follow one contract through billing

The sample agreement is for Acme Robotics. It shows why a single monthly price would miss important terms.

| What the agreement says | What Invoq creates in Stripe |
| --- | --- |
| $500 setup fee, payable within 7 days | A customer, a clause-cited invoice item and a finalized USD invoice with a hosted payment link and Net 7 terms. |
| $300/month for months 1–3, then $900/month | A platform product, two recurring prices and a multi-phase subscription schedule. |
| $0.05 per 100 inference events through 10,000 events, then $0.02 per 100 | A usage product, sum meter and graduated metered price. The compiler converts raw-event thresholds to billable units. |
| $150 in promotional usage credits | A credit grant scoped to the metered price. The setup fee and recurring base fee remain payable. |

1. **Read the agreement.** Sign in with Google, upload a selectable-text PDF, or select **Review sample agreement**. For uploads, pdfplumber reads page text and tables. Fireworks proposes structured terms with a clause ID, page and quotation. The built-in sample uses a fixed extraction so a demo can run without an inference key.
2. **Review the evidence.** Expand a commercial term to see its source. The Python audit checks the cited text and numbers, billing units, tier thresholds, phase durations, payment terms, currency and buyer country. A failed check blocks provisioning on the server. Supported uploads are up to 20 MB and 30 pages and require a text layer.
3. **Approve the Stripe setup.** Enter the buyer’s billing email and address and choose **Approve & provision**. Invoq saves returned Stripe IDs as it creates resources and uses idempotency keys when creating them. The vendor can reopen the deal from its saved link.
4. **Send the buyer their invoice.** The email leads with the setup invoice, remaining balance and payment action when available. It lists setup charges, the subscription schedule, usage tiers, credits and contract excerpts. HTML and plain-text versions include the hosted Stripe invoice and a tokenized client portal. A paid invoice shows the amount paid. Resend accepts the message for delivery, and its email log records the outcome.
5. **Follow the payment and usage.** The client portal shows the setup amount, terms and invoice status. The vendor workspace follows payment notifications and has separate controls to **Simulate 2,000 events** and **Refresh summary & preview**. Refreshing reads Stripe without submitting another event.

## How the deployed services fit together

<!-- readme-gen:start:architecture -->
```mermaid
flowchart LR
    Vendor[Vendor browser] --> Edge[Cloudflare Worker and UI assets]
    Buyer[Buyer] -->|Client portal| Edge
    Edge -->|API and portal requests| API[FastAPI on Render]
    API <-->|Deals and billing records| DB[(Neon Postgres)]
    API <-->|Google sign-in and sessions| Auth[Neon Auth]
    API <-->|Contract text and proposed terms| AI[Fireworks]
    API -->|Approved setup and usage| Stripe[Stripe Billing sandbox]
    Stripe -->|Signed invoice events| Edge
    API -->|Invoice email| Resend
    Resend --> Buyer
    Buyer -->|Hosted invoice payment| Stripe
```
<!-- readme-gen:end:architecture -->

| Component | Responsibility | Source |
| --- | --- | --- |
| React, TypeScript and Tailwind | Landing page, Google sign-in, contract review, approval, payment status and usage simulation. The build bundles the UI, fonts and illustrations into the tracked `index.html`. | [Workspace](frontend/App.tsx) · [Usage controls](frontend/UsageBurst.tsx) · [Build script](frontend/build.mjs) |
| Cloudflare Workers | Serves static assets at the public domain and proxies API, portal and webhook requests to Render. For the webhook, it forwards the original body and Stripe signature. | [Worker](worker/proxy.js) · [Deployment config](wrangler.jsonc) |
| Render and FastAPI | Runs the Python API in Docker with Uvicorn. Handles PDF ingestion, evidence checks, Stripe calls, portal rendering and email dispatch. Python dependencies are locked with uv. | [Backend](main.py) · [Dockerfile](Dockerfile) · [Render Blueprint](render.yaml) |
| Neon Postgres and Neon Auth | Postgres persists deal evidence, vendor ownership, Stripe IDs, usage-burst progress and payment notifications. Managed Better Auth handles Google OAuth. Invoq uses an HTTP-only session cookie and checks deal ownership on vendor requests. | [Auth flow](auth.py) · [Storage and access tests](tests/test_vendor_access.py) |
| Fireworks, pdfplumber and Pydantic | Fireworks extracts terms from page-aware PDF text. Pydantic validates their structure before the deterministic audit. Groq is an alternative when configured without Fireworks. fpdf2 generates the downloadable sample. | [Extraction and verification](main.py) |
| Stripe Billing | Owns the customer, product catalog, prices, meter, schedule, credit grant, hosted invoice and payment record. The API verifies webhook signatures on raw request bytes and persists each event ID once. A delayed failure cannot overwrite a paid outcome. | [Stripe integration](main.py) · [Webhook and retry tests](tests/test_stripe_events.py) |
| Resend | Sends clause-cited email from `billing@invoq.golnk.in` on the verified sending domain. Identical send requests use the same provider idempotency key. SMTP and local preview modes are also available. | [Invoice email renderer](invoice_email.py) · [Email tests](tests/test_invoice_email.py) |

**Optional Lago comparison.** The repository also includes a local experiment using a pinned upstream Lago demo. It prices 500 sample events at $0.25 and replays the transaction to check deduplication. The deployed payment and metering flow uses Stripe. [Lago setup](scripts/setup-lago.sh) · [Comparison script](scripts/lago_sample.py)

## Run locally

Use Python 3.12 and uv. The committed frontend bundle lets you start the app before installing Node dependencies.

```bash
git clone https://github.com/maajidify/invoq.git
cd invoq
cp .env.example .env
uv sync --frozen
uv run uvicorn main:app --reload
```

Open [the local app](http://127.0.0.1:8000) or [the local API docs](http://127.0.0.1:8000/api/docs). Startup creates the database tables. With `DATABASE_URL` unset, local development uses SQLite at `./invoq.db`. The public landing page and sample PDF work immediately. The vendor workspace, including sample review, requires the Google sign-in configuration below.

To edit the frontend, install Node.js and npm, then run the following from the repository root. Reload the page after rebuilding.

```bash
npm ci
npm run build
```

Run the backend suite with `uv run python -m unittest discover -s tests`. It covers Google sign-in, ownership, email formatting and retries, signature verification, duplicate and out-of-order webhooks, and recovery after a partially submitted usage burst. The tests use isolated fixtures and mocked provider calls.

To rebuild the launch video, run `npm ci` and `npm run render` inside [promo-video](promo-video/). Remotion writes the 40-second MP4 to `out/invoq-demo.mp4`. The homepage serves the published copy from [media](media/invoq-demo.mp4).

## Configure and deploy

Use the public HTTPS origin for `BASE_URL` in the deployed app. Use `http://127.0.0.1:8000` for local development. Copy variable names from the [environment example](.env.example).

| Service | Settings | Where they belong |
| --- | --- | --- |
| Neon Postgres | `DATABASE_URL` (pooled PostgreSQL URL with TLS). `DATABASE_PATH` selects a local SQLite file. | Render environment or local server environment |
| Google via Neon Auth | `NEON_AUTH_BASE_URL`, `INVOQ_GOOGLE_SIGN_IN=true`, `BASE_URL` | API environment. Google OAuth client credentials belong in Neon’s Google provider settings. |
| Fireworks or Groq | `FIREWORKS_API_KEY`, optional `FIREWORKS_MODEL` (default `auto`), or `GROQ_API_KEY` and optional `GROQ_MODEL` | API environment for uploaded contracts |
| Stripe | `STRIPE_SECRET_KEY` (sandbox), `STRIPE_WEBHOOK_SECRET` (specific to the endpoint) | API environment |
| Email | `RESEND_API_KEY`, optional `RESEND_FROM`. SMTP mode uses `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and `SMTP_FROM`. | API environment. Leaving both transports unconfigured enables preview mode. |
| Cloudflare | `API_ORIGIN` set to the Render service’s HTTPS origin | Worker secret |

1. **Set up Neon and Google.** Create the database and enable Neon Auth on the intended branch. Add the app origin to Neon’s trusted domains. Enable the Google provider and register its redirect URI, `{NEON_AUTH_BASE_URL}/callback/google`, in the Google web OAuth client. Use the same origin consistently for local sign-in.
2. **Deploy the backend on Render.** Connect the repository using the [Render Blueprint](render.yaml). Set the database, auth, extraction and Stripe variables. Configure email and the webhook secret on the same service. Render builds the Docker image and checks `/healthz`.
3. **Deploy the Cloudflare Worker.** Install the frontend dependencies with `npm ci`. From the root, run `npx wrangler secret put API_ORIGIN`, enter the Render HTTPS origin, then run `npx wrangler deploy`. Attach the app’s custom domain to the Worker. Wrangler builds the assets through `npm run build:assets`.
4. **Connect Stripe notifications.** In the same sandbox used for provisioning, register the snapshot events `invoice.paid` and `invoice.payment_failed` at `https://<your-app-domain>/api/webhooks/stripe`. Put that endpoint’s signing secret on Render. To test locally, run `stripe listen --events invoice.paid,invoice.payment_failed --forward-to localhost:8000/api/webhooks/stripe` and use the local listener’s signing secret.
5. **Verify the email sender.** Add the sending domain in Resend, publish its DNS records in Cloudflare, then create a domain-scoped sending key. Set `RESEND_FROM` when using a different sender. The public health endpoint reports the selected transport. Check delivery for a particular message in Resend’s email log.

## API and troubleshooting

Vendor routes require a signed-in owner. Browser POST requests use `X-Invoq-Request: 1`. The Stripe webhook authenticates using `Stripe-Signature`. Browse the available routes and request schemas in the [interactive API reference](https://invoq.golnk.in/api/docs).

| Task | Route |
| --- | --- |
| Download the sample PDF | `GET /api/sample-pdf/sample-a` |
| Upload a PDF or review the sample | `POST /api/parse-contract` with multipart field `pdf_file` or `sample_id=sample-a` |
| Reopen a review or approve billing | `GET /api/deal/{deal_id}` · `POST /api/provision-stripe` |
| Email an invoice or open its client portal | `POST /api/send-invoice-email` · `GET /portal/{token}` |
| Report usage or refresh a previous burst | `POST /api/simulate-usage` · `GET /api/deal/{deal_id}/usage/{burst_id}` |
| Read persisted status or refresh from Stripe | `GET /api/deal/{deal_id}/payment-status` · `GET /api/deal/{deal_id}/billing` |
| Receive payment notifications | `POST /api/webhooks/stripe` |
| Check configured providers | `GET /healthz` |

- **Sample works but upload fails.** Check the extraction provider on `/healthz` and confirm the PDF has selectable text. Open the verification tab for a contract that parsed but failed an evidence check.
- **Usage was accepted but the preview still shows zero.** Use **Refresh summary & preview**. The meter summary covers one UTC minute and the preview covers the billing period. Stripe can update them at different times.
- **Stripe shows a payment but the workspace hasn’t updated.** Check the delivery in Stripe Workbench, the endpoint’s signing secret on Render and `stripe_webhook_configured` on `/healthz`. A replay of the same recorded event returns `duplicate_ignored`.
- **Invoice email shows a preview.** Check `invoice_email_mode` on `/healthz`. For Resend, verify the sending domain and apply the API key on Render before retrying.

[Interactive API reference](https://invoq.golnk.in/api/docs) · [Live service health](https://invoq.golnk.in/healthz)
