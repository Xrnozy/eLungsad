# Phase 05 — Test Cases (Student Mobile Submission)

Run with `npm run dev`, `.env` configured, and migration `004` applied (`supabase db push`).

Demo account: `maria.santos@student.umak.edu.ph` / `Demo@eLunsad2026`

## Demo mode (no sign-in)

| # | Steps | Expected |
|---|--------|----------|
| 1 | Open `/mobile/` without Supabase | Home loads; service tiles open wizard |
| 2 | Submit research → fill title → continue through steps | Draft saved in `localStorage` (`elunsad-demo-submissions`) |
| 3 | Upload PDF on Files step | Toast confirms upload; hash shown on secure record |
| 4 | Add co-author email + name | Appears in authors list |
| 5 | Submit on final step | Status moves to `co_author_pending` or `school_review` in demo store |

## Live Supabase

| # | Steps | Expected |
|---|--------|----------|
| 1 | Sign in as Maria on `/mobile/` | Existing seed submission appears in Submitted (Smart Irrigation) |
| 2 | Create new draft via wizard | Row in `research_submissions` with `status=draft` |
| 3 | Upload PDF | Row in `research_versions` + file in `research-papers` bucket |
| 4 | Invite Juan as co-author | Row in `co_authors`; notification for Juan if user exists |
| 5 | Submit with pending co-author | `status=co_author_pending` |
| 6 | Submit with no pending co-authors | `status=school_review`, row in `review_queues` (`school_verification`) |
| 7 | Secure record sheet | Shows submission ID, version, `sha256:` hash |
| 8 | RLS — sign in as DOST evaluator, query Maria's draft by ID | Denied unless policy allows (draft owner only) |

## Failure paths

| # | Steps | Expected |
|---|--------|----------|
| 1 | Submit without title | Toast error |
| 2 | Submit without PDF | Toast error |
| 3 | Upload non-PDF | Toast error |
| 4 | Duplicate co-author email | Toast error |

## Responsive

| # | Viewport | Expected |
|---|----------|----------|
| 1 | 390px | Wizard fills mobile frame; stepper scrolls horizontally |
| 2 | 360px | Footer buttons remain tappable |
