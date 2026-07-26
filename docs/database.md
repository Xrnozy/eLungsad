# eLunsad Database Schema

Phase 03 foundation schema for the research-to-impact simulation. All changes live in ordered migrations under `supabase/migrations/`.

## ER overview

```mermaid
erDiagram
  profiles ||--o{ organization_memberships : has
  organizations ||--o{ organization_memberships : has
  profiles ||--o{ research_submissions : submits
  organizations ||--o{ research_submissions : hosts
  profiles ||--o{ research_submissions : advises
  research_submissions ||--o{ research_versions : has
  research_submissions ||--o{ co_authors : has
  research_submissions ||--o{ review_queues : queued
  organizations ||--o{ review_queues : owns
  organizations ||--o{ government_needs : posts
  profiles ||--o{ citizen_reports : files
  government_needs ||--o| citizen_reports : converted_from
  profiles ||--o{ notifications : receives
  profiles ||--o{ activity_log : acts
```

## Migration order

| # | File | Contents |
|---|------|----------|
| 1 | `001_initial_schema.sql` | Extensions, enums, tables, indexes, `set_updated_at` triggers |
| 2 | `002_rls_policies.sql` | `get_user_role()`, `can_view_submission()`, table RLS |
| 3 | `003_storage_buckets.sql` | Five buckets + `storage.objects` policies |
| 4 | `004_phase05_student_writes.sql` | Student submit queue insert, notifications, co-author delete |
| 5 | `005_fix_student_submission_rls.sql` | Profile backfill, student submit RLS fix |
| 6 | `006_create_research_draft_rpc.sql` | `create_research_draft` RPC |
| 7 | `007_co_author_invite_notify.sql` | Co-author email link + notifications |
| 8 | `008_co_authors_metadata.sql` | `metadata` JSONB on `co_authors` (eGov verify simulation) |
| 9 | `009_co_author_read_submitter_profile.sql` | Co-authors can read submitter name for invite preview |
| 10 | `010_phase06_school_verification.sql` | School verification writes, notifications |
| 11 | `011_school_review_deadlines.sql` | School org reviewer notification insert |
| 12 | `012_phase07_dost_evaluation.sql` | DOST evaluation tables, notifications |
| 13 | `013_dost_queue_submission_view.sql` | `can_view_submission` DOST pipeline fix |
| 14 | `014_fix_school_endorse_rls.sql` | School endorsement RLS fix |
| 15 | `015_phase08_citizen_government.sql` | Citizen/government notifications |
| 16 | `016_phase09_pilot_adoption.sql` | Pilot projects, discussion, RLS |
| 17 | `017_phase10_commercialization.sql` | Commercialization cases, messages, RLS |
| 18 | `018_phase11_cross_portal_operations.sql` | Government activity-log RLS, search indexes |

## Enums

| Enum | Values |
|------|--------|
| `user_role` | `student`, `co_author`, `adviser`, `research_office`, `dost_evaluator`, `dost_admin`, `government`, `private_company`, `citizen` |
| `org_type` | `school`, `dost`, `government`, `private_company` |
| `submission_status` | `draft` → … → `adopted`, `withdrawn` (full pipeline) |
| `visibility_level` | `public_summary`, `protected_access`, `confidential_review`, `full_public` |
| `co_author_status` | `pending`, `confirmed`, `disputed`, `declined` |
| `queue_type` | `school_verification`, `school_compliance`, `school_escalation`, `dost_screening`, `dost_evaluation`, `dost_matching`, `government_matching`, `commercialization` |
| `queue_status` | `pending`, `in_progress`, `completed`, `cancelled` |
| `notification_type` | `general`, `action_required`, `deadline`, `co_author`, `review_comment`, `match`, `pilot` |
| `citizen_report_status` | `submitted`, `under_review`, `validated`, `converted_to_need`, `rejected`, `closed` |
| `government_need_status` | `draft`, `open`, `matched`, `in_pilot`, `fulfilled`, `closed` |

## Tables

### `profiles`

Links to `auth.users`. Primary platform role stored in `role`. Extended profile fields in `metadata` JSONB.

### `organizations`

Institutions: school (UMAK), DOST, LGU, private company. Unique `slug` for lookups.

### `organization_memberships`

Many-to-many user ↔ org with `membership_role`. `is_primary` marks default affiliation.

### `research_submissions`

Core research record: title, status, visibility, student, school org, optional adviser, track (`institutional` | `independent`).

### `research_versions`

Immutable version rows per submission. `document_hash` for secure record (Phase 05). File paths reference storage buckets.

### `co_authors`

Invitation and confirmation state per co-author (linked `user_id` or email-only invite).

### `review_queues`

Role-specific work queues joining submissions to orgs and optional assignees.

### `government_needs` / `citizen_reports`

Foundation stubs for Phase 08. Citizen report may link to converted need.

### `notifications` / `activity_log`

Cross-portal alerts and audit trail. Phase 11 adds shared portal operations UI (search, notifications center, activity export) and expands activity-log read policies for government entities.

## Storage buckets

| Bucket | Purpose | Path convention |
|--------|---------|-----------------|
| `research-papers` | PDF manuscripts | `{submission_id}/{version}/file.pdf` |
| `evidence` | Supporting documents | `{submission_id}/{version}/...` |
| `prototypes` | Demo assets / links backup | `{submission_id}/...` |
| `pilot-files` | Government pilot evidence | `{submission_id}/pilot/...` |
| `agreements` | NDA / licensing PDFs | `{submission_id}/agreements/...` |

## RLS helpers

| Function | Purpose |
|----------|---------|
| `get_user_role()` | Current user's `profiles.role` |
| `is_org_member(org_id)` | Membership check |
| `is_co_author_of(submission_id)` | Co-author check |
| `can_view_submission(submission_id)` | Central visibility rule |
| `can_access_storage_object(bucket, name)` | Storage path + visibility |

All helpers are `SECURITY DEFINER` to avoid policy recursion.

## Seed UUID reference

See comments at top of [supabase/seed.sql](../supabase/seed.sql) for fixed profile, org, and submission IDs used in Phase 04 demo accounts.

## Deferred tables (later phases)

- Evaluation scorecards, similarity groups, pilot milestones
- Protected-access / NDA requests, expressions of interest
- Comments, deadlines, revenue-sharing records
- Full status-transition triggers and workflow state machines
