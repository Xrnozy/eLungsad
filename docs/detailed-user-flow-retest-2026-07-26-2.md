# eLunsad Detailed User Flow — Retest 2

**Retest date:** 2026-07-26  
**Clean test origin:** `http://localhost:3001`  
**Supabase project:** Same configured live project  
**Reference:** [`detailed-user-flow.md`](detailed-user-flow.md)  
**Previous retest:** [`detailed-user-flow-retest-2026-07-26.md`](detailed-user-flow-retest-2026-07-26.md)  
**Application fixes made during this run:** None

## Verdict

The latest client code fixes two important failures:

- successful student verification now closes normally;
- student match acceptance now persists only for the selected match.

The complete documented flow is still blocked because the live Supabase project rejects pilot and company writes and explicitly requests migration 020.

## Why this run used port 3001

The existing browser on port 3000 was reusing cached JavaScript from the previous retest. A clean dev-server origin was started on port 3001 so every portal loaded the newest client code, including migration-020 error handling.

## Automated checks

```text
npm test
smoke: all checks passed
migrations 001–020: OK
```

New local migration:

```text
020_fix_writes_rls_helpers.sql
```

The local migration file exists and the smoke suite recognizes it. The live write errors show that its required policies/helpers are not effective in the connected Supabase project.

## Results

| Area | Previous result | Retest 2 |
|---|---|---|
| Launcher | Pass | **Pass** — all six portals |
| Login configuration notice | False “not configured” notice | **Still broken** |
| Student submission completion | Backend succeeded; overlay stuck | **Fixed** |
| Student selected-match acceptance | Success did not persist | **Fixed** |
| School notification RLS | No warning on previous retest | **Pass** — no warning |
| School queue filtering | Fixed | **Still fixed** |
| Government pilot creation | Permission denied | **Still broken** — requests migration 020 |
| Company discovery/pages | Fixed | **Still fixed** |
| Company NDA insert | Permission denied | **Still broken** — requests migration 020 |
| Company public EOI insert | Permission denied | **Still broken** — requests migration 020 |

## Student submission completion

Retested the existing editable draft:

```text
java queue test
```

Confirmed:

1. Existing PDF version loads.
2. Juan Dela Cruz is `confirmed`.
3. All six wizard steps advance.
4. Terms and attestation scroll gates work.
5. Simulated identity and signature complete.
6. Final submit changes the record to `school_review`.
7. Toast appears: `Submitted for school verification.`
8. Verification overlay closes.
9. **Submitting…** does not remain on screen.

This fixes the high-severity completion bug from both earlier runs.

## Student match acceptance

Juan had two separate matches for “Low-Cost Water Quality Sensor Network.”

The first match was accepted:

```text
E2E test need 2026-07-25
```

Confirmed after data reload:

- the selected card shows **Match accepted**;
- the other “Crop monitoring for smallholder rice farmers” card still shows **Accept match**;
- acceptance is now scoped per government need.

This fixes both previous behaviors:

- one click no longer accepts every match;
- success is now persisted.

## Government pilot creation

Retested the matched, interested record:

```text
Portable UV Water Purifier for Disaster Shelters
→ E2E retest need 2026-07-26
```

A valid location and success criteria were entered. The insert still fails:

```text
Permission denied — sign in as government and run supabase db push (migration 020).
```

No pilot was created. Pilot approval, milestones, feedback, recommendation, and adoption remain unreachable.

## Private-company workflow

Rendering remains fixed:

- Discovery lists public and protected research.
- Protected research opens the NDA form.
- Public research exposes **Express interest**.
- EOI and agreement pages render their intended content.

Valid writes remain blocked:

```text
Submit NDA request
→ Permission denied — run supabase db push (migration 020).

Express interest
→ Permission denied — run supabase db push (migration 020).
```

No NDA or commercialization case was created. Rights verification, negotiation, and agreement recording remain unreachable.

## School regression check

- Research-office sign-in works.
- “java queue test” appears in the verification queue as `school_review`.
- No `eligible` or `revision_requested` records appear in that queue.
- No school notification RLS warning occurred during the dashboard/deadline load.

## Login notice

A clean, unauthenticated account tab on the new port still displays:

```text
Supabase is not configured.
```

This remains false; live authentication and Supabase reads/writes work on the same origin.

## State changes from this run

| Action | Result |
|---|---|
| Submitted “java queue test” | Moved to `school_review` |
| Accepted one Juan match | Acceptance persisted only on `E2E test need 2026-07-25` |
| Pilot attempt | Rejected; no pilot created |
| NDA attempt | Rejected; no case created |
| Public EOI attempt | Rejected; no case created |

## Remaining fix order

1. Push/verify migration 020 on the live Supabase project, then rerun pilot, NDA, and public EOI.
2. Fix the login configuration-status check.
3. Complete the newly unblocked downstream pilot/adoption and commercialization tests after the writes succeed.
