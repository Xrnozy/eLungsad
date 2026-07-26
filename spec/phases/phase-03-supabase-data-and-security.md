# Phase 03 — Supabase Data and Security

## Status

**Complete** — migrations, RLS, storage, seed data, and read-only frontend wiring delivered. Awaiting linked Supabase project and manual RLS verification.

## Gate

Permission tests pass for every role (see [docs/test-cases-phase-03.md](../../docs/test-cases-phase-03.md)).

## Scope

- PostgreSQL schema with enums, foreign keys, indexes, and `updated_at` triggers
- Row Level Security on all public tables and storage buckets
- Seed data aligned with Phase 02 UI demo (University of Makati, Maria Santos, queue items)
- Read-only `data-service.js` queries with graceful fallback when unconfigured
- Supabase client via ESM CDN (`esm.sh`) — no npm build step required
- Documentation: database ER overview, permission matrix, RLS test cases

## Out of scope (Phase 04+)

- Login UI, session guards, and portal role routing
- `auth.js` implementation and `permissions.js` module logic
- Write paths (submission create/update, file upload, workflow transitions)
- Edge Functions and production deployment

## Deliverables

### Supabase

| File | Purpose |
|------|---------|
| [supabase/migrations/001_initial_schema.sql](../../supabase/migrations/001_initial_schema.sql) | Core tables and enums |
| [supabase/migrations/002_rls_policies.sql](../../supabase/migrations/002_rls_policies.sql) | RLS helpers and policies |
| [supabase/migrations/003_storage_buckets.sql](../../supabase/migrations/003_storage_buckets.sql) | Storage buckets and object RLS |
| [supabase/seed.sql](../../supabase/seed.sql) | Demo orgs, users, submissions, queues |
| [supabase/config.toml](../../supabase/config.toml) | Minimal local CLI config |
| [supabase/README.md](../../supabase/README.md) | Link project, run migrations |

### Frontend (read-only wiring)

| File | Purpose |
|------|---------|
| [shared/js/supabase-client.js](../../shared/js/supabase-client.js) | CDN Supabase client; loads credentials from runtime-env.js |
| [.env.example](../../.env.example) | Supabase URL + anon key template (copy to `.env`) |
| [shared/js/data-service.js](../../shared/js/data-service.js) | `listResearch`, `getResearch`, `listQueue`, etc. |
| [shared/js/auth.js](../../shared/js/auth.js) | Stub — Phase 04 |

### Documentation

| File | Purpose |
|------|---------|
| [docs/database.md](../../docs/database.md) | Schema overview |
| [docs/permissions.md](../../docs/permissions.md) | Role × resource matrix |
| [docs/test-cases-phase-03.md](../../docs/test-cases-phase-03.md) | RLS test cases per role |

## Completion checklist

- [x] Ordered SQL migrations (no manual-only schema)
- [x] RLS enabled on all tables
- [x] Storage buckets with path-based policies
- [x] Seed data with fixed UUIDs for Phase 04 auth
- [x] University of Makati (not PUP) in seed
- [x] Credentials in `.env` only; served at runtime by dev server (not written to disk)
- [x] No service-role key in frontend
- [x] `auth.js` remains stub
- [ ] Manual RLS tests executed on linked project (approver sign-off)

## Self-check (agent)

- [x] Migrations are valid ordered SQL
- [x] Seed FK references match migration UUIDs
- [x] Demo submissions match Phase 02 portal HTML
- [x] Supabase CLI not required for delivery (documented manual path)
- [ ] Live `supabase db push` (requires user project)

## Known limitations

- Seed inserts into `auth.users` — works on `supabase db reset`; remote may need Dashboard user creation with matching UUIDs in Phase 04
- `permissions.js` `canAccess()` still stubbed until Phase 04
- Portals still render static HTML; data-service not yet bound to UI
- No automated CI SQL test runner in repo
- Agreements and pilot file paths are policy-ready; no uploaded objects in seed

## Sign-off

| Approver | Date | Notes |
|----------|------|-------|
| | | Phase 03 approved — proceed to Phase 04 |

---

**Next phase:** Phase 04 — Authentication and Role Routing
