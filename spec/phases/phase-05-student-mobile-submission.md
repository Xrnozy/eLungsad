# Phase 05 — Student Mobile Submission

## Status

**Complete** — submission wizard, writes, file upload, co-authors, visibility, secure record, and version history delivered. Manual end-to-end test on linked Supabase pending approver sign-off.

## Gate

A student can complete a valid submission end to end (see [docs/test-cases-phase-05.md](../docs/test-cases-phase-05.md)).

## Scope

- Six-step submission wizard: Details → Files → Authors → Visibility → Review → Submit
- `submission-service.js` — create draft, update, co-authors, PDF upload + SHA-256 hash, submit for verification
- Live data on Home and My Research when signed in; localStorage demo mode when not
- Secure record and version history sheets
- Migration `004_phase05_student_writes.sql` — queue insert on submit, co-author delete, notifications

## Out of scope (Phase 06+)

- School verification actions, adviser responses, escalation
- DOST evaluation pipeline
- Co-author accept/decline UI (invitee side — partial via notifications only)

## Deliverables

| File | Purpose |
|------|---------|
| [shared/js/submission-service.js](../../shared/js/submission-service.js) | Student write API |
| [mobile/js/submission-wizard.js](../../mobile/js/submission-wizard.js) | Multi-step wizard UI |
| [mobile/js/student-app.js](../../mobile/js/student-app.js) | Live lists + action wiring |
| [mobile/js/app.js](../../mobile/js/app.js) | Portal bootstrap |
| [supabase/migrations/004_phase05_student_writes.sql](../../supabase/migrations/004_phase05_student_writes.sql) | RLS for submit writes |

## Completion checklist

- [x] Submission stepper UI on mobile
- [x] Create / continue draft
- [x] PDF upload to `research-papers` bucket with document hash
- [x] Co-author invite (DB + demo localStorage)
- [x] Visibility selection
- [x] Submit → `co_author_pending` or `school_review` + verification queue
- [x] Secure record + version history views
- [x] Phase 05 test cases documented
- [ ] Manual E2E on linked Supabase (approver sign-off)

## Sign-off

| Approver | Date | Notes |
|----------|------|-------|
| | | Phase 05 approved — proceed to Phase 06 |

---

**Next phase:** Phase 06 — School Verification and Escalation
