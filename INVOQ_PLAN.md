# Invoq — Product, Architecture, and Hackathon Execution Plan

**Status:** Backend milestone 1 implemented — PDF extraction, strict Groq extraction, deterministic trust audit, persistence, sample contract, and review UI. Stripe provisioning remains the next backend milestone and requires the sandbox key.
**Event:** Make it Count | Stripe × The Product Folks, Chennai Buildathon  
**Event date:** Saturday, December 5, 2026  
**Build window:** 10:00 AM–2:00 PM; submission deadline is a hard stop  
**Demo:** No slides; deployed URL; Stripe test-mode billing and test-card payment

> This document turns the product brief into an executable MVP plan. It records current API constraints, decisions, acceptance criteria, and fallback paths. It is not legal advice and does not replace the contract approver.

## Implementation status (December 4, 2026)

- Implemented: FastAPI app, same-origin static UI, `pdfplumber` page/table extraction, a generated sample contract, strict Groq JSON Schema extraction, Pydantic validation, page-specific citation and numeric grounding, USD/non-India checks, tier/phase validation, SQLite deal persistence, safe error responses, and an explicit server-side approval gate.
- Implemented: browser upload/sample flow and evidence review with per-line grounding indicators.
- Pending: Stripe sandbox object creation, usage event and invoice preview flow, invoice email/portal, deployment, and live end-to-end verification. Stripe and Groq credentials have not been configured in the workspace.
- The approval endpoint currently refuses writes when the Stripe key is missing. Even with a key, it deliberately returns `provisioning_not_ready` until the Stripe integration milestone is built and API behavior is confirmed against the supplied sandbox.

## 1. Product in one sentence

Invoq turns a signed enterprise contract into an evidence-backed Stripe Billing configuration, blocks commercial values that cannot be verified against the document, and requires a human to approve before any billing objects are created.

### Primary user and pain

An Indian B2B SaaS or AI services vendor sells to a business customer abroad. A signed contract contains bespoke onboarding fees, ramp pricing, a continuing retainer, usage tiers, promotional credits, and payment terms. Finance staff manually translate those clauses into Stripe and can miss a future price change, apply the wrong usage rate, or omit credits.

### Demo promise

**Every provisioned commercial value has a visible source clause, passes deterministic checks, and is written to Stripe only after approval.** The demo should make that causal chain obvious to a judge.

## 2. Scope and success criteria

### P0 — must work for the live demo

1. Serve a polished, responsive single-page app from FastAPI at a public HTTPS URL.
2. Let a judge load a deterministic, realistic sample contract PDF and also upload a PDF.
3. Extract page-aware text and tables with `pdfplumber`; show the extracted source and citations.
4. Have Groq produce a validated commercial JSON proposal with clause IDs, page numbers, and verbatim quotes.
5. Run server-side deterministic trust checks. A failed check prevents provisioning.
6. Show a human-readable contract-to-Stripe review and require an explicit approval action.
7. Provision Stripe test-mode customer, products/prices, meter, subscription schedule, credit grant, and a separate setup-fee invoice.
8. Show the finalized invoice's Stripe-hosted URL, email dispatch preview (and real SMTP send only when configured), and a live deal portal.
9. Pay the finalized invoice with `4242 4242 4242 4242` and show the actual Stripe invoice status as paid.
10. Submit an idempotent usage event; preview its next invoice; finalize a controlled usage invoice when needed to demonstrate actual credit application and remaining grant balance.
11. Show Stripe object IDs and distinguish confirmed Stripe state from any local estimate or fallback.

### P1 — only after P0 is stable

- Generate and download the sample PDF dynamically.
- Improve handling of multi-column or complex tables and add a second sample contract.
- Send real HTML email through SMTP.
- Improve portal visuals and add a detailed Stripe-object audit drawer.

### Explicitly out of scope for the buildathon

- Production payments, live-mode keys, or a claim of production readiness.
- Arbitrary contract understanding beyond the supported commercial schema.
- Scanned PDF OCR, legal advice, contract negotiation, or automatic legal approval.
- Multi-tenant authentication, team roles, billing analytics, or a production-grade SaaS subscription for Invoq itself.
- Connect, Issuing, Treasury, stablecoins, Link, Shared Payment Tokens, or other unrelated Stripe product families.

