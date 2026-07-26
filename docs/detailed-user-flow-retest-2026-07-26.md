# eLunsad Detailed User Flow — Retest

**Retest date:** 2026-07-26  
**Target:** `http://localhost:3000` with the configured live Supabase project  
**Reference flow:** [`detailed-user-flow.md`](detailed-user-flow.md)  
**Previous run:** [`detailed-user-flow-test-report.md`](detailed-user-flow-test-report.md)  
**Application fixes made during this run:** None

**Fixes applied after this retest (2026-07-26):** migration `020_fix_writes_rls_helpers.sql`; verify overlay close + login config cache; `acceptMatch` persistence check.

## Verdict

The application is improved, but the documented end-to-end flow is **still not fully working**.

Fixed or improved since the first run:

- school and DOST queues now filter records by the correct workflow status;
- company workflow pages now render instead of showing an empty `<main>`;
- school deadline processing produced no notification RLS warnings during this run;
- per-match acceptance no longer visually marks every match accepted.

Still blocking the full flow:

- pilot creation is still denied;
- company NDA and public expression-of-interest writes are denied;
- student match acceptance reports success but does not persist;
- the successful student submission overlay remains stuck on **Submitting…**;
- login still falsely says Supabase is not configured.

## Automated checks

```text
npm test
smoke: all checks passed
migrations 001–020: OK
```

Apply new migrations on the live project before retesting writes:

```bash
supabase db push
```

The local smoke script recognizes migrations through `020_fix_writes_rls_helpers.sql`. As before, the smoke checks do not catch the remaining live Supabase integration failures until `db push` is run.

## Retest summary

| Area | Previous result | Retest result |
|---|---|---|
| Launcher | Pass | **Pass** — all six portals present |
| Authentication | Sign-in worked; false configuration notice | **Partial** — sessions work; false “Supabase is not configured” notice remains |
| Student wizard | Worked; final overlay stuck | **Partial** — all six steps and verification work; backend reaches `school_review`; overlay still stuck |
| Co-author | Confirmation saved; overlay stuck | **Not repeatable** — Juan has notification messages but no remaining actionable invite cards |
| School notifications | Notification inserts failed RLS | **Improved** — no notification RLS warning observed |
| School queue filtering | Invalid `eligible` records appeared in endorsement | **Fixed** — endorsement showed only `compliance_review` records |
| DOST screening filtering | `eligible` and `revision_requested` records had screening actions | **Fixed** — no invalid-status screening records |
| DOST evaluation filtering | `eligible` records had evaluation actions | **Fixed** — queue correctly showed “No pending evaluations” |
| Citizen reports | Pass | **Pass** |
| Government needs | Pass | **Pass** |
| DOST matching | Pass when an open need exists | **Pass** |
| Pilot creation | RLS denied | **Fail** — still denied |
| Company page rendering | Empty workflow pages | **Fixed** — discovery, protected access, EOI, and agreements render |
| Company NDA | Unreachable | **Fail** — valid request denied by migration 017/RLS |
| Company public EOI | Unreachable | **Fail** — valid request denied by migration 017/RLS |
| Match acceptance scope | One click marked all matches accepted | **Changed but still broken** — false success toast; no match persists as accepted |

## Detailed results

### 1. Launcher and login

**Result: Partial pass**

- The launcher still exposes all six portals.
- Existing authenticated sessions for Maria, Juan, school, DOST, government, company, and citizen accounts remain usable.
- Opening a new account tab still displays:

```text
Supabase is not configured.
```

This is false because the existing configured Supabase sessions and live reads/writes work.

### 2. Student submission

**Result: Backend pass, completion UI fail**

Retested the existing “Indigenous Plant Database App” submission:

1. **Continue draft** loaded the correct title, field, abstract, PDF, and co-author.
2. Juan appears as `confirmed`.
3. Steps 1–6 all advance.
4. Terms remain disabled until scrolled to the bottom.
5. Submitter attestation remains disabled until its scroll gate is completed.
6. Simulated identity and electronic signature complete.
7. Final submission changes the submission to `school_review`.
8. The toast says `Submitted for school verification.`

