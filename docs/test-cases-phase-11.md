# Phase 11 — Cross-Portal Operations test cases

Prerequisites: Supabase linked, `supabase db push` (through migration `018`), seed data loaded, `npm run dev`, password `Demo@eLunsad2026`.

## Self-check (no DB)

```bash
node shared/js/operations-self-check.mjs
node private-company-portal/js/commercialization-self-check.mjs
```

Expected: `operations self-check: OK`

## School portal — operations panel

| # | Step | Expected |
|---|------|----------|
| 1 | Sign in as `ana.reyes@umak.edu.ph` | School portal loads |
| 2 | Dashboard scrolls to **Operations overview** | Unread / deadlines / activity stats visible |
| 3 | Header search: type `Micro` | Results include Micro-Hydro submission |
| 4 | Click a search result | Jumps toward verification module; toast shows title |
| 5 | Notifications bell | Unread badge if seed notifications exist; list opens |
| 6 | **Mark all read** | Badge clears |
| 7 | Activity log filter **Submissions** | Only submission-related rows |
| 8 | **Export activity CSV** | File downloads with headers |

## School — deadline sync

| # | Step | Expected |
|---|------|----------|
| 1 | Sign in as `research.office@umak.edu.ph` | Research office portal |
| 2 | Advance sim date (toolbar) past a deadline scenario | Deadline reminders processed |
| 3 | Operations panel refreshes | Deadline count and list update |

## DOST portal

| # | Step | Expected |
|---|------|----------|
| 1 | Sign in as `evaluator@dost.gov.ph` | DOST portal loads |
| 2 | Search `water` or `UV` | Eligible/shortlisted research hits |
| 3 | Activity log shows evaluation / referral actions | Rows from Phase 07–10 |
| 4 | Upcoming deadlines lists queue `due_at` items | At least seed scenario D if present |

## Government portal

| # | Step | Expected |
|---|------|----------|
| 1 | Sign in as government demo account from seed | Government portal loads |
| 2 | Search a need title from seed | Government need result |
| 3 | Activity filter **Government** | Need / citizen report actions visible |
| 4 | Notifications bell | Match/pilot notices if present |

## Company portal

| # | Step | Expected |
|---|------|----------|
| 1 | Sign in as `partner@agritech-demo.ph` | Company portal loads |
| 2 | Search discoverable research title | Result navigates toward discovery |
| 3 | Activity filter **Commercial** | Commercialization case events after Phase 10 flow |

## RLS checks

| # | Step | Expected |
|---|------|----------|
| 1 | Government user activity log | Can read own org need/report logs after migration 018 |
| 2 | Company user search | Only RLS-visible research and own cases |
| 3 | Unauthenticated portal | No live operations data (demo/static only) |

## Phase 10 regression

| # | Step | Expected |
|---|------|----------|
| 1 | Company EOI + DOST facilitation | Still works |
| 2 | Student mobile notifications tab | Still works (unchanged) |

## Known limitations (MVP)

- Search is title `ilike` only (no full-text abstract search)
- Deadline engine remains school-portal sim-clock driven
- Citizen portal has no desktop operations header (mobile-only scope)
- CSV export is client-side from visible activity rows only
