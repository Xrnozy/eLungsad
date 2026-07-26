# Phase 07 — DOST evaluation test cases

Prerequisites: Supabase linked, `supabase db push` (through migration `012`), seed data loaded, `npm run dev`, password `Demo@eLunsad2026`.

## School → DOST endorsement

| # | Step | Expected |
|---|------|----------|
| 1 | Sign in as `research.office@umak.edu.ph` in **School** tab | Research office modules visible |
| 2 | Open **Endorse to DOST** | Micro-Hydro Generator (`compliance_review`) listed |
| 3 | Select submission, click **Endorse to DOST** | Toast success |
| 4 | DB: submission `c0000000-…00000b` | `status = dost_screening`, `endorsed_at` set |
| 5 | `review_queues` | `school_compliance` completed; new `dost_screening` pending |
| 6 | Student `demo.student3@umak.edu.ph` mobile | Notification “Endorsed to DOST”; status **DOST screening** |

## DOST — completeness screening

| # | Step | Expected |
|---|------|----------|
| 1 | Sign in as `evaluator@dost.gov.ph` in **DOST** tab | Dashboard stats load (not dashes) |
| 2 | Open **Completeness screening** | Portable UV Water Purifier + newly endorsed items listed |
| 3 | **Pass screening** | Status → `dost_review`; `dost_evaluation` queue created |
| 4 | **Return for revision** (alternate test, ≥10 char note) | Status → `revision_requested`; student notified |

## DOST — technical evaluation

| # | Step | Expected |
|---|------|----------|
| 1 | Open **Technical review** | Low-Cost Water Quality Sensor Network in queue (seed) |
| 2 | Enter scores 1–5 for all criteria, **Mark eligible** | Status → `eligible`; scorecard in metadata |
| 3 | Admin (`admin@dost.gov.ph`): **Assign to Dr. Mendoza** on unassigned item | `assigned_to` updated |

## Shortlist and match

| # | Step | Expected |
|---|------|----------|
| 1 | Open **Shortlist research**, click **Shortlist** on eligible item | Status → `shortlisted` |
| 2 | Open **Problem matching**, select research + government need | Relevance score shown |
| 3 | **Create documented match** | Submission `matched`; need status `matched`; `dost_match` in metadata |
| 4 | Student mobile | **Matched** badge; match notification |

## Self-check (no DB)

```bash
node dost-portal/js/dost-evaluation-self-check.mjs
```

Expected: `dost evaluation self-check: OK`

## Seed references

| Submission ID | Status (seed) | Queue |
|---------------|---------------|-------|
| `…000002` | `dost_review` | `dost_evaluation` (in progress) |
| `…00000b` | `compliance_review` | `school_compliance` — endorse flow |
| `…00000d` | `dost_screening` | `dost_screening` — screening demo |