Remaining failure:

- Verification 4 of 4 stays visible.
- The button remains disabled as **Submitting…**.
- The user must reload to leave the completed flow.

### 3. School portal

**Result: Pass for tested integration paths**

- The new student submission appears in the verification queue.
- Verification actions render.
- No `notifications` table RLS warning appeared while the dashboard/deadline engine loaded.
- Endorsement contains no `eligible` records.
- Endorsement rows are limited to `compliance_review`.

This fixes the unsafe queue/status behavior found in the first run.

### 4. DOST portal

**Result: Pass for tested queue and matching paths**

- Screening contains no `eligible` or `revision_requested` records.
- Technical review correctly reports `No pending evaluations`.
- Creating a new documented match still works.

The retest match was:

```text
Portable UV Water Purifier for Disaster Shelters
→ E2E retest need 2026-07-26
→ relevance 75
```

### 5. Citizen report portal

**Result: Pass**

A new report was submitted and appeared in **Track status**:

```text
E2E retest report 2026-07-26
```

### 6. Government portal

**Result: Pass through matching and interest; fail at pilot**

A new need was posted successfully:

```text
E2E retest need 2026-07-26
```

DOST matched it successfully. Government **Express interest** also succeeds.

Pilot creation was tested twice:

1. the older seeded matched need;
2. the new need created by this same government account.

Both valid pilot forms fail with:

```text
Permission denied — sign in as government and run supabase db push (migration 016).
```

Because the new need was created by the same government session, this is not only stale seed ownership. The live pilot insert/payload/policy alignment is still broken.

Pilot approval, milestones, feedback, recommendation, and adoption remain unreachable.

### 7. Private company portal

**Result: Rendering fixed; writes blocked**

The previously blank modules now render correctly:

- Discovery shows:
  - “Low-Cost Water Quality Sensor Network” as Public summary;
  - “Portable UV Water Purifier for Disaster Shelters” as Protected access.
- **Request access** opens the NDA form with the protected research selected.
- **Expression of interest** shows its interest-type selector.
- **Agreement tracker** shows its empty state.

Validation works:

- an empty NDA purpose is rejected with the documented 20-character rule.

Valid writes fail:

```text
Submit NDA request
→ Permission denied — run supabase db push (migration 017).

Express interest on public research
→ Permission denied — run supabase db push (migration 017).
```

Therefore NDA approval, rights verification, negotiation, and agreement recording remain unreachable.

### 8. Student opportunities

**Result: False success**

Juan sees separate **Accept match** buttons for:

- `E2E test need 2026-07-25`;
- `Crop monitoring for smallholder rice farmers`.

Clicking one button displays:

```text
Match accepted — government team notified.
```

However:

- both cards still show **Accept match** immediately afterward;
- after a full reload, both cards still show **Accept match**.

The previous “one click accepts every match” display bug is gone, but acceptance now does not persist at all. The success toast is misleading.

## New live data created by this retest

| Record/action | Result |
|---|---|
| Student re-submission | “Indigenous Plant Database App” moved to `school_review` |
| Citizen report | `E2E retest report 2026-07-26` |
| Government need | `E2E retest need 2026-07-26` |
| DOST match | Portable UV Water Purifier → retest need, relevance 75 |
| Government interest | Expressed for the retest match |
| Pilot attempts | Rejected; no pilot created |
| NDA attempt | Rejected; no case created |
| Public EOI attempt | Rejected; no case created |
| Student acceptance attempt | Success toast shown; no persisted acceptance |

## Current fix order

1. Fix the live pilot insert policy/payload alignment.
2. Fix private-company insert policies for NDA and direct public EOI.
3. Make match acceptance verify that one government-need row was actually updated before showing success.
4. Close student/co-author verification overlays after successful completion.
5. Fix the login configuration-status race/false notice.
6. Add browser-backed integration checks for these writes; the current smoke suite still passes while they fail.