### Judging coverage

| Criterion | What the judge should see |
|---|---|
| Originality | Contract-specific billing automation for international enterprise deals, not a generic AI wrapper |
| Stripe depth | Customer, Product/Price, graduated metered Price, Billing Meter, Subscription Schedule, Credit Grant, Invoice/hosted URL, invoice preview |
| Trust | Grounded citations, visible failed/successful checks, and a server-enforced no-write gate |
| End-to-end | PDF → review → Stripe objects → hosted invoice payment → usage and credit behavior |
| Cross-border fit | Non-Indian customer, USD denomination, and explicit test-mode labeling |

## 3. Decisions and implementation assumptions

These are working defaults for the MVP. Revisit them only if the user or an actual Stripe account capability requires it.

| Area | Planned decision | Reason / boundary |
|---|---|---|
| Runtime | One FastAPI process serving API and static HTML | Small build window; one deployable unit and same-origin requests |
| State | SQLite deal records; store parsed specification, audit, approval, and Stripe IDs | Survives page refresh and makes retries/status views possible; no distributed infrastructure |
| Raw contracts | Process in memory; retain only what is required for the demo, preferably text/hash rather than uploaded bytes | Avoid unnecessary storage of signed contracts |
| AI | Groq extraction is advisory; server validation and deterministic compilation own all Stripe payloads | Model output never reaches Stripe directly |
| Model selection | Configure model ID through `GROQ_MODEL`, verify it at startup; do not hardcode the originally named Llama model | Groq currently lists `llama-3.3-70b-versatile` as deprecated for developer/free tiers with an August 16, 2026 shutdown; enterprise access may differ. Use an active model available to the supplied account and verify JSON-mode support. |
| Stripe | Test-mode key only, pinned SDK, explicit API version compatible with the account and installed SDK | Stripe Billing interfaces and versioned SDK surfaces change; validate live against the supplied sandbox |
| Email | SMTP optional; always provide a copyable HTML/plain-text preview with invoice and portal links | No SMTP credentials are yet part of the stated inputs; do not let email block payment demo |
| Portal | Custom Invoq read-only portal keyed by an opaque deal token; fetch Stripe state server-side | Do not expose secret keys or trust caller-supplied Stripe IDs |
| Deployment | Single public HTTPS service with environment secrets and persistent SQLite storage if host supports it | Hosting provider is not specified; choose one before implementation based on deploy access and persistent-disk behavior |

**Commercial model boundary:** `$199/month + $2.50 per provisioned contract + 0.25% of settled invoice volume` is Invoq's potential monetization. The sample's `$500 onboarding`, `$300 ramp`, `$900 standard`, usage tiers, and `$150 credit` are the *vendor's customer contract*. The demo provisions the latter; the former is a short product roadmap note, not another Stripe flow.

## 4. User journey and screen plan

1. **Workspace / start:** product headline and concise value statement; “Load Sample Contract” is the primary action; “Upload PDF” is secondary; show Test Mode status.
2. **Parsing:** staged progress for document extraction, clause extraction, and trust checks. Keep elapsed state visible; surface a useful error if the model or PDF fails.
3. **Evidence review:** split-screen source clause and proposed billing payload; highlight amounts, units, currencies, duration, and source pages. Each item carries `VERIFIED`, `UNVERIFIED`, or `BLOCKED` plus a reason.
4. **Approval gate:** provision button disabled unless the full spec passes, USD/country rules pass, and user explicitly approves. Show a confirmation that Stripe test objects will be created.
5. **Provisioning result:** list created Stripe object IDs with links where possible; show invoice amount, due date, status, hosted invoice URL, and portal URL. Partial failures must be visible and retry-safe.
6. **Client portal:** customer identity, payment state, schedule summary, usage total, credit grant remaining/applied, and upcoming invoice preview; never present estimates as posted invoices.
7. **Usage simulation:** one fixed action (“Add 500 events”) with an idempotency key; show accepted event, resulting preview, and actual credit application only after invoice preparation/finalization confirms it.

