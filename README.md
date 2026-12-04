# Invoq

**Evidence-backed contract-to-billing infrastructure.** Invoq turns commercial terms in enterprise contracts into reviewable Stripe Billing configuration, with deterministic evidence checks and human approval before provisioning.

## Backend status

The FastAPI service now serves the app, accepts PDF uploads, extracts page-aware text and tables with `pdfplumber`, runs strict Groq structured extraction, audits citations and values against the cited page, and stores the review record in SQLite. The built-in sample runs through PDF extraction and the same audit checks using a clearly labeled, known sample extraction, so it works without a Groq key. The UI renders the terms, source citations, and trust result.

Stripe provisioning is now connected to Customer, Product/Price, Billing Meter, Subscription Schedule, Credit Grant, and finalized setup Invoice creation. It only accepts test-mode keys, re-reads the saved audit, persists object IDs as each call succeeds, and uses deterministic idempotency keys for safe retries. The fixed usage action sends a meter event and requests an upcoming invoice preview; the UI labels that preview as an estimate and does not claim it proves credit consumption. Groq requires a configured API key for uploaded contracts.

## Run locally

```bash
uv python install 3.11
uv sync
cp .env.example .env
# Add GROQ_API_KEY and STRIPE_SECRET_KEY to .env.
uv run uvicorn main:app --reload
```

Open `http://127.0.0.1:8000`, then choose a PDF or click “review the sample contract”. PDFs are limited to 20 MB and 30 pages. Scanned PDFs are not supported yet. API docs are at `/api/docs`; health is at `/healthz`.

## Environment

Dependencies are declared in [pyproject.toml](pyproject.toml) and locked in `uv.lock`; `uv sync` creates the project environment. See [.env.example](.env.example). Never commit provider keys or customer contracts. `GROQ_MODEL` defaults to `openai/gpt-oss-120b`, which supports Groq strict JSON Schema output. `STRIPE_SECRET_KEY` must be a test-mode key for provisioning, status refresh, and usage simulation. `BASE_URL` sets public portal links. SMTP is optional; without it, the interface displays an email preview.

## Project plan

See [INVOQ_PLAN.md](INVOQ_PLAN.md) for product scope, trust model, API plan, Stripe workflow, demo script, schedule, risks, and acceptance criteria.

## Demo boundaries

- Stripe test mode only; sandbox writes require a configured test key.
- USD contracts for non-Indian business customers.
- Extracted values must match source evidence before the approval action is enabled.
