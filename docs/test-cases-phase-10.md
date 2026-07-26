# Phase 10 — Private Sector Commercialization test cases

Prerequisites: Supabase linked, `supabase db push` (through migration `017`), seed data loaded, `npm run dev`, password `Demo@eLunsad2026`.

## Self-check (no DB)

```bash
node private-company-portal/js/commercialization-self-check.mjs
node government-portal/js/pilot-adoption-self-check.mjs
```

Expected: `commercialization self-check: OK`

## Setup — eligible discoverable research

| # | Step | Expected |
|---|------|----------|
| 1 | Ensure seed Phase 10 block applied (water sensor `eligible`, UV purifier `eligible` + `protected_access`) | Company discovery lists records |
| 2 | Optional: DOST marks another submission eligible via evaluation queue | Appears in discovery |

## DOST — commercialization referral

| # | Step | Expected |
|---|------|----------|
| 1 | Sign in as `evaluator@dost.gov.ph` | DOST portal loads |
| 2 | **Shortlist research** → scroll to **Commercialization referral** | Eligible items listed |
| 3 | **Refer to TAPI** on eligible research | Toast success; metadata `commercialization_referral` set |
| 4 | Student notification | Commercialization referral notice |

## Company — discovery and public EOI

| # | Step | Expected |
|---|------|----------|
| 1 | Sign in as `partner@agritech-demo.ph` | Company portal loads |
| 2 | **Dashboard** stats | Discoverable count ≥ 1 |
| 3 | **Research discovery** → **Express interest** on public summary record | Case created; status Rights verification |
| 4 | No **Buy Research** button anywhere | Workflow notice only |

## Company — protected access (NDA)

| # | Step | Expected |
|---|------|----------|
| 1 | **Protected access** → select protected research, purpose ≥ 20 chars | NDA request submitted |
| 2 | DOST **Shortlist** → **Approve NDA** | Status Protected access approved |
| 3 | Company **Expression of interest** → Submit EOI | Status Rights verification |

## Student — rights verification

| # | Step | Expected |
|---|------|----------|
| 1 | Sign in as student owner (`juan.delacruz@umak.edu.ph` or `maria.santos@student.umak.edu.ph` per record) | Mobile loads |
| 2 | **Opportunities** → **Verify my rights** | Student rights flag set |
| 3 | DOST **Verify rights (DOST)** on same case | Status Negotiation |

## Negotiation and agreement

| # | Step | Expected |
|---|------|----------|
| 1 | Company **Agreement tracker** → post negotiation message | Message in thread |
| 2 | Company **Propose agreement terms** | Summary stored |
| 3 | DOST **Record agreement** | Status Agreement recorded; student notified |
| 4 | DB: `commercialization_cases`, `commercialization_messages`, `activity_log` | Rows present |

## RLS checks

| # | Step | Expected |
|---|------|----------|
| 1 | Company A cannot read Company B cases | RLS blocks |
| 2 | Unauthenticated discovery | Empty / redirect to login |
| 3 | Student sees only own commercialization cases | RLS enforced |

## Phase 09 regression

| # | Step | Expected |
|---|------|----------|
| 1 | Government pilot dashboard | Still works |
| 2 | Student government match accept | Still works |

## Known limitations (MVP)

- Institution rights verification deferred (student + DOST only)
- No revenue-sharing ledger table
- No file uploads in negotiation workspace
- TBI/incubator track is represented as DOST-TAPI referral metadata only
- Agreement recording is summary text, not e-signature