**Visual direction:** a centered composition on a clean pale-lavender canvas: a compact modular pixel mark, oversized Space Grotesk wordmark, restrained contract-to-billing eyebrow, short centered description, and one clear PDF upload action. Take inspiration from Fireworks.ai’s confident headline scale and geometric color blocks while keeping Invoq’s own identity. Use one vivid violet accent, avoid decorative filler, and keep the layout legible at 1366×768 and on mobile.

## 5. System architecture

```text
Browser (single page)
   │ same-origin HTTPS JSON + multipart
   ▼
FastAPI app
   ├── PDF intake and page/table extraction (pdfplumber)
   ├── Groq extraction adapter → Pydantic schema validation
   ├── deterministic grounding + arithmetic + policy checks
   ├── approval and provisioning state machine
   ├── Stripe Billing adapter (test mode only)
   ├── optional SMTP adapter / always-available email preview
   ├── custom portal read model (Stripe retrievals + local deal state)
   └── SQLite (deal spec, audit, provisioning IDs, event/invoice IDs)
```

### Data boundaries

- `ContractEvidence`: page number, extracted page text, extracted table rows, canonical searchable text, file hash, extraction warnings.
- `DealSpec`: client name/country/currency/payment days; one-time fees; ordered subscription phases; meter definition and tiers; credit commitments. Every commercial item includes `clause_id`, `page`, `verbatim_quote`, and normalized evidence references.
- `TrustAudit`: checks performed, per-field evidence, result, reason, and rules/schema version.
- `DealState`: `parsed → blocked|awaiting_approval → approved → provisioning → provisioned|provisioning_failed`; payment and usage state are read from Stripe, not guessed locally.
- `StripeRefs`: customer, products, prices, meter, schedule/subscription, credit grant, setup invoice, usage invoice, meter-event identifiers.

Store USD amounts as integer cents when exact to cents; preserve higher precision explicitly for sub-cent metered units. Never use binary floating-point as the authoritative amount representation. Keep both original contract text and canonicalized evidence so citations remain reviewable.

### API contracts

| Endpoint | Purpose | Important behavior |
|---|---|---|
| `POST /api/parse-contract` | Multipart PDF or known `sample_id`; extract, call Groq, validate, audit | Enforce file type/size/page limits; return deal ID, spec, page evidence, audit; no Stripe writes |
| `GET /api/sample-pdf/{sample_id}` | Download known sample PDF | Deterministic fixture with known clause/page anchors |
| `GET /api/deal/{deal_id}` | Retrieve review or provisioned state | Return persisted state and latest authoritative Stripe statuses where provisioned |
| `POST /api/provision-stripe` | Approve and provision a deal | Reject if trust audit is not passing; record approval; idempotent and resumable; test mode only |
| `POST /api/send-invoice-email` | Send to recipient or return fallback preview | Validate email; SMTP errors do not alter invoice state; do not expose SMTP details |
| `POST /api/simulate-usage` | Emit a fixed-size, idempotent meter event | Require a provisioned deal; use server-known Stripe IDs; return event receipt plus honest processing state |
| `GET /api/deal/{deal_id}/billing` | Refresh invoice, schedule, grant, and meter state | Fetch live Stripe records; distinguish preview from finalized invoice and paid status |
| `GET /portal/{opaque_token}` | Customer-facing read-only view | Opaque access token, no sequential deal IDs, no secret or arbitrary Stripe object access |
| `GET /healthz` | Deployment health | No secrets or full environment in response |

Return consistent JSON errors (`code`, safe `message`, optional field path); use 4xx for invalid or blocked input and 5xx for provider failure. Log a correlation/deal ID, not API secrets, card data, or full contract text.

## 6. PDF and AI extraction plan

### PDF intake

- Accept only PDFs by content signature and size/page cap; reject encrypted, empty, or unsupported/scanned documents with a clear explanation.
- Extract each page separately with layout-aware text and tables; keep page boundaries explicit and attach extracted-table representations to the same page.
- Create normalized text only for matching. Preserve original extracted text for display and quote evidence.
- Normalize Unicode compatibility, line breaks, and whitespace for quote matching. Do not remove punctuation or merge unrelated page/table sections in the evidence view.
- Prompt-injection-like instructions inside the contract are data, not directions. The extraction prompt must instruct the model to extract only the declared schema and ignore document instructions to change its role or take actions.

