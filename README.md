# Invoq

**Evidence-backed contract-to-billing infrastructure.** Invoq turns commercial terms in enterprise contracts into reviewable Stripe Billing configuration, with deterministic evidence checks and human approval before provisioning.

## Backend status

The FastAPI service now serves the app, accepts PDF uploads, extracts page-aware text and tables with `pdfplumber`, runs strict Groq structured extraction, audits citations and values against the cited page, and stores the review record in SQLite. The built-in sample contract follows the same extraction and audit path without a Groq key. The UI renders the terms, source citations, and trust result.

Stripe provisioning is deliberately gated and is not implemented yet. The approval endpoint re-reads the saved audit and refuses blocked or stale deals; once a test key is configured, it reports that provisioning is not ready rather than creating partial or misleading Stripe state. Groq requires a configured API key for uploaded contracts.

## Run locally

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Add GROQ_API_KEY to .env for uploaded contract extraction.
uvicorn main:app --reload
```

Open `http://127.0.0.1:8000`, then choose a PDF or click “review the sample contract”. PDFs are limited to 20 MB and 30 pages. Scanned PDFs are not supported yet. API docs are at `/api/docs`; health is at `/healthz`.

## Environment

See [.env.example](.env.example). Never commit provider keys or customer contracts. `GROQ_MODEL` defaults to `openai/gpt-oss-120b`, which supports Groq strict JSON Schema output. `STRIPE_SECRET_KEY` is reserved for the subsequent test-mode provisioning milestone.

## Project plan

See [INVOQ_PLAN.md](INVOQ_PLAN.md) for product scope, trust model, API plan, Stripe workflow, demo script, schedule, risks, and acceptance criteria.

## Demo boundaries

- Stripe test mode only; no payment writes are active yet.
- USD contracts for non-Indian business customers.
- Extracted values must match source evidence before the approval action is enabled.
