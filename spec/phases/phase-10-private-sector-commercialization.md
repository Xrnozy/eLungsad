# Phase 10 — Private Sector Commercialization

## Status

**MVP complete** — discovery, NDA, expression of interest, rights verification, DOST facilitation, negotiation, agreement tracker.

## Gate

Commercial interest proceeds without bypassing rights checks: no direct purchase; expression of interest → rights verification → facilitated negotiation → documented agreement.

## Scope (MVP)

- `commercialization-logic.js` — validation, status helpers, NDA requirement rules
- `commercialization-service.js` — company, DOST, and student APIs
- Private company portal live modules (discovery, protected access, EOI, agreements)
- DOST shortlist panel: TAPI referral + case facilitation
- Student mobile: rights verification on Opportunities tab
- Migration `017_phase10_commercialization.sql` — `commercialization_cases`, `commercialization_messages`, RLS
- Self-check: `node private-company-portal/js/commercialization-self-check.mjs`

## Out of scope (deferred)

- Institution/sponsor rights verification UI
- Revenue-sharing ledger
- Negotiation file attachments
- Full TBI incubator application workflow
- E-signature integration

## Deliverables

| File | Purpose |
|------|---------|
| [shared/js/commercialization-logic.js](../../shared/js/commercialization-logic.js) | Pure commercialization helpers |
| [shared/js/commercialization-service.js](../../shared/js/commercialization-service.js) | Commercialization API |
| [private-company-portal/js/commercialization-workflow.js](../../private-company-portal/js/commercialization-workflow.js) | Company portal UI |
| [dost-portal/js/commercialization-panel.js](../../dost-portal/js/commercialization-panel.js) | DOST referral + facilitation UI |
| [mobile/js/student-app.js](../../mobile/js/student-app.js) | Student rights verification |
| [supabase/migrations/017_phase10_commercialization.sql](../../supabase/migrations/017_phase10_commercialization.sql) | Schema + RLS |
| [docs/test-cases-phase-10.md](../docs/test-cases-phase-10.md) | Manual tests |

## Completion checklist

- [x] Company can browse RLS-permitted discoverable research
- [x] Protected access requires NDA before EOI
- [x] Public summary allows direct expression of interest
- [x] Student can verify rights on Opportunities tab
- [x] DOST can refer to TAPI, approve NDA, verify rights, record agreement
- [x] No direct “Buy Research” button
- [x] Activity log + notifications on key actions
- [ ] Manual E2E on linked Supabase (approver sign-off)

## Sign-off

| Approver | Date | Notes |
|----------|------|-------|
| | | Phase 10 MVP approved — proceed to Phase 11 |

---

**Next phase:** Phase 11 — Cross-Portal Operations (complete — see [phase-11-cross-portal-operations.md](phase-11-cross-portal-operations.md))