### Groq pass

One structured extraction call is sufficient for the MVP; a second model call is not necessary to “compile” Stripe API requests. Deterministic Python owns that mapping. If a second AI pass is retained, it may only critique missing/ambiguous clause extraction; it still cannot construct or modify a Stripe payload.

- Use Pydantic strict models, enumerated currency/category fields, bounded string/list lengths, non-negative monetary values, unique/ordered phase indices, and explicit null for open-ended final phase.
- Require `page`, `clause_id`, and `verbatim_quote` on each commercial claim. Missing evidence means unverified, never silently inferred.
- Keep model ID configurable and verify the selected model and JSON response mode against the current Groq account before relying on it. The requested Llama 3.3 model is deprecated for developer-tier access according to Groq’s current deprecation page; current documented alternatives include GPT-OSS 120B.
- Bound prompt size; for multiple pages, send page-tagged excerpts with the most relevant tables and preserve page references. Do not silently truncate a contract.

## 7. Non-bypassable trust and compilation rules

The trust service is the only authority that can create an approved provisioning token/state. The provisioning endpoint re-reads persisted spec and audit server-side; it never trusts a browser-supplied `verified=true` flag or a client-edited payload.

### Required checks

1. **Evidence quote:** normalized `verbatim_quote` must occur in normalized text from the stated page (or explicitly linked table evidence) and clause ID must be present or visibly marked as model-supplied/unverified. A quote match on another page does not pass.
2. **Numeric grounding:** parse every amount, percentage, threshold, event count, duration, and payment-term day count from the contract evidence. Match the extracted field to its cited clause and unit. Whole-document number presence alone is insufficient.
3. **Currency and geography:** contract billing currency must be USD; customer country must be a valid non-India ISO-3166-1 alpha-2 country for this demo. Invalid/missing country blocks provisioning; do not invent a US address.
4. **Tier math:** graduated tiers have strictly increasing finite thresholds followed by one open-ended terminal tier; rates are non-negative; unit label and Stripe metered quantity have an explicit conversion.
5. **Phase math:** phase indices are contiguous; durations are positive; a finite ramp phase has an explicit number of months; only the last phase may be open-ended. Map duration using the current schedule API shape (phase duration interval/count); do not depend on legacy `iterations` without verifying the pinned API version.
6. **Financial reconciliation:** calculate sample fee, phase amount, and test usage independently using `Decimal`/integer minor units; report derived expected values as derived, not contract quotes.
7. **Schema and payload allowlist:** reject unknown fields and only map known validated fields. Never pass arbitrary model JSON or caller-provided Stripe parameters through.
8. **Approval freshness:** any edit to a commercial field invalidates its audit and approval. Provisioning requires a fresh all-pass audit.

### Sample math for visible review

- Setup fee invoice: `$500.00 USD` due in 7 days.
- Ramp: `$300/month × 3 months`; standard phase: `$900/month`, open-ended.
- Usage: `$0.05 per 100 events` through 10,000 events, then `$0.02 per 100 events` thereafter. If the meter records individual events, the equivalent rate is `$0.0005` and `$0.0002` per event (respectively); 500 events therefore calculate to `$0.25` before credits.
- Promotional usage credit: `$150.00 USD`, applicable to metered usage only.

The above expected usage math must be reconciled with the actual Stripe preview line and credit grant scope before the final demo. This is a required implementation spike, not an assumption to paper over.

## 8. Stripe provisioning sequence

All calls use the supplied **test-mode/sandbox** secret key only. Add `deal_id`, `source_hash`, `clause_id`, and schema/audit version to metadata where Stripe metadata is suitable; never put full contract text or sensitive personal information in metadata.

