# Phase 09 — Pilot and Government Adoption test cases

Prerequisites: Supabase linked, `supabase db push` (through migration `016`), seed data loaded, `npm run dev`, password `Demo@eLunsad2026`.

## Setup — complete Phase 07–08 path

| # | Step | Expected |
|---|------|----------|
| 1 | DOST matches eligible research to a government need | Need status `matched`; submission `matched` |
| 2 | Government **Express interest** on match | Student notification; interest badge on match card |

## Government — pilot proposal

| # | Step | Expected |
|---|------|----------|
| 1 | Sign in as `planner@lgu-makati.gov.ph` | Dashboard loads |
| 2 | **Matched research** → fill pilot location, duration, success criteria | Form validates |
| 3 | **Create pilot proposal** | Toast success; pilot appears in **Pilot dashboard** with status Proposed |
| 4 | DB: `pilot_projects` | Row links need + submission |

## Government — approve pilot and milestones

| # | Step | Expected |
|---|------|----------|
| 1 | **Pilot dashboard** → check all clearance items | Approve button enables |
| 2 | **Approve pilot** | Status Active; need `in_pilot`; submission `pilot` |
| 3 | Mark all milestones complete | Checkboxes persist |
| 4 | Submit pilot feedback (≥20 chars) | Status Feedback submitted |
| 5 | **Recommend for adoption** | Status Ready for adoption |

## Government — adoption

| # | Step | Expected |
|---|------|----------|
| 1 | Open **Recommend adoption** module | Pilot listed as ready |
| 2 | **Finalize adoption** | Pilot `adopted`; need `fulfilled`; submission `adopted` |
| 3 | Student mobile notification | “Research adopted” |

## Student — Opportunities tab

| # | Step | Expected |
|---|------|----------|
| 1 | Sign in as `maria.santos@student.umak.edu.ph` | Mobile app loads |
| 2 | Open **Opportunities** tab | Match card with relevance score and agency |
| 3 | **Accept match** (before pilot if not yet accepted) | Badge “Match accepted”; government notified |
| 4 | After pilot starts | Pilot status badge on opportunity card |

## Pilot discussion (minimal)

| # | Step | Expected |
|---|------|----------|
| 1 | Government **Open discussion** on pilot | Thread panel opens |
| 2 | Post message | Message appears with author name |
| 3 | DB: `pilot_discussion_messages` | Row with `pilot_id` |

## Improvement path (optional)

| # | Step | Expected |
|---|------|----------|
| 1 | Before submitting feedback, click **Request improvement** | Status Improvement requested |
| 2 | Complete milestones again and resubmit feedback | Can proceed to adoption |

## Self-check (no DB)

```bash
node government-portal/js/pilot-adoption-self-check.mjs
node government-portal/js/government-needs-self-check.mjs
```

Expected: `pilot adoption self-check: OK` and `government needs self-check: OK`

## Phase 08 regression

| # | Step | Expected |
|---|------|----------|
| 1 | Government dashboard stats | Numbers load (membership_role fix) |
| 2 | Citizen report validation | Still works |
| 3 | DOST matching | Still works |

## Known limitations (MVP)

- No DOST pilot referral UI (government creates proposal after express interest)
- No pilot file uploads (storage bucket exists; UI deferred)
- Discussion is a simple message thread (no threading, attachments)
- Student cannot approve pilot clearances (government-only)
- Scale/replicate workflow deferred to later phases
