# eLunsad

Web-based simulation of a government research-to-impact platform. Students submit research, institutions verify, DOST evaluates, government runs pilots, and private companies enter facilitated commercialization discussions.

**Current phase:** 12 — Testing, demo, and deployment (complete)

## Quick start

### `npm run dev` (recommended)

1. Copy `.env.example` to `.env` and set `SUPABASE_URL` and `SUPABASE_ANON_KEY` (anon key only).
2. Start the dev server:

```bash
npm run dev
```

Then open the URL shown (usually `http://localhost:3000`) and use the portal launcher.

Credentials stay in `.env` only — the dev server serves them at `/shared/js/runtime-env.js` at request time and never writes them to disk.

With `.env` configured, portals enforce Supabase auth: unauthenticated visitors are redirected to `login.html`. Sign in using the demo accounts in [supabase/credentials.md](supabase/credentials.md).

Each portal keeps its own login session on the same origin (e.g. you can be signed in as a student in `/mobile/` and as DOST staff in `/dost-portal/` at the same time). Sessions are stored under separate `localStorage` keys per portal path.

### Pre-demo validation

```bash
npm run smoke
```

Runs all logic self-checks (Phases 06–11), verifies portal entry points, and confirms migrations 001–018 exist.

### `npx serve .` (static demo only)

```bash
npx serve .
```

Use this for a quick static preview with **no auth and no login** — Supabase credentials are not loaded, so all portals open in demo mode without redirects.

Alternatively, open `index.html` directly in a browser. ES modules work best with a local server.

---

## Demo walkthrough

Full presentation script: [docs/demo-walkthrough.md](docs/demo-walkthrough.md)

System flow (actors, status transitions, portals): [docs/system-flow.md](docs/system-flow.md)

Detailed user flow (every step, field, button & validation gate): [docs/detailed-user-flow.md](docs/detailed-user-flow.md)

Multi-pane demo: [showcase.html](showcase.html) — sign in as different accounts per pane.

**Password (all accounts):** `Demo@eLunsad2026`

| Display name | Email | Portal |
|--------------|-------|--------|
| Maria Santos | `maria.santos@student.umak.edu.ph` | Mobile |
| Dr. Ana Reyes | `ana.reyes@umak.edu.ph` | School (adviser) |
| UMAK Research Office | `research.office@umak.edu.ph` | School |
| Dr. Mendoza | `evaluator@dost.gov.ph` | DOST |
| LGU Makati Planner | `planner@lgu-makati.gov.ph` | Government |
| AgriTech Demo Corp | `partner@agritech-demo.ph` | Private company |
| Community Reporter | `citizen@example.ph` | Citizen report |

Full list with UUIDs: [supabase/credentials.md](supabase/credentials.md)

---

## Deployment

See [docs/deployment.md](docs/deployment.md) for Supabase setup, `npm run dev`, static hosting, and troubleshooting.

```bash
supabase db push
supabase db query --linked -f supabase/seed.sql
supabase db query --linked -f supabase/fix-auth-users.sql
npm run dev
```

---

## Phase guide

| Phase | Focus | Key doc |
|------:|-------|---------|
| 03 | Supabase schema, RLS, seed | [test-cases-phase-03.md](docs/test-cases-phase-03.md) |
| 04 | Auth and role routing | [test-cases-phase-04.md](docs/test-cases-phase-04.md) |
| 05 | Student mobile submission | [test-cases-phase-05.md](docs/test-cases-phase-05.md) |
| 06 | School verification | [test-cases-phase-06.md](docs/test-cases-phase-06.md) |
| 07 | DOST evaluation & matching | [test-cases-phase-07.md](docs/test-cases-phase-07.md) |
| 08 | Citizen reports & gov needs | [test-cases-phase-08.md](docs/test-cases-phase-08.md) |
| 09 | Pilot & adoption | [test-cases-phase-09.md](docs/test-cases-phase-09.md) |
| 10 | Commercialization | [test-cases-phase-10.md](docs/test-cases-phase-10.md) |
| 11 | Cross-portal operations | [test-cases-phase-11.md](docs/test-cases-phase-11.md) |
| 12 | Testing, demo, deploy | [demo-walkthrough.md](docs/demo-walkthrough.md) |

### Phase 05 — Student submission

1. Open [mobile/](mobile/) (with or without sign-in).
2. Tap **Submit research** and complete the six-step wizard.
3. Migration: `004_phase05_student_writes.sql` (included in `db push`).

### Phase 06 — School verification

1. Sign in as `ana.reyes@umak.edu.ph` or `research.office@umak.edu.ph` in the **School** tab.
2. Open **Verification queue** — affirm or return student submissions.
3. Migration: `010_phase06_school_verification.sql`.

### Phase 07 — DOST evaluation

1. Research office: **Endorse to DOST** on verified submission.
2. DOST: `evaluator@dost.gov.ph` — screening, technical review, matching.
3. Migration: `012_phase07_dost_evaluation.sql`.

### Phase 08 — Citizen & government needs

1. Citizen: `citizen@example.ph` — submit report.
2. Government: `planner@lgu-makati.gov.ph` — validate, convert to need, express interest on matches.
3. Migration: `015_phase08_citizen_government.sql`.

### Phase 09 — Pilot & adoption

1. Government: create pilot from matched research → approve → milestones → adoption.
2. Student mobile: **Opportunities** tab shows match and pilot status.
3. Migration: `016_phase09_pilot_adoption.sql`.

### Phase 10 — Commercialization