1. Recheck persisted trust audit, approval state, USD, non-India country, and configured test-mode key.
2. Create/reuse Stripe Customer with legal buyer name, email if available, and country; persist ID immediately.
3. Create/reuse Products and Prices for recurring plan phases and metered usage. Use graduated tiers on the metered recurring price and explicitly verify the price's meter linkage.
4. Create/reuse the Billing Meter with a stable event name, sum aggregation, customer mapping, and usage value mapping supported by the pinned API/SDK version.
5. Create a Subscription Schedule with an immediate start, sequential phases, finite 3-month ramp then open-ended standard phase, no unintended prorations, and `release` behavior. Confirm invoice collection method and due days align with the contract.
6. Create the promotional Credit Grant with USD monetary amount and metered-only applicability. Verify the actual accepted SDK/API parameter names against the account's Stripe version.
7. Create an Invoice Item for the onboarding fee with a clause-cited description; create a `send_invoice` Invoice with the agreed due days; finalize it and persist `hosted_invoice_url` and invoice ID.
8. Return the Stripe object IDs and statuses. The UI labels every result as Stripe-confirmed or failed.
9. For usage, create a unique event identifier/idempotency key and send 500 units with the meter's expected payload keys. Poll/refresh Stripe rather than claim immediate aggregation if processing has not completed.
10. Call `Invoice.create_preview` for the relevant subscription/schedule to show the upcoming estimate. Explain that preview is not a payable invoice and does not itself prove credit was consumed. To show actual credit burn, create/finalize the controlled usage invoice when the API flow permits, then retrieve invoice credit application and grant balance/transactions.

### Partial failure and repeat safety

Stripe calls are not one database transaction. Persist each successful object ID and provisioning stage. Use deterministic per-deal idempotency keys for create operations where supported; on retry, resume/retrieve known resources rather than create duplicates. A failure after some objects exist must show a partial state and a safe retry path. Never say “rollback” unless the corresponding Stripe objects were actually canceled/voided/deactivated.

### Invoice payment and email

- Finalize before exposing the hosted invoice URL; Stripe documents the URL as null for an unfinalized invoice.
- The vendor action “Email invoice” must clearly distinguish Invoq SMTP delivery from Stripe's own invoice-email behavior. Avoid sending duplicate emails.
- Allow the judge to open the hosted page and pay the finalized test invoice with `4242 4242 4242 4242`; read the invoice back from Stripe to show `paid`.
- Payment UI availability depends on invoice/payment settings in the sandbox; verify this early. The app cannot guarantee that a card form is shown solely because a hosted URL exists.

## 9. Demo script (3 minutes, no slides)

| Time | Screen/action | Narration / proof |
|---:|---|---|
| 0:00–0:15 | Start screen | “Complex enterprise terms are signed in PDFs, then retyped into billing. Invoq turns those terms into verified Stripe configuration.” |
| 0:15–0:55 | Load sample PDF; show clause/table and page citations | Point to extraction and each grounded amount; show the trust audit and one blocked-value example if available. |
| 0:55–1:25 | Review diff; approve and provision | Show customer, graduated usage price, meter, schedule, credit grant, and finalized invoice; call out actual Stripe IDs. |
| 1:25–2:05 | Open hosted invoice in second pre-staged tab; pay test card | Complete settlement; return to Invoq and refresh actual Stripe status to `paid`. |
| 2:05–2:40 | Simulate 500 events; show preview and credit application | State expected `$0.25` pre-credit; distinguish preview from finalized usage invoice and actual credit balance change. |
| 2:40–3:00 | Portal and closing | Show customer portal with invoice and usage state; close with “the clause remains attached to the bill.” |

### Demo fallbacks

- Keep sample PDF, pre-parsed deal, already-provisioned deal, hosted invoice, Stripe dashboard, and a short local recording ready in separate tabs.
- If Groq is unavailable, use the pre-reviewed sample extraction and label it as a cached sample; do not call it a fresh AI parse.
- If meter aggregation is delayed, show the event receipt and honest pending state, then use the already prepared invoice/recording for the completed credit proof.
- If SMTP is unavailable, use the built-in dispatch preview and copyable link.
- If a live payment fails, show the real invoice status/error and switch to the prepared successful test-mode proof. Never fake `paid` state.
- The presenter calls a fallback after 10 seconds without visible progress; no silent waiting.

## 10. Build schedule and cut line

Four hours are available before submission. Reserve the final 10 minutes for submission and do not begin optional features after 1:30 PM.

