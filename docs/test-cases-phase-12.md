# Phase 12 — Testing, demo, and deployment

Pre-presentation checklist and automated smoke tests. Completes the Phase 12 gate: demo is stable, reproducible, documented, and presentation-ready.

## Automated smoke (required)

```bash
npm run smoke
# alias:
npm run test
```

Runs seven logic self-checks (Phases 06–11), verifies all nine HTML entry points exist, and confirms migrations `001`–`018` are present.

Expected final line: `smoke: all checks passed`

### Individual self-checks (debug)

```bash
node shared/js/operations-self-check.mjs
node school-portal/js/verification-self-check.mjs
node school-portal/js/deadline-self-check.mjs
node dost-portal/js/dost-evaluation-self-check.mjs
node government-portal/js/government-needs-self-check.mjs
node government-portal/js/pilot-adoption-self-check.mjs
node private-company-portal/js/commercialization-self-check.mjs
```

---

## Pre-demo manual checklist

### Environment

- [ ] Supabase project linked; `supabase db push` applied through `018`
- [ ] `supabase db query --linked -f supabase/seed.sql` executed
- [ ] `.env` has `SUPABASE_URL` and **anon** `SUPABASE_ANON_KEY` only
- [ ] `npm run smoke` passes
- [ ] `npm run dev` serves `http://localhost:3000`
- [ ] No service-role key in repo or `.env`

### Launcher & portals

- [ ] [index.html](../index.html) loads all six portal cards
- [ ] [login.html](../login.html) signs in as Maria, research office, DOST evaluator
- [ ] [showcase.html](../showcase.html) supports multi-pane sign-in
- [ ] Mobile renders at 360px and 430px widths
- [ ] School, DOST, government, company portals show operations header (search + bell)

### Golden-path spot checks (linked Supabase)

- [ ] Student can view seeded submission status on mobile
- [ ] School verification queue has pending items
- [ ] DOST screening queue loads Micro-Hydro / seeded records
- [ ] Government citizen reports list seed flooding report
- [ ] Company discovery lists shortlist-eligible research
- [ ] Cross-portal search returns results (query ≥2 chars)
- [ ] Activity log CSV export downloads

### Security & accessibility (spot)

- [ ] Wrong-role login blocked from foreign portal data (see Phase 04)
- [ ] Focus visible on primary buttons; form labels present
- [ ] Simulation footer visible on launcher

---

## Responsive widths

Test at **360px**, **430px**, **768px**, and **1280px** (DevTools). Priority: mobile student app, school verification panel, DOST queue detail.

---

## Demo script

Full narrated walkthrough: [demo-walkthrough.md](demo-walkthrough.md)

Deployment: [deployment.md](deployment.md)

---

## Sign-off

| Approver | Date | Notes |
|----------|------|-------|
| | | Phase 12 MVP — project handoff |