1. Company: `partner@agritech-demo.ph` — discovery, NDA, expression of interest.
2. DOST: rights verification and agreement in **Shortlist research**.
3. Migration: `017_phase10_commercialization.sql`.

### Phase 11 — Cross-portal operations

1. Any web portal (school, DOST, government, company): header search, notifications bell, dashboard operations panel.
2. Migration: `018_phase11_cross_portal_operations.sql`.

### Phase 12 — Testing & handoff

1. `npm run smoke` — all self-checks pass.
2. Follow [docs/demo-walkthrough.md](docs/demo-walkthrough.md) for presentation.
3. Checklist: [docs/test-cases-phase-12.md](docs/test-cases-phase-12.md).

---

## Migrations (001–018)

| # | File | Phase |
|---|------|-------|
| 1 | `001_initial_schema.sql` | 03 |
| 2 | `002_rls_policies.sql` | 03 |
| 3 | `003_storage_buckets.sql` | 03 |
| 4 | `004_phase05_student_writes.sql` | 05 |
| 5 | `005_fix_student_submission_rls.sql` | 05 |
| 6 | `006_create_research_draft_rpc.sql` | 05 |
| 7 | `007_co_author_invite_notify.sql` | 05 |
| 8 | `008_co_authors_metadata.sql` | 05 |
| 9 | `009_co_author_read_submitter_profile.sql` | 05 |
| 10 | `010_phase06_school_verification.sql` | 06 |
| 11 | `011_school_review_deadlines.sql` | 06 |
| 12 | `012_phase07_dost_evaluation.sql` | 07 |
| 13 | `013_dost_queue_submission_view.sql` | 07 |
| 14 | `014_fix_school_endorse_rls.sql` | 07 |
| 15 | `015_phase08_citizen_government.sql` | 08 |
| 16 | `016_phase09_pilot_adoption.sql` | 09 |
| 17 | `017_phase10_commercialization.sql` | 10 |
| 18 | `018_phase11_cross_portal_operations.sql` | 11 |

Full schema reference: [docs/database.md](docs/database.md)

Apply all: `supabase db push`

---

## Project structure

```text
elunsad/
├── index.html                 # Demo portal launcher
├── login.html                 # Sign in (Phase 04)
├── showcase.html              # Multi-account demo panes
├── mobile/                    # Student mobile simulation (360–430px)
├── school-portal/             # Adviser & research office
├── dost-portal/               # DOST evaluation
├── government-portal/         # LGU / agency adopters
├── private-company-portal/    # Commercialization
├── citizen-report-portal/     # Non-emergency problem intake
├── shared/
│   ├── css/                   # Design tokens & components
│   ├── js/                    # UI helpers, Supabase client, services
│   └── assets/                # Logo, icons
├── scripts/
│   ├── dev-server.mjs         # npm run dev
│   └── run-smoke-checks.mjs   # npm run smoke
├── supabase/
│   ├── migrations/            # Ordered SQL schema + RLS + storage
│   ├── seed.sql               # Demo data
│   └── credentials.md         # Demo accounts
├── spec/                      # Project specification
└── docs/                      # Database, permissions, test cases, deployment
```

## Design system

Visual design follows [spec/design.md](spec/design.md). Icons use [Lucide](https://lucide.dev) (ISC License) as inline SVG.

- Primary blue `#2463e8`, white canvas, pale-blue service tiles
- Poppins headings, Inter forms
- eGovPH-inspired citizen-friendly government-service aesthetic

## Testing

```bash
npm run test    # same as npm run smoke
```

| Phase | Checklist |
|-------|-----------|
| 02 | [docs/test-cases.md](docs/test-cases.md) |
| 03 | [docs/test-cases-phase-03.md](docs/test-cases-phase-03.md) |
| 04 | [docs/test-cases-phase-04.md](docs/test-cases-phase-04.md) |
| 05 | [docs/test-cases-phase-05.md](docs/test-cases-phase-05.md) |
| 06 | [docs/test-cases-phase-06.md](docs/test-cases-phase-06.md) |
| 07 | [docs/test-cases-phase-07.md](docs/test-cases-phase-07.md) |
| 08 | [docs/test-cases-phase-08.md](docs/test-cases-phase-08.md) |
| 09 | [docs/test-cases-phase-09.md](docs/test-cases-phase-09.md) |
| 10 | [docs/test-cases-phase-10.md](docs/test-cases-phase-10.md) |
| 11 | [docs/test-cases-phase-11.md](docs/test-cases-phase-11.md) |
| 12 | [docs/test-cases-phase-12.md](docs/test-cases-phase-12.md) |

## Specification

- [spec/spec.md](spec/spec.md) — project scope and stack
- [spec/features.md](spec/features.md) — feature inventory
- [spec/phasing.md](spec/phasing.md) — development phases
- [spec/phases/phase-12-testing-demo-and-deployment.md](spec/phases/phase-12-testing-demo-and-deployment.md) — Phase 12 record

## Documentation

- [docs/database.md](docs/database.md) — schema and migrations
- [docs/permissions.md](docs/permissions.md) — role × resource matrix
- [docs/deployment.md](docs/deployment.md) — deploy guide
- [docs/demo-walkthrough.md](docs/demo-walkthrough.md) — full demo script

## Important

This is a **simulation**, not an official eGovPH, DOST, or government system. Never commit the Supabase **service-role** key or `.env`.

## Tech stack

- Frontend: vanilla HTML, CSS, JavaScript (ES modules)
- Backend: Supabase (Auth, PostgreSQL, Storage, RLS)
- Supabase JS: loaded via [esm.sh](https://esm.sh) CDN (no npm install required)