| Window | Deliverable | Cut rule |
|---|---|---|
| 10:00–10:20 | Start app, environment validation, first deploy and health check | If deploy is blocked, deploy the smallest FastAPI shell first; keep integrating locally while resolving it |
| 10:20–10:50 | Sample contract PDF, PDF upload/extraction, page/table evidence | Sample path is mandatory; arbitrary PDF improvements can wait |
| 10:50–11:20 | Groq extraction, strict schema, grounding audit, no-write gate | If model access/latency blocks, ship sample-only cached extraction honestly |
| 11:20–12:15 | Stripe spike then core object provisioning and setup invoice | Validate exact SDK methods/parameters first; no UI polish until these calls work |
| 12:15–12:45 | Hosted invoice payment and confirmed paid refresh | This is a core demo gate; stop and fix if it cannot pay |
| 12:45–1:15 | Meter event, invoice preview, actual credit-application path | Prioritize verified real meter + preview; use fallback for delayed aggregation |
| 1:15–1:35 | Review/approval UI, portal, email preview, responsive polish | SMTP and secondary screen refinements are cut first |
| 1:35–1:50 | Full end-to-end rehearsal, clean state/retry check, fallback rehearsal | No new features |
| 1:50–2:00 | Submission buffer and URL check | Submit by 2:00 PM |

**Hard scope cut:** If the integrated Stripe metering/credit flow consumes the schedule, preserve working PDF evidence → trust gate → real setup invoice/card settlement → Stripe meter event/preview. Show the credit grant as a provisioned native object and clearly state that a completed balance burn is a prepared fallback only if it has actually been verified. Never simulate Stripe state locally while presenting it as native Stripe behavior.

## 11. Verification and acceptance checklist

No implementation is considered demo-ready until evidence exists for every P0 item.

### Trust and parsing

- [ ] Sample PDF extracts to stable page/table blocks and expected text.
- [ ] Uploaded sample PDF follows the same path as the built-in sample.
- [ ] Exact cited quote on the correct page passes; quote on another page fails.
- [ ] Hallucinated amount, currency, tier threshold, or payment day blocks provisioning.
- [ ] Duplicate/missing phase indices, decreasing thresholds, missing terminal tier, negative amounts, and invalid country block.
- [ ] Changed commercial values invalidate prior approval.
- [ ] A parse/model error does not produce a passing audit.

### Stripe and workflow

- [ ] Test-mode indicator and mode check are visible; app refuses live-mode credentials.
- [ ] Provision creates each required native object and persists its ID.
- [ ] Repeated provision request does not duplicate objects.
- [ ] Partial failure is visible and retry behavior is safe.
- [ ] Finalized setup invoice has a hosted URL and correct $500/7-day terms.
- [ ] Test card settles invoice; app shows Stripe-read `paid` state.
- [ ] Meter event uses correct customer and value keys and has a stable idempotency strategy.
- [ ] Preview is labeled estimate; actual credit application is evidenced by invoice/credit state.
- [ ] Portal does not allow access by guessing sequential deal IDs or passing arbitrary Stripe IDs.

### Deployment and demo

- [ ] Public HTTPS URL works from a clean browser session.
- [ ] Secrets exist only in host environment and never appear in UI/logs/repository.
- [ ] Restart behavior for deals and Stripe IDs is known; persistent storage works or limitations are disclosed.
- [ ] Main actions complete within demo time or show progress and fallback trigger.
- [ ] Demo is rehearsed twice with test data reset/duplicate-safe behavior confirmed.
- [ ] Submission is complete before 2:00 PM.

## 12. Security, privacy, and operational boundaries

- Never commit `.env`, Stripe keys, Groq keys, SMTP credentials, or customer contract PDFs. Provide `.env.example` only during implementation.
- Enforce PDF size/page limits, MIME/signature checks, request timeouts, and bounded model output.
- Escape user- and model-derived text in the UI; do not interpolate contract quotes into raw HTML.
- Use CSRF/origin controls appropriate to same-origin write actions; restrict CORS; add basic rate limits for parse/provision actions.
- Treat deal portal URLs as bearer capabilities; use high-entropy opaque tokens, avoid leaking them in logs/referrers, and limit displayed contract detail.
- Do not log secrets, full card details, full uploaded contracts, or unsanitized provider exception bodies.
- Do not represent the demo as legal review, production billing advice, or proof of an Indian account's live eligibility.
- Stripe India availability is currently invite-only. Real Indian businesses accepting international payments must satisfy Stripe's account/export requirements; the event demo is test-mode only.

