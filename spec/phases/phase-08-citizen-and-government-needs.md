# Phase 08 — Citizen and Government Needs

## Status

**MVP complete** — live citizen report submit/track, government need intake, citizen report validation/conversion, matched research review with express interest.

## Gate

A validated community problem can become a government need without duplicating emergency reporting, and government users can review DOST matches.

## Scope (MVP)

- `government-needs-logic.js` — input validation, status helpers
- `citizen-report-service.js` — submit report, list own reports
- `government-needs-service.js` — need intake, citizen validation, convert to need, match review, express interest
- Live modules: citizen report form + status; government needs intake, citizen reports, matched research; dashboard stats
- Migration `015_phase08_citizen_government.sql` — government → citizen/student notifications
- Self-check: `node government-portal/js/government-needs-self-check.mjs`

## Out of scope (deferred)

- Pilot dashboard (Phase 09) — **done in Phase 09**
- Discussion workspace / pilot proposal — **done in Phase 09 (minimal)**
- Student Opportunities tab live feed — **done in Phase 09**
- Budget range field on need intake
- Full adoption workflow

## Deliverables

| File | Purpose |
|------|---------|
| [shared/js/government-needs-logic.js](../../shared/js/government-needs-logic.js) | Pure validation helpers |
| [shared/js/citizen-report-service.js](../../shared/js/citizen-report-service.js) | Citizen write API |
| [shared/js/government-needs-service.js](../../shared/js/government-needs-service.js) | Government write API |
| [citizen-report-portal/js/report-form.js](../../citizen-report-portal/js/report-form.js) | Submit UI |
| [citizen-report-portal/js/status-tracker.js](../../citizen-report-portal/js/status-tracker.js) | Status UI |
| [government-portal/js/needs-intake.js](../../government-portal/js/needs-intake.js) | Need intake UI |
| [government-portal/js/citizen-validation.js](../../government-portal/js/citizen-validation.js) | Validation UI |
| [government-portal/js/matched-research.js](../../government-portal/js/matched-research.js) | Match review UI |
| [supabase/migrations/015_phase08_citizen_government.sql](../../supabase/migrations/015_phase08_citizen_government.sql) | RLS for Phase 08 notifications |
| [docs/test-cases-phase-08.md](../docs/test-cases-phase-08.md) | Manual tests |

## Completion checklist

- [x] Citizen can submit non-emergency report and track status
- [x] Government can post open needs directly
- [x] Government can validate / reject / convert citizen reports
- [x] Convert creates open `government_needs` without duplicating emergency dispatch
- [x] Government can view DOST-matched research for their needs
- [x] Express interest notifies student team
- [x] Activity log entries on key actions
- [ ] Manual E2E on linked Supabase (approver sign-off)

## Phase 06/07 carry-over (not blocking)

- Interactive compliance checklist (school)
- Similarity review UI (DOST)
- IP/disclosure checklist (DOST)
- Declare conflict of interest (school)

## Sign-off

| Approver | Date | Notes |
|----------|------|-------|
| | | Phase 08 MVP approved — proceed to Phase 09 |

---

**Next phase:** Phase 09 — Pilot and Government Adoption
