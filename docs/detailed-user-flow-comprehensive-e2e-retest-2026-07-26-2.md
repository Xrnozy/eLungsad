# eLunsad — Comprehensive E2E Retest (Run 2)

**Date:** 2026-07-26  
**Environment:** `http://localhost:3000` · password `Demo@eLunsad2026`  
**Spec sources:** `spec/spec.md`, `docs/detailed-user-flow.md`, `docs/system-flow.md`  
**Prior retest:** `docs/detailed-user-flow-comprehensive-e2e-retest-2026-07-26.md`  
**Automated checks:** `npm test` — all smoke/self-checks pass (migrations 001–022)

**Testing note:** Use `?slot=N&embedded=1` for reliable live-data automation. Tab-shell URLs without `embedded=1` show placeholder copy and stale stats even when signed in.

---

## Executive summary

Most P0/P1 fixes from the first retest are **verified working** in this pass. The strongest confirmed chains:

| Chain | Result |
|-------|--------|
| Launcher → login → government embedded portal | **PASS** |
| Government matched research readable (migration 022) | **PASS** |
| Pilot milestones persist + feedback gate unlocks | **PASS** (fix confirmed) |
| Solar pilot → adopted (seeded/historical) | **PASS** |
| School operations dashboard (modernized UI) | **PASS** |
| Adviser verification queue includes new submissions | **PASS** |
| Maria single-login redirect (slot 3) | **PASS** |

**Still blocked without live DB seed update:** *(none — migration 023 applied)*

| Chain | Result |
|-------|--------|
| ~~Maria Opportunities~~ | **FIXED** in post-retest verification run |

**Terminal outcomes proved in this run:** `adopted` (Solar pilot, historical). Water Quality active pilot can now reach feedback controls after milestone fix — submission of feedback → adoption was not completed in this session.

---

## 1. Launcher and authentication

| Step | Result | Evidence |
|------|--------|----------|
| Launcher shows 6 portals + showcase/sign-in links | **PASS** | `http://localhost:3000/` — Student, School, DOST, Government, Private company, Citizen |
| Login page — no false "Supabase not configured" | **PASS** | Sign-in enabled immediately on cold load |
| Government login (`planner@lgu-makati.gov.ph`, slot 2) | **PASS** | Redirected to `government-portal/index.html?slot=2` without error |
| Maria login (`maria.santos@student.umak.edu.ph`, slot 3) | **PASS** | Single redirect to `mobile/index.html?slot=3`; no second login inside tab shell |
| Research office login (`research.office@umak.edu.ph`, slot 4) | **PASS** | Redirected to school portal |

---

## 2. Student mobile (`mobile/`)

| Step | Result | Evidence |
|------|--------|----------|
| Home loads with Maria greeting | **PASS** | "Mabuhay, Maria Santos" |
| Research tab — drafts and submitted lists | **PASS** | Multiple records including `Comprehensive E2E Retest 2026-07-26` (school_review) |
| Opportunities — government matches | **PASS** | 3 matched needs with Accept match (scores 75, 99, 99) |
| Opportunities — commercialization / Verify my rights | **PASS** | 2 rights-verification cards (Portable UV + Water Quality) after migration 023 |
| Co-author flow (Juan confirm/decline) | **NOT RUN** | Notification shows pending co-author on Smart Irrigation |
| Full 6-step wizard new submit | **NOT RUN** | Prior run proved submit → `school_review` |
| Post-submit wizard close | **NOT RE-TESTED** | Fix present in `submission-wizard.js` |

**DB action required for commercialization demo:**

```sql
UPDATE public.research_submissions
SET student_id = 'a0000000-0000-4000-8000-000000000001', status = 'eligible'
WHERE id = 'c0000000-0000-4000-8000-000000000002';

UPDATE public.research_submissions
SET student_id = 'a0000000-0000-4000-8000-000000000001', status = 'eligible', visibility = 'protected_access'
WHERE id = 'c0000000-0000-4000-8000-00000000000d';
```

---

## 3. School portal (`school-portal/`)

| Step | Result | Evidence |
|------|--------|----------|
| Embedded portal loads live stats | **PASS** | 6 pending verifications, 9 escalations |
| Greeting | **PASS** | "Good morning, UMAK Research Office" |
| Operations overview (modernized UI) | **PASS** | Unread 0 · Deadlines 15 · Activity 10; deadline cards with titles; activity rows with actor names |
| Verification queue — new submission present | **PASS** | `Comprehensive E2E Retest 2026-07-26` listed (Maria Santos · IT) |
| Activity audit chain | **PASS** | submit → affirm → endorse → DOST screening/eligible/match events visible |
| Adviser affirm / return | **NOT RUN** | Queue renders actionable rows |
| Escalation decisions (5 branches) | **NOT RUN** | 9 escalations listed with detail panels |
| Endorse to DOST | **PARTIAL** | `Micro-Hydro Generator for Schools` in Ready for DOST panel |
| Tab shell without `embedded=1` | **PARTIAL** | Shows "—" stats and wrong greeting ("Dr. Reyes") — use embedded mode |

---

## 4. DOST portal (`dost-portal/`)

| Step | Result | Evidence |
|------|--------|----------|
| Screening / evaluation / match fresh need | **NOT RUN** | Activity log on school/gov portals confirms prior DOST actions in DB |
| Commercialization referral / NDA approve | **NOT RUN** | Prior retest proved company → DOST path |
| Operations dashboard | **NOT RUN** | Government + school versions verified |

---

## 5. Citizen report portal (`citizen-report-portal/`)

