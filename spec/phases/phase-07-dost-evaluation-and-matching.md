# Phase 07 — DOST Evaluation and Matching

## Status

**MVP complete** — live DOST screening/evaluation queues, scorecard, eligible/shortlist/match, school endorsement bridge, student notifications.

## Gate

DOST can move an eligible record into a documented match with government need alignment.

## Scope (MVP)

- `dost-evaluation-logic.js` — status transitions, scorecard validation
- `dost-evaluation-service.js` — screening pass/return, evaluation, shortlist, match
- `school-endorsement-service.js` — research office endorse `compliance_review` → `dost_screening`
- Live modules: screening, evaluation, matching, shortlist; dashboard stats
- Migration `012_phase07_dost_evaluation.sql` — DOST queue insert, school endorse queue, notifications, government need update
- Self-check: `node dost-portal/js/dost-evaluation-self-check.mjs`

## Out of scope (deferred)

- Similarity review comparison UI (static notice remains)
- IP/disclosure interactive checklist
- Collaboration groups
- Pilot recommendation to government (Phase 08+)
- Commercialization referral
- Full evaluator directory / assign UI beyond demo assign button

## Deliverables

| File | Purpose |
|------|---------|
| [shared/js/dost-evaluation-logic.js](../../shared/js/dost-evaluation-logic.js) | Pure transition helpers |
| [shared/js/dost-evaluation-service.js](../../shared/js/dost-evaluation-service.js) | DOST write API |
| [shared/js/school-endorsement-service.js](../../shared/js/school-endorsement-service.js) | School → DOST bridge |
| [dost-portal/js/screening-queue.js](../../dost-portal/js/screening-queue.js) | Screening UI |
| [dost-portal/js/evaluation-queue.js](../../dost-portal/js/evaluation-queue.js) | Scorecard UI |
| [dost-portal/js/matching-panel.js](../../dost-portal/js/matching-panel.js) | Match + shortlist UI |
| [school-portal/js/endorsement-queue.js](../../school-portal/js/endorsement-queue.js) | Endorsement UI |
| [supabase/migrations/012_phase07_dost_evaluation.sql](../../supabase/migrations/012_phase07_dost_evaluation.sql) | RLS for Phase 07 writes |
| [docs/test-cases-phase-07.md](../docs/test-cases-phase-07.md) | Manual tests |

## Completion checklist

- [x] Screening queue loads from `review_queues` (`dost_screening`)
- [x] Pass screening → `dost_review` + `dost_evaluation` queue
- [x] Evaluation scorecard → mark eligible or request revision
- [x] Shortlist eligible research
- [x] Match to open government need → `matched` + need status update
- [x] School endorse → `dost_screening` queue
- [x] Student notifications on DOST decisions
- [x] Activity log entries on decisions
- [ ] Manual E2E on linked Supabase (approver sign-off)

## Phase 06 carry-over (not blocking Phase 07)

- Interactive compliance checklist saves (still static)
- Declare conflict of interest

## Sign-off

| Approver | Date | Notes |
|----------|------|-------|
| | | Phase 07 MVP approved — proceed to Phase 08 |

---

**Next phase:** Phase 08 — Citizen and Government Needs
