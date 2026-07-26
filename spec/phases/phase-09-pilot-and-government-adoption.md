# Phase 09 — Pilot and Government Adoption

## Status

**MVP complete** — pilot proposal, clearance approval, milestones, feedback, adoption, student Opportunities feed, minimal discussion.

## Gate

One matched research record can complete a pilot outcome through government-managed milestones and adoption.

## Scope (MVP)

- `pilot-logic.js` — validation, clearance helpers, milestone defaults
- `pilot-service.js` — proposal, approve, milestones, feedback, adoption
- `opportunities-service.js` — student match feed, accept match, discussion read/post
- Government modules: live pilot dashboard, adoption workflow, pilot proposal from matched research
- Student mobile: live Opportunities tab
- Migration `016_phase09_pilot_adoption.sql` — `pilot_projects`, `pilot_discussion_messages`, RLS
- Self-check: `node government-portal/js/pilot-adoption-self-check.mjs`
- Phase 08 fix: `membership_role` column in government membership lookup

## Out of scope (deferred)

- DOST “Recommend for Pilot” referral UI
- Pilot evidence file uploads
- Full retest loop automation after improvement request
- Scale/replicate to other LGUs
- Rich discussion workspace (attachments, threads)

## Deliverables

| File | Purpose |
|------|---------|
| [shared/js/pilot-logic.js](../../shared/js/pilot-logic.js) | Pure pilot/adoption helpers |
| [shared/js/pilot-service.js](../../shared/js/pilot-service.js) | Government pilot API |
| [shared/js/opportunities-service.js](../../shared/js/opportunities-service.js) | Student opportunities API |
| [government-portal/js/pilot-dashboard.js](../../government-portal/js/pilot-dashboard.js) | Pilot dashboard UI |
| [government-portal/js/adoption-workflow.js](../../government-portal/js/adoption-workflow.js) | Adoption UI |
| [government-portal/js/matched-research.js](../../government-portal/js/matched-research.js) | Pilot proposal form |
| [mobile/js/student-app.js](../../mobile/js/student-app.js) | Opportunities tab |
| [supabase/migrations/016_phase09_pilot_adoption.sql](../../supabase/migrations/016_phase09_pilot_adoption.sql) | Schema + RLS |
| [docs/test-cases-phase-09.md](../docs/test-cases-phase-09.md) | Manual tests |

## Completion checklist

- [x] Government can create pilot proposal after expressing interest
- [x] Clearance checklist gates pilot approval
- [x] Milestones tracked on pilot dashboard
- [x] Pilot feedback and adoption workflow
- [x] Student Opportunities tab shows matched needs
- [x] Student can accept match
- [x] Minimal pilot discussion thread
- [x] Activity log + notifications on key actions
- [ ] Manual E2E on linked Supabase (approver sign-off)

## Sign-off

| Approver | Date | Notes |
|----------|------|-------|
| | | Phase 09 MVP approved — proceed to Phase 10 |

---

**Next phase:** Phase 10 — Private Sector Commercialization
