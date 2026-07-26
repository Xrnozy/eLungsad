# Phase 02 — Project Foundation

## Status

**Complete** — ready for manual testing and sign-off.

## Gate

All entry points load and share the same base design system.

## Completed Outputs

### Shared design system

- [shared/css/tokens.css](../shared/css/tokens.css) — colors, typography, spacing, radius, elevation
- [shared/css/base.css](../shared/css/base.css) — reset, fonts, focus styles
- [shared/css/components.css](../shared/css/components.css) — buttons, cards, nav, forms, modals
- [shared/css/utilities.css](../shared/css/utilities.css) — layout helpers
- [shared/css/portal-desktop.css](../shared/css/portal-desktop.css) — desktop portal layout
- [shared/assets/logo.svg](../shared/assets/logo.svg) — project mark

### Shared JavaScript

- [shared/js/ui.js](../shared/js/ui.js) — toast, modal, sheet, tabs, mobile/desktop nav
- [shared/js/icons.js](../shared/js/icons.js) — inline SVG icons
- [shared/js/portal-shell.js](../shared/js/portal-shell.js) — desktop portal initializer
- [shared/js/supabase-client.js](../shared/js/supabase-client.js) — stub (Phase 03)
- [shared/js/auth.js](../shared/js/auth.js) — stub (Phase 04)
- [shared/js/permissions.js](../shared/js/permissions.js) — stub (Phase 04)
- [shared/js/data-service.js](../shared/js/data-service.js) — stub (Phase 03)

### Entry points

- [index.html](../../index.html) — demo portal launcher
- [mobile/](../../mobile/) — student mobile simulation
- [school-portal/](../../school-portal/) — school / institutional portal
- [dost-portal/](../../dost-portal/) — DOST evaluation portal
- [government-portal/](../../government-portal/) — government adopter portal
- [private-company-portal/](../../private-company-portal/) — commercialization portal
- [citizen-report-portal/](../../citizen-report-portal/) — citizen problem intake

### Documentation

- [docs/test-cases.md](../../docs/test-cases.md) — manual test checklist
- [README.md](../../README.md) — setup instructions

## Self-check (agent)

- [x] All portal folders created with `index.html`, `css/portal.css`, `js/app.js`
- [x] Shared CSS loads from all entry points via relative paths
- [x] No Supabase credentials in frontend
- [x] Simulation disclaimer on every portal
- [x] Mobile bottom navigation with 5 destinations + raised center action
- [x] Desktop sidebars with module switching

## Known Limitations

- No database, authentication, or persistent data
- All backend JS modules throw or return stubs
- Placeholder counts and sample names only
- No real file upload, SHA-256 secure record, or workflow state machines
- Logo is an original SVG mark, not official government artwork

## Screenshots (capture during testing)

| Screen | File |
|--------|------|
| Root launcher | `screenshots/phase-02-launcher.png` |
| Mobile home | `screenshots/phase-02-mobile-home.png` |
| School dashboard | `screenshots/phase-02-school-dashboard.png` |
| Citizen report form | `screenshots/phase-02-citizen-report.png` |

## Sign-off

| Approver | Date | Notes |
|----------|------|-------|
| | | Phase 02 approved — proceed to Phase 03 |

---

**Next phase:** [Phase 03 — Supabase Data and Security](phase-03-supabase-data-and-security.md) (not yet created)
