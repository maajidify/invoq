# Invoq

**Evidence-backed contract-to-billing infrastructure.** Invoq turns commercial terms in enterprise contracts into reviewable Stripe Billing configuration, with deterministic evidence checks and human approval before provisioning.

## Current state

The first screen is in place: a minimal contract upload UI with PDF selection and drag-and-drop validation. The upload is currently local to the browser; PDF parsing and Stripe provisioning are planned but not implemented yet.

## Project plan

See [INVOQ_PLAN.md](INVOQ_PLAN.md) for the product scope, architecture, trust model, API plan, Stripe workflow, demo script, schedule, risks, and acceptance criteria.

## Demo target

- Track 1: Usage-Based — “Contracts that bill themselves”
- Stripe test mode only
- USD contracts for non-Indian business customers
- Contract evidence and deterministic checks before any Stripe writes