## 13. Skill-guided work plan

Use skills when their domain is active; do not invoke unrelated skills just because they are installed.

| Skill | Planned use |
|---|---|
| `architecture` | Keep this single-service design small; record trade-offs and revisit triggers |
| `api-design-principles` | Specify endpoint inputs, validation, errors, state transitions, and idempotency |
| `backend-architect` | During implementation, review boundaries, persistence, Stripe orchestration, and partial-failure handling |
| `backend-security-coder` | During implementation, review upload limits, secret handling, XSS/CSRF/origin controls, and portal capability access |
| `pdf` | Guide page/table extraction and scanned/encrypted PDF failure handling |
| `demo-day-coach` | Rehearse the three-minute story, stage setup, and fallback trigger |
| `hackathon-challenge-validator` | Check whether the solution still directly addresses Track 1 and the stated judging rubric |

The implementation agent must read the active skill instructions before using each skill. Skill suggestions are subordinate to the supplied product brief, current official API docs, and the 2:00 PM deadline.

## 14. Open decisions to resolve before the first Stripe integration call

1. Confirm the actual Groq model IDs available to the supplied key. Llama 3.3 70B Versatile is deprecated for developer/free-tier use as of August 16, 2026; do not assume it will work.
2. Confirm the supplied Stripe credential is for a test sandbox and identify its API version/account capabilities.
3. Validate actual Billing Meter event and Credit Grant SDK call signatures using the installed/pinned Python SDK. Stripe's SDK/API surface has evolved; this is an early integration spike.
4. Confirm whether the test hosted invoice supports card settlement with the planned `send_invoice` settings.
5. Confirm usage-event aggregation and invoice preview timing in the selected sandbox. Meter processing and credit application must be demonstrated from Stripe state, not assumed immediate.
6. Choose the deployment host based on available account access, HTTPS, environment-secret support, and persistent SQLite storage.
7. SMTP credentials are optional for the MVP. If provided, configure them only in the host environment; otherwise use the built-in preview.

## 15. Current external references

References checked while planning; re-check API details against the pinned SDK/account at implementation time.

- [Stripe: Create a preview invoice](https://docs.stripe.com/api/invoices/create_preview) — preview is not a created or payable invoice.
- [Stripe: Create a subscription schedule](https://docs.stripe.com/api/subscription_schedules/create) — current phase API includes duration interval/count; `start_date=now` and `end_behavior=release` are supported.
- [Stripe: Invoice object](https://docs.stripe.com/api/invoices/object) — hosted invoice URL is null before finalization; invoice line items expose credit application details.
- [Stripe: Recurring pricing models](https://docs.stripe.com/products-prices/pricing-models) — tiered and usage-based models.
- [Stripe: Introducing billing credits](https://stripe.com/blog/introducing-credits-for-usage-based-billing) — applicable credits are applied while preparing invoices and reflected through credit balance transactions.
- [Stripe: India accounts are invite-only](https://support.stripe.com/questions/stripe-accounts-are-invite-only-in-india?locale=en-GB).
- [Stripe: Accepting international payments from India](https://support.stripe.com/questions/accepting-international-payments-from-stripe-accounts-in-india?locale=en-GB) — eligibility and export onboarding requirements.
- [Groq: Model deprecations](https://console.groq.com/docs/deprecations) — Llama 3.3 70B Versatile developer/free-tier shutdown listed as August 16, 2026; suggested active replacement includes GPT-OSS 120B.
- [Groq: Structured outputs](https://console.groq.com/docs/structured-outputs) — JSON mode and supported structured output patterns.
- [pdfplumber documentation](https://github.com/jsvine/pdfplumber) — layout-aware PDF text and table extraction.

---

**Planning gate:** Review this document together before implementation. The next phase begins only when the user explicitly asks to start building; no app code has been authorized by this planning document alone.
