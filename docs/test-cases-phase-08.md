# Phase 08 — Citizen and Government Needs test cases

Prerequisites: Supabase linked, `supabase db push` (through migration `015`), seed data loaded, `npm run dev`, password `Demo@eLunsad2026`.

## Citizen — submit report

| # | Step | Expected |
|---|------|----------|
| 1 | Sign in as `citizen@example.ph` in **Citizen report** tab | Portal loads |
| 2 | Fill title (≥5 chars), description (≥20 chars), location | Form accepts input |
| 3 | Click **Submit report** | Toast success; switches to Track status |
| 4 | Track status | New report shows **Submitted** |
| 5 | DB: `citizen_reports` | New row with `reporter_id` = citizen user |

## Government — validate and convert citizen report

| # | Step | Expected |
|---|------|----------|
| 1 | Sign in as `planner@lgu-makati.gov.ph` in **Government** tab | Dashboard stats load (not dashes) |
| 2 | Open **Citizen reports** | Seed flooding report + any new citizen submissions listed |
| 3 | Select report, **Mark under review** | Status → `under_review` |
| 4 | **Validate report** | Status → `validated`; citizen notified |
| 5 | **Convert to government need** (alternate report) | Report → `converted_to_need`; new `government_needs` row `open` |
| 6 | **Reject report** (alternate test, ≥10 char note) | Status → `rejected`; citizen notified |

## Government — post need directly

| # | Step | Expected |
|---|------|----------|
| 1 | Open **Post government need** | Intake form loads |
| 2 | Submit title, location, urgency, outcome | Toast success; need appears in “Your posted needs” |
| 3 | DOST portal **Problem matching** | New need appears in open needs list |

## Government — match review

| # | Step | Expected |
|---|------|----------|
| 1 | Complete Phase 07 match: DOST matches research to LGU Makati need | Need status `matched` |
| 2 | Government **Matched research** module | Match card with relevance score |
| 3 | **Express interest** | Badge “Interest expressed”; student mobile notification |

## Self-check (no DB)

```bash
node government-portal/js/government-needs-self-check.mjs
```

Expected: `government needs self-check: OK`

## Seed references

| Entity | Notes |
|--------|-------|
| Citizen report (seed) | Flooding near public market — `submitted` |
| Government need (seed) | Crop monitoring — `open`, org LGU Makati |
| Match demo | Run Phase 07 match against seed need `e0000000-…000001` |
