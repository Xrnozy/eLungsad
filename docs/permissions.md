# eLunsad Permission Matrix

Row Level Security enforces this matrix in PostgreSQL and Storage. UI hiding is not security.

Legend: **R** read, **W** write (insert/update), **—** no access, **O** own records only.

## Roles

| Role | Portal | Primary duty |
|------|--------|--------------|
| `student` | Mobile | Own submissions, co-author invites |
| `co_author` | Mobile (limited) | Confirm authorship, view attached records |
| `adviser` | School | Acknowledge / review assigned students |
| `research_office` | School | Compliance, endorsement, escalation |
| `dost_evaluator` | DOST | Screening, evaluation, matching |
| `dost_admin` | DOST | Same as evaluator + admin operations |
| `government` | Government | Needs, matched research, pilots |
| `private_company` | Private | Discovery, protected access (non-confidential files) |
| `citizen` | Citizen report | Submit and track own reports |

## Table access

| Resource | student | co_author | adviser | research_office | dost_* | government | private_company | citizen |
|----------|---------|-----------|---------|-----------------|--------|------------|-----------------|---------|
| `profiles` | O | O | O + org peers | O + org peers | R (eval) | — | — | O |
| `organizations` | member org | member org | member org | member org | R | R | R | R |
| `organization_memberships` | O | O | org | org admin | R | — | — | — |
| `research_submissions` | O + create draft | attached | org + assigned advisee | org pipeline | DOST pipeline | matched/public | eligible/public | — |
| `research_versions` | O | attached | org view | org view | DOST pipeline | matched | eligible/public | — |
| `co_authors` | O + invite | O + respond | org view | org view | DOST pipeline | — | — | — |
| `review_queues` | O (own submission) | — | school queues | school queues | DOST queues | gov matching | — | — |
| `government_needs` | open needs | open needs | — | — | R | O + W | — | — |
| `citizen_reports` | — | — | — | — | — | R + W validate | — | O + create |
| `notifications` | O | O | O | O | O | O | O | O |
| `activity_log` | submission view | submission view | submission view | submission view | R | — | — | — |

## Submission visibility rules (`can_view_submission`)

1. **Student owner** — full access to own submissions.
2. **Co-author** — access when linked on `co_authors`.
3. **Adviser** — access when `adviser_id` matches.
4. **School roles** — org member + submission not `draft`/`withdrawn`.
5. **DOST** — status in DOST pipeline (`endorsed` through `adopted`, including `independent_track`).
6. **Government** — `shortlisted`/`matched`/`pilot`/`eligible`/`adopted` with visibility ≠ pure confidential-only discovery block.
7. **Private company** — `eligible`+ with `public_summary`, `protected_access`, or `full_public`.
8. **Authenticated public** — `full_public` visibility only.

## Storage access

| Bucket | student | school | DOST | government | private_company |
|--------|---------|--------|------|------------|-----------------|
| `research-papers` | O upload | view via submission | view | pilot stage | blocked if `confidential_review` |
| `evidence` | O upload | view | view | pilot stage | blocked if confidential |
| `prototypes` | O upload | view | view | view | visibility rules |
| `pilot-files` | O (pilot) | — | W | W | — |
| `agreements` | O | office | W | — | W (facilitated) |

Path first segment must be submission UUID. Policies call `can_access_storage_object()`.

## Queue types by portal

| Portal | `queue_type` values |
|--------|---------------------|
| School | `school_verification`, `school_compliance`, `school_escalation` |
| DOST | `dost_screening`, `dost_evaluation`, `dost_matching`, `commercialization` |
| Government | `government_matching` |

## Helper functions (SQL)

- `get_user_role()` — reads `profiles.role` for `auth.uid()`
- `is_org_member(uuid)` — `organization_memberships` check
- `is_co_author_of(uuid)` — `co_authors` check
- `is_dost_role()` / `is_school_role()` — role group checks
- `submission_in_dost_pipeline(status)` — status enum filter

## Phase 04 additions

- `permissions.js` `canAccess(moduleId, role)` mirrors this matrix for UI sidebar routing
- `getPortalForRole(role)` and `canAccessPortal(portalPath, role)` enforce portal entry guards
- Auth session required for guarded portals when Supabase is configured
- Service-role key remains server/CLI only — never in frontend
