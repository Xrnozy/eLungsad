# Phase 06 — School Verification and Escalation

## Status

**MVP complete** — live verification queue, affirm/return, **review deadlines + escalation engine**, sim-date picker, school-head escalation actions, student independent-review CTA. Compliance checklist UI remains static placeholder.

## Gate

Every adviser response path for the core verification step reaches a controlled outcome: affirm → `compliance_review` + compliance queue; return → `returned_for_correction` + student notification.

## Scope (MVP)

- `school-verification-service.js` — list queue, detail, affirm, return
- Live **Verification queue** module in school portal (signed-in adviser / research office)
- Migration `010_phase06_school_verification.sql` — school insert for compliance queue + student notifications
- Student mobile: `returned_for_correction` editable in drafts; notifications show school decisions
- Self-check: `node school-portal/js/verification-self-check.mjs`

## Out of scope (deferred)

- Interactive compliance checklist saves
- Escalation queue actions (assign alternative verifier)
- Independent track workflow
- Declare conflict of interest
- DOST endorsement from school portal

## Deliverables

| File | Purpose |
|------|---------|
| [shared/js/school-verification-service.js](../../shared/js/school-verification-service.js) | School write API |
| [school-portal/js/verification-queue.js](../../school-portal/js/verification-queue.js) | Queue UI |
| [supabase/migrations/010_phase06_school_verification.sql](../../supabase/migrations/010_phase06_school_verification.sql) | RLS for school writes |
| [docs/test-cases-phase-06.md](../docs/test-cases-phase-06.md) | Manual tests |

## Completion checklist

- [x] Verification queue loads from `review_queues` (`school_verification`)
- [x] Affirm → `compliance_review`, queue completed, compliance queue created
- [x] Return → `returned_for_correction`, student notified
- [x] Activity log entries on decisions
- [x] Student sees updated status + notification
- [ ] Manual E2E on linked Supabase (approver sign-off)

## Sign-off

| Approver | Date | Notes |
|----------|------|-------|
| | | Phase 06 MVP approved — proceed to Phase 07 |

---

**Next phase:** Phase 07 — DOST Evaluation and Matching
