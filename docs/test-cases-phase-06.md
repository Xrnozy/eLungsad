# Phase 06 — School verification test cases

Prerequisites: Supabase linked, `supabase db push` (includes migration `010`), seed data loaded, `npm run dev`, password `Demo@eLunsad2026`.

## School verifier — affirm

| # | Step | Expected |
|---|------|----------|
| 1 | Sign in as `ana.reyes@umak.edu.ph` in **School** tab | School portal loads |
| 2 | Open **Verification queue** | Smart Irrigation submission listed (`school_review`) |
| 3 | Select submission, click **Affirm submission** | Toast success; item leaves queue |
| 4 | In Supabase: `research_submissions` for that id | `status = compliance_review`, metadata `adviser_status = affirmed` |
| 5 | `review_queues` school_verification row | `status = completed` |
| 6 | `review_queues` school_compliance row | New `pending` row (if none existed) |

## School verifier — return

| # | Step | Expected |
|---|------|----------|
| 1 | Student submits research (no pending co-authors) → `school_review` | Row in verification queue |
| 2 | Sign in as `research.office@umak.edu.ph`, open queue | Submission visible |
| 3 | **Return for correction** with note ≥10 chars | Toast success; queue item completed |
| 4 | DB: submission status | `returned_for_correction` |
| 5 | `notifications` for student | `review_comment` with comment in metadata |

## Student visibility

| # | Step | Expected |
|---|------|----------|
| 1 | After return, sign in as student (`maria.santos@student.umak.edu.ph`) | Mobile home / My Research shows **Returned** badge |
| 2 | Drafts section | Submission listed with “School returned this — revise and resubmit” |
| 3 | Notifications tab | School return notification visible |
| 4 | Open wizard, fix, resubmit | Status → `school_review`, new verification queue row |

## Regression (Phase 05)

| # | Step | Expected |
|---|------|----------|
| 1 | New student draft + submit flow | Still works |
| 2 | Co-author invite + confirm | Unchanged |

## Self-check (no DB)

```bash
node school-portal/js/verification-self-check.mjs
```

Expected: `school verification self-check: OK`
