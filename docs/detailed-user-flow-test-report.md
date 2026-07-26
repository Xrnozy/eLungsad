# eLunsad Detailed User Flow — Live Test Report

**Test date:** 2026-07-25  
**Target:** `http://localhost:3000` using the configured Supabase project  
**Reference:** [`detailed-user-flow.md`](detailed-user-flow.md)  
**Code changes:** None. This report is the only repository file added.

## Verdict

`detailed-user-flow.md` is **partly real, but it is not a reliable end-to-end description of the application in its current Supabase state**.

The launcher, authentication, student wizard, co-author verification, school queues, DOST evaluation screens, citizen reporting, government needs, matching, and student opportunities are implemented. Several critical transitions are broken or misleading, so the documented master flow cannot currently be completed through adoption or commercialization.

Automated logic checks are greener than the live application:

```text
npm test
smoke: all checks passed
```

All seven logic self-checks, all portal entry points, and migrations `001`–`018` passed the repository smoke script. The failures below are live browser/Supabase integration failures that the smoke checks do not catch.

## Critical findings

| Severity | Area | Actual result | Documented result |
|---|---|---|---|
| Critical | Government pilot | **Create pilot proposal** fails with `Permission denied — sign in as government and run supabase db push (migration 016).` | Creates a pilot with status `proposed` |
| Critical | Private company | Dashboard reports 2 discoverable records, but **Research discovery**, **Protected access**, **Expression of interest**, and **Agreement tracker** render an empty `<main>`. This remained true after a successful DOST-TAPI referral. | Research cards, NDA form, EOI, and agreements are usable |
| High | Student final submit | The submission is saved and a success toast appears, but the verification overlay remains open with **Submitting…** disabled. | Flow closes and returns to `co_author_pending` or `school_review` |
| High | Co-author final confirm | The confirmation is saved, but the overlay remains open with the final button disabled. | Flow closes after `co_authors.status = confirmed` |
| High | Notifications/RLS | The school deadline engine repeatedly logs `new row violates row-level security policy for table "notifications"`. | Reminders and escalation notifications are delivered |
| High | Queue status filtering | School endorsement shows `eligible` records under “Ready for DOST” with **Endorse to DOST** enabled. DOST screening shows `eligible` and `revision_requested` records with screening actions enabled. Technical review shows `eligible` records with evaluation actions enabled. | Each action is gated to its documented source status |
| High | Student match acceptance | Clicking **Accept match** on one of two matches changed both cards to **Match accepted**. | Acceptance is presented as a per-match action |
| Medium | Login configuration notice | Login pages display “Supabase is not configured” even though Supabase sign-in succeeds immediately. | Configuration status should be accurate |
| Medium | Seed/demo consistency | DOST initially says there are no open needs even though its own empty-state text says the seed includes one. Government dashboard also reports 0 open needs. | Demo starts with a usable open need |
| Medium | Demo identity data | `planner@lgu-makati.gov.ph` signs in as “LGU Makati Planner,” but the portal organization is “Department of Agriculture / Regional Field Office IV-B · Quezon.” | Account and organization identity are consistent |
| Medium | Duplicate live rows | School, DOST, and citizen queues contain repeated copies of the same seeded/test records. | Queues represent distinct records clearly |
| Low | Company layout | The company dashboard has a horizontal scrollbar at the tested desktop viewport. | Desktop portal fits its viewport |

## Flow-by-flow results

### 1. Launcher and authentication

**Result: Partial pass**

- Launcher opens all six documented portals.
- Successful sign-in was tested for:
  - Maria Santos — student
  - Juan Dela Cruz — student/co-author
  - UMAK Research Office
  - Dr. Mendoza — DOST evaluator
  - LGU Makati Planner
  - AgriTech Demo Corp
  - Community Reporter
- Multi-account tabs isolate Maria and Juan correctly after sign-in.
- The pre-login “Supabase is not configured” notice is false in this environment.
- The Supabase CLI executable was not available on this process `PATH`, so linked migration history could not be checked with the CLI.

### 2. Student submission wizard

**Result: Pass until completion UI**

Confirmed from the actual buttons:

1. **Submit research** opens a blank six-step wizard.
2. Blank **Continue** on Details shows `Enter a research title.`
3. **Continue draft** loads the existing “Indigenous Plant Database App” record.
4. Files shows PDF version 1 and its stored hash.
5. Blank **Add co-author** shows `Co-author name and email are required.`
6. Visibility has all four options; Confidential review was selected.
7. Review correctly summarizes title, paper, co-author count, and visibility.
8. Terms checkbox remains disabled until the terms panel is scrolled to the bottom.
9. Submitter attestation also enforces its scroll gate.
10. Simulated identity verification completes and enables **Continue**.
11. Electronic signature appears and final submission writes successfully.

Failure:

- After final submission, the toast says `Submitted — waiting for co-author confirmations.`
- The overlay does not close and remains stuck on disabled **Submitting…**.

Additional behavior:

- The wizard close button did not dismiss the first blank wizard during testing; a reload was required.
- A separate **Submit research** button can open a new blank wizard while **Continue draft** is also available. This is more permissive than the flowchart’s either/or entry decision.

### 3. Co-author flow

**Result: Backend pass, completion UI fail**

