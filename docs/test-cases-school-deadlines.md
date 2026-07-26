# School review deadlines & escalation — test cases

Prerequisites: `supabase db push` (migrations `010` + `011`), seed loaded, `npm run dev`, password `Demo@eLunsad2026`.

**Load seed data:** `supabase db reset` (local) or `supabase db seed` on a linked project. Deadline scenarios require Supabase — static demo mode (no `.env` Supabase URL) does not include these rows.

## Seed submissions (sim baseline **2026-07-25**)

Set the school portal date picker to **2026-07-25** (or click through days) to exercise reminders and escalation. Each row has `metadata.seed_scenario` for grep/debug.

| Scenario | UUID (suffix) | Title | Student | Reviewer | `started_at` → `deadline_at` | At sim 2026-07-25 |
|----------|---------------|-------|---------|----------|------------------------------|-------------------|
| **A** — just submitted | `…000003` | Solar-Powered Soil Nutrient Analyzer | Carlos Rivera | Ana Reyes | 2026-07-25 → 2026-08-04 | Day 0; no reminders yet |
| **B** — day 5 reminder | `…000004` | Barangay Flood Early Warning Mesh | Maria Santos | Ana Reyes | 2026-07-20 → 2026-07-30 | Day 5; day-5 reminder fires on `processReviewDeadlines` |
| **C** — day 8 window | `…000005` | Municipal Waste Sorting Assist Robot | Juan Dela Cruz | Ana Reyes | 2026-07-17 → 2026-07-27 | Day 8; day-8 reminder due (`reminders_sent: [5]`) |
| **D** — deadline today | `…000006` | Coastal Erosion Drone Survey | Carlos Rivera | Ana Reyes | 2026-07-15 → 2026-07-25 | Day 10; deadline reminder due (`reminders_sent: [5,8]`) |
| **E** — past deadline | `…000007` | Aquaponics pH Auto-Balancer | Maria Santos | Ana Reyes | 2026-07-14 → 2026-07-24 | Day 11; escalates on next `processReviewDeadlines` |
| **F** — escalated | `…000008` | Heritage Building Moisture Sensors | Juan Dela Cruz | Research office | escalated 2026-07-16 | In **Escalation queue** (`escalation_level: school_head`) |
| **G** — independent eligible | `…000009` | Open Campus Air Quality Network | Maria Santos | Research office | escalated 2026-07-18 | Student sees **Start Independent Review** (`independent_eligible_at: 2026-07-25`) |

**Status mix (non-deadline):**

| Seed | UUID (suffix) | Status | Notes |
|------|---------------|--------|-------|
| returned | `…00000a` | `returned_for_correction` | Bamboo Bike Frame — no verification queue |
| compliance | `…00000b` | `compliance_review` | Micro-Hydro — `school_compliance` queue for research office |
| co_author | `…00000c` | `co_author_pending` | Indigenous Plant DB — Juan co-author pending; no verification queue yet |

**Legacy walkthrough:** Smart Irrigation (`c0000000-…000001`, started 2026-07-18) remains the step-by-step calendar table below (day 5 = Jul 23, deadline = Jul 28).

**Extra account:** `carlos.rivera@student.umak.edu.ph` / `Demo@eLunsad2026`

## Self-check (no DB)

```bash
node school-portal/js/deadline-self-check.mjs
node school-portal/js/verification-self-check.mjs
```

## Calendar simulator — full scenario

Assume a fresh student submission entered `school_review` on **2026-07-18** (metadata `school_review.started_at`).

| Step | Action | Expected |
|------|--------|----------|
| 1 | Student submits research (no pending co-authors) | `status=school_review`, `metadata.school_review.deadline_at` = start + 10 days, verification queue row |
| 2 | Sign in as `ana.reyes@umak.edu.ph`, open **School portal** | Date picker visible in header |
| 3 | Set simulated date to **2026-07-23** (day 5) | Banner “Simulating: Jul 23, 2026”; toast may show reminders; `notifications` for student + adviser with day 5 |
| 4 | Set date to **2026-07-26** (day 8) | Day 8 reminders sent (once) |
| 5 | Set date to **2026-07-28** (day 10) | Day 10 / deadline reminders |
| 6 | Set date to **2026-07-29** (day 11) | Auto-escalation: `escalation_level=school_head`, `school_escalation` queue row, verification queue completed |
| 7 | Sign in as `research.office@umak.edu.ph`, open **Escalation queue** | Smart Irrigation listed with 5 action buttons |
| 8 | **Confirm submission** OR **Request corrections** OR **Allow independent track** | Status moves per action; queues completed |
| 9 | (Alt path) Do nothing on escalation; set date to **+7 days** after `escalated_at` | Student notified; `escalation_level=independent_eligible` |
| 10 | Sign in as `maria.santos@student.umak.edu.ph` | My Research shows countdown; **Start Independent Review** when eligible |
| 11 | Click **Start Independent Review** | `status=independent_track` |

## School head actions

| Action | Wired? | Outcome |
|--------|--------|---------|
| Confirm submission | Full | Same as affirm → `compliance_review` |
| Assign another reviewer | Partial | Resets 10-day deadline, reassigns adviser (same seed adviser id) |
| Request corrections | Full | `returned_for_correction` + student notify |
| Record justified rejection | Full | `withdrawn` + reason in metadata |
| Allow independent track | Full | `independent_track` immediately |

## Regression (Phase 06)

| Step | Expected |
|------|----------|
| Adviser affirm before deadline | Still works; no escalation |
| Return for correction | Unchanged |

## Reset simulator

Click **Use real today** in the school portal header to clear `elunsad-sim-date` from localStorage.
