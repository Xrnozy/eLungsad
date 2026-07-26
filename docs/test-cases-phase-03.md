# Phase 03 — RLS and Permission Test Cases

Run after `supabase db push` and `supabase db seed` (or `supabase db reset` locally). Use the Supabase SQL Editor with `SET request.jwt.claim.sub` or sign in via the client with demo accounts from [supabase/seed.sql](../supabase/seed.sql).

Demo password: `Demo@eLunsad2026`

## Setup

1. Apply migrations in order (`001` → `003`).
2. Run `seed.sql`.
3. Copy `.env.example` to `.env` with project URL and anon key, then run `npm run dev`.

## Per-role tests

### student — maria.santos@umak.edu.ph

| # | Action | Expected |
|---|--------|----------|
| S1 | `SELECT * FROM research_submissions` | Returns Smart Irrigation (own); not Water Quality (Juan's) |
| S2 | `SELECT * FROM review_queues WHERE queue_type = 'school_verification'` | Rows for own submission only (via student_own policy) |
| S3 | `SELECT * FROM notifications` | 2 rows (co-author + adviser reminder) |
| S4 | `INSERT research_submissions` with `student_id = auth.uid()` | Allowed (draft) |
| S5 | `SELECT` Juan's submission `c000...002` | **Denied** (0 rows) |
| S6 | Storage download `research-papers/c000...001/1/...` | Allowed |
| S7 | Storage download Water Quality paper path | **Denied** |

### student / co_author — juan.delacruz@umak.edu.ph

| # | Action | Expected |
|---|--------|----------|
| C1 | `SELECT` Smart Irrigation | **Allowed** (co_author on record) |
| C2 | `SELECT` Water Quality | **Allowed** (owner) |
| C3 | `UPDATE co_authors SET status = 'confirmed'` on Smart Irrigation | Allowed when `user_id = auth.uid()` |

### adviser — ana.reyes@umak.edu.ph

| # | Action | Expected |
|---|--------|----------|
| A1 | `SELECT` Smart Irrigation | **Allowed** (adviser_id + org) |
| A2 | `SELECT` school_verification queue for UMAK | ≥ 1 row |
| A3 | `UPDATE research_submissions` status on Smart Irrigation | Allowed |
| A4 | `SELECT` citizen_reports | **Denied** |

### research_office — research.office@umak.edu.ph

| # | Action | Expected |
|---|--------|----------|
| R1 | `SELECT` both UMAK submissions | **Allowed** (org member, not draft) |
| R2 | `SELECT` school_compliance queue | ≥ 1 row (Water Quality) |
| R3 | `SELECT` school_escalation queue | ≥ 1 row (Smart Irrigation) |
| R4 | `SELECT` organization_memberships for UMAK | Allowed |

### dost_evaluator — evaluator@dost.gov.ph

| # | Action | Expected |
|---|--------|----------|
| D1 | `SELECT` Water Quality (endorsed / dost_review) | **Allowed** |
| D2 | `SELECT` Smart Irrigation (school_review only) | **Denied** |
| D3 | `SELECT` dost_evaluation queue | ≥ 1 row |
| D4 | `SELECT` government_needs | **Allowed** |
| D5 | `UPDATE` Water Quality status | Allowed |

### dost_admin — admin@dost.gov.ph

| # | Action | Expected |
|---|--------|----------|
| DA1 | Same as D1–D5 | Pass |
| DA2 | `SELECT` dost_screening queue | ≥ 1 row |

### government — planner@lgu-makati.gov.ph

| # | Action | Expected |
|---|--------|----------|
| G1 | `SELECT` government_needs for LGU org | **Allowed** |
| G2 | `SELECT` Water Quality (shortlist/eligible path) | Allowed when status ∈ eligible+ (currently dost_review — **denied** until status promoted) |
| G3 | `SELECT` citizen_reports | **Allowed** |
| G4 | `UPDATE` citizen_reports validate | Allowed |

### private_company — partner@agritech-demo.ph

| # | Action | Expected |
|---|--------|----------|
| P1 | `SELECT` Water Quality (public_summary, dost_review) | **Denied** until `eligible`+ |
| P2 | `SELECT` organizations | **Allowed** (discovery) |
| P3 | Storage confidential Smart Irrigation PDF | **Denied** |
| P4 | After seed status bump to `eligible` + public_summary | Read allowed (regression check in Phase 07) |

### citizen — citizen@example.ph

| # | Action | Expected |
|---|--------|----------|
| Z1 | `SELECT` own citizen_reports | 1 row (flooding report) |
| Z2 | `INSERT` citizen_report | Allowed |
| Z3 | `SELECT` research_submissions | **Denied** |
| Z4 | `SELECT` notifications | Own only (0 if none seeded) |

## SQL snippets (JWT simulation in SQL Editor)

```sql
-- Example: test as Maria Santos
SELECT set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-000000000001', true);
SELECT set_config('request.jwt.claim.role', 'authenticated', true);

SELECT id, title, status FROM research_submissions;
```

Note: Dashboard SQL Editor may run as postgres (bypasses RLS). Prefer client tests with anon key + `signInWithPassword`, or use `supabase test` / role `authenticated` in local CLI.

## Client-side smoke test (browser console)

After Phase 04 auth wiring, until then use temporary script:

```javascript
import { getClient } from './shared/js/supabase-client.js';
const c = await getClient();
await c.auth.signInWithPassword({ email: 'maria.santos@umak.edu.ph', password: 'Demo@eLunsad2026' });
const { data } = await c.from('research_submissions').select('title, status');
console.log(data);
```

## Gate criteria

- [ ] All nine roles tested with at least one allow and one deny case
- [ ] Storage confidential block verified for `private_company`
- [ ] No policy uses service-role key
- [ ] Seed FK integrity verified (`db reset` completes without error)

## Evidence

| Tester | Date | Result | Notes |
|--------|------|--------|-------|
| | | | |