- Juan receives the invitation for “Indigenous Plant Database App.”
- **Review & confirm** opens the four-step flow.
- Research preview, consent scroll gate, identity simulation, and signature all work.
- **Complete confirmation** writes the confirmation.
- Maria then sees the submission as `Co-author pending` with `Ready to submit for verification`, matching the documented limitation that the student must re-submit.

Failure:

- The co-author overlay stays open after successful completion instead of closing.

Documentation/data mismatch:

- `credentials.md` says Juan is the pending co-author on “Smart Irrigation for Smallholder Farms.” The live invitation is for “Indigenous Plant Database App.”

### 4. School portal

**Result: Screens and validation pass; data/status integrity fails**

Confirmed:

- Dashboard loads live queue counts.
- Verification queue opens submission detail.
- **Return for correction** opens the notes dialog.
- Empty **Send to student** is rejected with `Describe what the student must correct.`
- Compliance checklist loads progress and checklist items.
- Endorsement and escalation modules load.
- Escalation exposes all five documented research-office actions.

Problems:

- The deadline engine reports activity, but notification inserts fail RLS.
- Endorsement includes records already marked `eligible`, yet still enables **Endorse to DOST**.
- Repeated records appear in verification, endorsement, and escalation queues.

Not mutated during this run:

- Affirm, return, endorse, reject, reassign, and independent-track decisions were not finalized because they would alter existing submissions and the status filtering was already demonstrably unsafe.

### 5. DOST portal

**Result: Partial pass**

Confirmed:

- Dashboard, screening, technical review, similarity, matching, and shortlist navigation load.
- Screening revision dialog rejects blank notes.
- Five score fields are present and constrained to the documented scorecard.
- Matching works when an actual open need exists.
- A live documented match was created.
- **Refer to TAPI** reports success.

Problems:

- Screening queue contains `eligible` and `revision_requested` records with **Pass screening** and **Return for revision** still enabled.
- Technical review contains `eligible` records with **Mark eligible** and **Request revision** still enabled.
- Before a new need was created, matching had no open needs despite claiming one exists in seed.
- Shortlist/commercialization initially had no active cases.

### 6. Citizen report portal

**Result: Pass**

- Required HTML validation exists:
  - title required, minimum 5 characters
  - description required, minimum 20 characters
- A valid report submits successfully.
- The app automatically opens **Track status**.
- The new report appears with status `Submitted`.

### 7. Government portal

**Result: Pass through interest; blocked at pilot creation**

Confirmed:

- Government need form loads with the documented inputs.
- Problem title is required with minimum 5 characters.
- A new need posts successfully as `Open`.
- Citizen report queue loads all documented action buttons.
- Matched research loads and **Express interest** succeeds.
- Pilot form validates location before attempting creation.

Failure:

- A valid pilot proposal is rejected by Supabase RLS with the migration 016 permission error.
- Pilot approval, milestones, feedback, recommendation, discussion, and adoption are therefore unreachable.

### 8. Private company portal

**Result: Blocked**

- Authentication and dashboard load.
- Dashboard says there are 2 discoverable records.
- All four workflow modules render empty main content.
- A new DOST-TAPI referral did not make research appear after a reload.

The following documented actions could not be tested because no controls render:

- **Express interest**
- **Request access**
- **Submit NDA request**
- **Submit EOI**
- negotiation messages
- agreement proposal/tracking

### 9. Student opportunities

**Result: Loads, but acceptance scope is wrong**

- Juan sees both the seeded match and the newly created match.
- Government interest is shown on the seeded match.
- **Accept match** reports success.

Failure:

- Accepting one match changes every match for that submission to **Match accepted**.

## Test records and state changes created

These changes were necessary to verify the cross-portal flow:

| Action | Result |
|---|---|
| Confirmed Juan as co-author | “Indigenous Plant Database App” now has the co-author confirmed and awaits Maria’s re-submission |
| Created citizen report | `E2E test report 2026-07-25` |
| Created government need | `E2E test need 2026-07-25` |
| Created DOST match | “Low-Cost Water Quality Sensor Network” → `E2E test need 2026-07-25` |
| Referred research to TAPI | “Portable UV Water Purifier for Disaster Shelters” |
| Expressed government interest | Existing “Low-Cost Water Quality Sensor Network” match |
| Accepted student match | Juan’s Low-Cost Water Quality Sensor Network; UI marked both of its matches accepted |

No application defects were fixed and no existing repository file was modified.

## Coverage limits

The following could not be completed:

- pilot and adoption flow, blocked by RLS;
- all private-company workflow steps, blocked by empty module rendering;
- downstream DOST/company agreement workflow, because no company case can be created;
- actual PDF chooser/MIME rejection/hash generation, because the tested draft already had a PDF;
- finalized destructive school/DOST decisions on existing records;
- separate adviser and DOST-admin-only action checks.

## Recommended fix order

1. Apply/repair migration 016 RLS policies, then retest pilot creation.
2. Fix company module rendering/data access after TAPI referral.
3. Fix successful student/co-author overlays so they close and restore enabled state.
4. Filter every queue and action by its valid source status.
5. Repair notification insert policies.
6. Store student match acceptance per match, not per submission.
7. Clean/reseed demo data and align credential, organization, and empty-state copy.
8. Add one browser integration smoke path; current self-checks do not detect these failures.
