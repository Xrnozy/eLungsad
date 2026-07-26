# Supabase setup — eLunsad

This folder contains ordered SQL migrations, seed data, and storage policies for the eLunsad simulation.

## Prerequisites

1. [Supabase account](https://supabase.com) and a new project (or local Supabase CLI).
2. [Supabase CLI](https://supabase.com/docs/guides/cli) (recommended):
   ```bash
   npm install -g supabase
   ```

## Link a remote project

From the repository root:

```bash
cd "C:\Users\MY PC\Documents\Hackathon testing\eLunsad"
supabase login
supabase link --project-ref YOUR_PROJECT_REF
```

Find `YOUR_PROJECT_REF` in the Supabase dashboard → Project Settings → General.

## Run migrations (remote)

```bash
supabase db push
supabase db query --linked -f supabase/seed.sql
```

`db push` applies everything in `migrations/` in filename order.

## Local development (optional)

```bash
supabase start
supabase db reset   # runs migrations + seed.sql
```

Local URLs and keys are printed by `supabase start`. Add them to `.env`, then run `npm run dev`.

## Frontend configuration

1. Copy `.env.example` to `.env` (gitignored).
2. Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` from the Supabase dashboard → Project Settings → API.
3. Run `npm run dev` — credentials are served at `/shared/js/runtime-env.js` from `.env` and are never written to disk.
4. Use only the **anon** key in the browser. Never commit the service-role key.

## Migration order

| # | File | Purpose |
|---|------|---------|
| `001_initial_schema.sql` | Enums, tables, indexes, `updated_at` triggers |
| `002_rls_policies.sql` | RLS helper functions and table policies |
| `003_storage_buckets.sql` | Storage buckets and object policies |
| `004_phase05_student_writes.sql` | Student submit, notifications, co-author delete |
| `005_fix_student_submission_rls.sql` | Profile backfill, student submit RLS fix |
| `006_create_research_draft_rpc.sql` | `create_research_draft` RPC |
| `007_co_author_invite_notify.sql` | Co-author email link + notifications |
| `008_co_authors_metadata.sql` | Co-author metadata JSONB |
| `009_co_author_read_submitter_profile.sql` | Co-author read submitter profile |
| `010_phase06_school_verification.sql` | School verification writes |
| `011_school_review_deadlines.sql` | School review deadline notifications |
| `012_phase07_dost_evaluation.sql` | DOST evaluation tables |
| `013_dost_queue_submission_view.sql` | DOST pipeline view fix |
| `014_fix_school_endorse_rls.sql` | School endorsement RLS fix |
| `015_phase08_citizen_government.sql` | Citizen/government notifications |
| `016_phase09_pilot_adoption.sql` | Pilot projects, discussion |
| `017_phase10_commercialization.sql` | Commercialization cases |
| `018_phase11_cross_portal_operations.sql` | Activity-log RLS, search indexes |

Full table: [docs/database.md](../docs/database.md)

## Seed data

`seed.sql` creates nine demo auth users with fixed UUIDs (for Phase 04 login), four organizations (University of Makati, DOST, LGU Makati, AgriTech Demo Corp), two research submissions matching the Phase 02 UI, review queues, a government need, and sample notifications.

Demo password (Phase 04): `Demo@eLunsad2026`

**Full account list:** [credentials.md](./credentials.md)

## Manual SQL apply (without CLI)

In the Supabase SQL Editor, run each migration file in order, then `seed.sql`.

## Verify

```bash
npm run smoke
```

See [docs/test-cases-phase-03.md](../docs/test-cases-phase-03.md) for per-role RLS checks and [docs/deployment.md](../docs/deployment.md) for full deploy steps.

## Troubleshooting login

### "Database error querying schema"

SQL-seeded `auth.users` rows can leave token columns as `NULL`; GoTrue expects empty strings.

1. Ensure migrations and seed ran: `supabase db push` then `supabase db query --linked -f supabase/seed.sql`
2. If login still fails, run `supabase/fix-auth-users.sql` in the **SQL Editor** (or `supabase db query --linked -f supabase/fix-auth-users.sql`)
3. Retry sign-in with `Demo@eLunsad2026`

### "Forbidden use of secret API key in browser"

Use the **anon (public)** key in `.env` as `SUPABASE_ANON_KEY`, not `sb_secret_…` or the service_role key.
