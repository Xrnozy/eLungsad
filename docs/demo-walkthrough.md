# eLunsad — Full demo walkthrough

Presentation script for the complete research-to-impact simulation (Phases 05–11). Password for all accounts: **`Demo@eLunsad2026`**.

## Before you present

| Step | Command / action |
|------|------------------|
| 1 | `supabase db push` and `supabase db query --linked -f supabase/seed.sql` (see [deployment.md](deployment.md)) |
| 2 | Copy `.env.example` → `.env` with anon key only |
| 3 | `npm run smoke` — all self-checks and entry points must pass |
| 4 | `npm run dev` → open `http://localhost:3000` |
| 5 | Optional: open [showcase.html](../showcase.html) for multi-pane demo |

**Accounts reference:** [supabase/credentials.md](../supabase/credentials.md)

---

## Option A — Golden path (~25 min, live Supabase)

Use [showcase.html](../showcase.html) with 4–6 panes, or switch browser tabs. Narrate the traceable audit trail at each step.

### 1. Student submission (Phase 05)

| Actor | Account | Portal |
|-------|---------|--------|
| Student | `maria.santos@student.umak.edu.ph` | Mobile `/mobile/` |

1. **Submit research** → six-step wizard (details → files → authors → visibility → review → submit).
2. Show **secure record** (document hash, version).
3. Open **Notifications** — submission confirmation.

*Shortcut:* Seed already includes *Smart Irrigation* and *Water Quality Sensor Network* if you skip live submit.

### 2. School verification (Phase 06)

| Actor | Account | Portal |
|-------|---------|--------|
| Adviser | `ana.reyes@umak.edu.ph` | School |
| Research office | `research.office@umak.edu.ph` | School |

1. **Verification queue** → affirm or return with comment (≥10 chars).
2. Research office: **Endorse to DOST** on a verified submission.
3. Student mobile: status badge and notification update.

*Deadline demo:* Use school **simulated date** picker (header) to show overdue / escalation labels.

### 3. DOST evaluation (Phase 07)

| Actor | Account | Portal |
|-------|---------|--------|
| Evaluator | `evaluator@dost.gov.ph` | DOST |

1. **Screening queue** → mark complete / return for revision.
2. **Technical evaluation** → score and recommendation.
3. **Problem matching** → match research to LGU Makati need (*Flood-prone barangay drainage*).

### 4. Citizen & government needs (Phase 08)

| Actor | Account | Portal |
|-------|---------|--------|
| Citizen | `citizen@example.ph` | Citizen report |
| Planner | `planner@lgu-makati.gov.ph` | Government |

1. Citizen: submit a non-emergency report (title ≥5, description ≥20 chars).
2. Government: **Citizen reports** → validate → convert to need (or post need directly).
3. Government: **Matched research** → express interest.
4. Student mobile: **Opportunities** tab → match card.

### 5. Pilot & adoption (Phase 09)

| Actor | Account | Portal |
|-------|---------|--------|
| Planner | `planner@lgu-makati.gov.ph` | Government |
| Student | `maria.santos@student.umak.edu.ph` | Mobile |

1. **Matched research** → create pilot proposal (location, duration, criteria).
2. **Pilot dashboard** → clearances → approve → milestones → feedback → recommend adoption.
3. **Recommend adoption** → finalize → submission status `adopted`.
4. Student: adoption notification.

### 6. Commercialization (Phase 10)

| Actor | Account | Portal |
|-------|---------|--------|
| Company | `partner@agritech-demo.ph` | Private company |
| DOST | `evaluator@dost.gov.ph` | DOST |
| Student | `maria.santos@student.umak.edu.ph` | Mobile |

1. Company: **Discovery** → protected access / NDA → expression of interest.
2. DOST: **Shortlist research** → refer TAPI, approve NDA, verify rights, record agreement.
3. Student: **Opportunities** → verify rights.

### 7. Cross-portal operations (Phase 11)

Any web portal (school, DOST, government, company):

1. Header **search** (≥2 chars) — role-scoped results.
2. **Notifications** bell — unread badge, mark read.
3. Dashboard **Operations overview** — deadlines, activity log, CSV export.

---

## Option B — Seed fast path (~10 min)

Seed data pre-loads submissions, queues, a government need, and notifications. Skip Phases 05–07 live steps and start at:

1. Government match review (Phase 08) with `planner@lgu-makati.gov.ph`
2. Pilot dashboard (Phase 09)
3. Company discovery (Phase 10)
4. Operations panel (Phase 11)

---

## Option C — Static preview (no Supabase)

```bash
npx serve .
```

- All portals open in **demo mode** (no auth redirect).
- Mobile submission persists to `localStorage` only.
- Use for UI/layout review, not RLS or live workflow.

---

## Showcase layout

[showcase.html](../showcase.html) — recommended panes:

| Pane | Email |
|------|-------|
| Mobile | `maria.santos@student.umak.edu.ph` |
| School | `research.office@umak.edu.ph` |
| DOST | `evaluator@dost.gov.ph` |
| Government | `planner@lgu-makati.gov.ph` |
| Company | `partner@agritech-demo.ph` |

Sign in once per pane. Layout: **3-up split** for judges; **focus** for narrated single-flow.

---

## Talking points

- **Simulation disclaimer** — not eGovPH, DOST, or any official government system.
- **RLS enforcement** — access denied at database layer, not just hidden buttons.
- **Audit trail** — activity log, versions, notifications across portals.
- **Authorship** — secure record hash, co-author consent flow.

---

## Troubleshooting during demo

| Issue | Fix |
|-------|-----|
| Login redirect loop | Use `npm run dev`, not `npx serve` |
| "Database error querying schema" | Run `supabase/fix-auth-users.sql` |
| Submission blocked by RLS | Run `supabase/quick-fix-submission.sql` |
| Empty dashboard stats | Confirm seed ran; check `.env` anon key |
| Wrong portal after login | Sign in from the correct portal tab (sessions are per-path) |

---

## Per-phase test checklists

| Phase | Doc |
|-------|-----|
| 02 UI | [test-cases.md](test-cases.md) |
| 03 RLS | [test-cases-phase-03.md](test-cases-phase-03.md) |
| 04 Auth | [test-cases-phase-04.md](test-cases-phase-04.md) |
| 05 Submit | [test-cases-phase-05.md](test-cases-phase-05.md) |
| 06 School | [test-cases-phase-06.md](test-cases-phase-06.md) |
| 07 DOST | [test-cases-phase-07.md](test-cases-phase-07.md) |
| 08 Citizen/Gov | [test-cases-phase-08.md](test-cases-phase-08.md) |
| 09 Pilot | [test-cases-phase-09.md](test-cases-phase-09.md) |
| 10 Commercial | [test-cases-phase-10.md](test-cases-phase-10.md) |
| 11 Operations | [test-cases-phase-11.md](test-cases-phase-11.md) |
| 12 Smoke | [test-cases-phase-12.md](test-cases-phase-12.md) |
