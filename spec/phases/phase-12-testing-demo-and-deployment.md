# Phase 12 — Testing, Demo, and Deployment

## Status

**MVP complete** — smoke runner, demo walkthrough, deployment guide, README handoff.

## Gate

Demo is stable, reproducible, documented, and presentation-ready.

## Scope (MVP)

- `scripts/run-smoke-checks.mjs` — aggregates all Phase 06–11 logic self-checks + entry-point + migration presence checks
- `npm run smoke` / `npm run test` — single command pre-demo validation
- [docs/demo-walkthrough.md](../../docs/demo-walkthrough.md) — full golden-path presentation script
- [docs/deployment.md](../../docs/deployment.md) — Supabase + local dev + static hosting notes
- [docs/test-cases-phase-12.md](../../docs/test-cases-phase-12.md) — pre-demo checklist
- README finalized with all phases (05–11), accounts, migrations list
- Launcher updated to Phase 12 badge

## Out of scope (deferred)

- CI/CD pipeline to production
- Playwright/Cypress full browser E2E
- Automated accessibility audit tooling
- Load / performance testing
- Production secret rotation automation

## Deliverables

| File | Purpose |
|------|---------|
| [scripts/run-smoke-checks.mjs](../../scripts/run-smoke-checks.mjs) | Consolidated smoke runner |
| [docs/demo-walkthrough.md](../../docs/demo-walkthrough.md) | Demo script (all phases) |
| [docs/deployment.md](../../docs/deployment.md) | Deploy guide |
| [docs/test-cases-phase-12.md](../../docs/test-cases-phase-12.md) | Phase 12 checklist |
| [package.json](../../package.json) | `smoke` / `test` scripts, `"type": "module"` |

## Phase 11 audit (blocking fixes)

- [x] All seven self-check scripts pass
- [x] Operations wired in school, DOST, government, company portals (by design — mobile/citizen excluded)
- [x] Launcher phase badge updated from Phase 04
- [x] `supabase/README.md` migration table extended through 018
- [ ] Manual E2E on linked Supabase (approver sign-off — same as prior phases)

## Completion checklist

- [x] `npm run smoke` runs all logic self-checks
- [x] Demo walkthrough covers Phases 05–11 golden path
- [x] Deployment guide (Supabase + `npm run dev` + static options)
- [x] README lists all phases, demo accounts, migrations 001–018
- [x] Phase 12 spec and test doc created
- [ ] Presenter dry-run on linked Supabase (approver sign-off)

## Sign-off

| Approver | Date | Notes |
|----------|------|-------|
| | | Phase 12 MVP — project complete |

---

**Project complete** — all 12 phases delivered (00–12).
