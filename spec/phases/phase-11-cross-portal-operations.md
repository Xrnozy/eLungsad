# Phase 11 — Cross-Portal Operations

## Status

**MVP complete** — global search, notifications center, activity log, deadline overview, CSV export across web portals.

## Gate

Cross-portal events remain consistent and traceable: shared notifications, searchable records, filtered activity history, and deadline visibility on every role-based portal dashboard.

## Scope (MVP)

- `operations-logic.js` — search normalization, deadline tone, activity labels, CSV builder, filters
- `operations-service.js` — notifications, activity log, global search, upcoming deadlines
- `portal-operations.js` — header search + notifications bell, dashboard operations panel
- Migration `018_phase11_cross_portal_operations.sql` — government activity-log RLS + search indexes
- Wired into school, DOST, government, and private company portals
- Self-check: `node shared/js/operations-self-check.mjs`

## Out of scope (deferred)

- Full-text search across all profile/org tables
- Scheduled server-side deadline cron (client sim-clock remains school-only)
- Saved filter presets per user
- PDF report templates
- Real-time websocket push

## Deliverables

| File | Purpose |
|------|---------|
| [shared/js/operations-logic.js](../../shared/js/operations-logic.js) | Pure operations helpers |
| [shared/js/operations-service.js](../../shared/js/operations-service.js) | Operations API |
| [shared/js/portal-operations.js](../../shared/js/portal-operations.js) | Shared portal UI |
| [supabase/migrations/018_phase11_cross_portal_operations.sql](../../supabase/migrations/018_phase11_cross_portal_operations.sql) | RLS + indexes |
| [docs/test-cases-phase-11.md](../docs/test-cases-phase-11.md) | Manual tests |

## Completion checklist

- [x] Global search in portal header (role-scoped, RLS-enforced)
- [x] Notifications bell with unread badge and mark-read
- [x] Dashboard operations panel: stats, deadlines, activity log
- [x] Activity log filters (submissions, pilots, commercial, government)
- [x] CSV activity export
- [x] School deadline engine refreshes operations panel
- [x] Government activity-log RLS for needs and citizen reports
- [ ] Manual E2E on linked Supabase (approver sign-off)

## Sign-off

| Approver | Date | Notes |
|----------|------|-------|
| | | Phase 11 MVP approved — proceed to Phase 12 |

---

**Next phase:** Phase 12 — Testing, Demo, and Deployment (**complete** — see [phase-12-testing-demo-and-deployment.md](phase-12-testing-demo-and-deployment.md))