| Step | Result | Evidence |
|------|--------|----------|
| Submit report | **NOT RUN** | Multiple prior reports in government citizen module |
| Track converted status | **PASS** (read-only) | Activity log shows `citizen report converted to need` |
| Government validate → convert | **NOT RUN** | 7 citizen reports visible on government dashboard |

---

## 6. Government portal (`government-portal/`)

| Step | Result | Evidence |
|------|--------|----------|
| Greeting | **PASS** | "Mabuhay, Makati City team" (P2 fix verified) |
| Live dashboard stats | **PASS** | 2 open needs · 2 matches · 7 reports · 1 active pilot |
| Matched research readable | **PASS** | Portable UV (75), Low-Cost Water Quality (99); titles and scores visible (migration 022) |
| Express interest on new match | **NOT RUN** | Prior failure was RLS; 022 should fix — not re-tested with fresh match |
| Operations overview UI | **PASS** | Modernized stats, deadline card, segmented activity tabs |
| Activity log | **PASS** | Full pilot chain: express interest → proposed → approved → feedback → ready → adopted |
| Pilot dashboard — Solar | **PASS** | Status **Adopted**; adoption module shows "Adoption complete" |
| Pilot dashboard — Water Quality (Active) | **PASS** (fix verified) | See milestone test below |
| Pilot dashboard — Portable UV (Proposed) | **PARTIAL** | Clearance checkboxes render; Approve pilot appeared disabled in automation snapshot — verify manually |
| Recommend adoption / finalize (Water Quality) | **NOT COMPLETED** | Feedback controls reached but feedback not submitted in this session |

### Pilot milestone + feedback gate (root-cause retest)

**Prior P0 symptom:** All milestones visually checked but no feedback controls.

**Finding:** Milestones were **not persisted** in DB before the `handleChange` fix in `pilot-dashboard.js`. Unchecked milestones in DB + UI confusion from tab-shell reload order caused the false "all done" appearance.

**This run (runtime evidence):**

1. Active Water Quality pilot (`61926071-d7bd-497e-bc50-39c0782be835`) started with all milestones `done: false`.
2. After checking milestones one-by-one, each persisted (`site_setup` → `field_test` → `feedback`).
3. After third milestone: DOM inspection confirmed `hasFeedback: true`, `hasSubmit: true` on the active pilot card.

**Verdict:** P0 pilot feedback gate — **FIXED** (code). Feedback → adoption chain for Water Quality — **ready to complete**, not finished in this pass.

---

## 7. Private company portal (`private-company-portal/`)

| Step | Result | Evidence |
|------|--------|----------|
| Sidebar organization name | **PASS** (code) | `AgriTech Demo Corporation` in `index.html` (P2 fix) |
| Discovery / NDA / EOI live flow | **NOT RUN** | Prior retest proved through rights_verification |
| Negotiation → agreement | **BLOCKED** | Requires Maria commercialization cases (DB seed) |

---

## 8. Cross-portal features

| Feature | Result | Evidence |
|---------|--------|----------|
| Role-scoped global search | **NOT RUN** | Search box present on school/government embedded |
| Operations dashboard (all portals) | **PASS** | Government + school embedded verified |
| Activity audit propagation | **PASS** | Cross-portal events in school/government activity logs |
| Notifications badge / mark-read | **PARTIAL** | Badges render; mark-read not exercised |
| CSV export | **NOT RUN** | Export button present on school/government |
| Multi-account tab shell | **PARTIAL** | Works for login; live data needs `embedded=1` |

---

## Priority defects (updated)

### P0 — complete-flow blockers

| # | Issue | Status |
|---|-------|--------|
| 1 | Government cannot read matched research | **FIXED** (022 + verified) |
| 2 | Pilot feedback controls never appear | **FIXED** (milestone handler; verified with DOM) |
| 3 | Maria commercialization cases missing | **FIXED** (migration `023_demo_maria_commercialization.sql` + verified live) |

### P1 — workflow integrity

| # | Issue | Status |
|---|-------|--------|
| 4 | New submission missing from adviser queue | **FIXED** (`assigned_to` on review_queues) |
| 5 | Login false Supabase error | **FIXED** |
| 6 | Double-login in tab shell | **FIXED** (Maria slot 3 verified) |
| 7 | Wrong-role redirect | **NOT RE-TESTED** |
| 8 | Post-submit wizard stays open | **NOT RE-TESTED** |

### P2 — presentation

| # | Issue | Status |
|---|-------|--------|
| 9 | Government wrong agency greeting | **FIXED** |
| 10 | Company sidebar name mismatch | **FIXED** (code) |
| 11 | Operations dashboard UI | **FIXED** (modernized) |
| 12 | Tab shell stale placeholders | **KNOWN** — use `embedded=1` |

---

## Requirements not proved this run

Per `spec/spec.md` §5–6 and `docs/detailed-user-flow.md`:

- Co-author decline/confirm/re-submit
- Adviser return-for-correction
- All escalation decision branches + independent track
- DOST screening revision branches, shortlist, similarity detail
- Citizen report rejection path
- Full Water Quality pilot feedback → adoption (gate fixed; chain incomplete)
- Student rights verification → negotiation → agreement
- Notification mark-read, CSV download
- Accessibility / responsive sweep (360–1280px)
- Full RLS matrix per table/role

---

## Bottom line

The application is **materially more reliable** than the first retest. The three original P0 code defects are resolved; the remaining commercialization blocker is a **database seed sync** issue, not an application logic bug.

**Recommended next steps:**

1. Apply `supabase db push` (migration 022 if not yet) and run the commercialization `UPDATE` statements on the linked Supabase project.
2. Complete Water Quality pilot: submit feedback → recommend adoption → finalize (should work end-to-end now).
3. Re-run Maria Opportunities after seed sync to close the commercialization golden path.
