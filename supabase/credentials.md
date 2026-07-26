# eLunsad — Demo credentials (Supabase)

All demo accounts are created by [`seed.sql`](./seed.sql). Use these for sign-in when Supabase is configured (`npm run dev` + `.env`).

## Shared password

| Field | Value |
|-------|-------|
| **Password (all accounts)** | `Demo@eLunsad2026` |

---

## Demo login accounts

| Display name | Email | Role | Portal | Auth user UUID |
|--------------|-------|------|--------|----------------|
| Maria Santos | `maria.santos@student.umak.edu.ph` | `student` | [Mobile](../mobile/index.html) `/mobile/` | `a0000000-0000-4000-8000-000000000001` |
| Juan Dela Cruz | `juan.delacruz@umak.edu.ph` | `student` (co-author on Smart Irrigation) | [Mobile](../mobile/index.html) `/mobile/` | `a0000000-0000-4000-8000-000000000002` |
| Dr. Ana Reyes | `ana.reyes@umak.edu.ph` | `adviser` | [School](../school-portal/index.html) `/school-portal/` | `a0000000-0000-4000-8000-000000000003` |
| UMAK Research Office | `research.office@umak.edu.ph` | `research_office` | [School](../school-portal/index.html) `/school-portal/` | `a0000000-0000-4000-8000-000000000004` |
| Dr. Mendoza | `evaluator@dost.gov.ph` | `dost_evaluator` | [DOST](../dost-portal/index.html) `/dost-portal/` | `a0000000-0000-4000-8000-000000000005` |
| DOST Administrator | `admin@dost.gov.ph` | `dost_admin` | [DOST](../dost-portal/index.html) `/dost-portal/` | `a0000000-0000-4000-8000-000000000006` |
| LGU Makati Planner | `planner@lgu-makati.gov.ph` | `government` | [Government](../government-portal/index.html) `/government-portal/` | `a0000000-0000-4000-8000-000000000007` |
| AgriTech Demo Corp | `partner@agritech-demo.ph` | `private_company` | [Private company](../private-company-portal/index.html) `/private-company-portal/` | `a0000000-0000-4000-8000-000000000008` |
| Community Reporter | `citizen@example.ph` | `citizen` | [Citizen report](../citizen-report-portal/index.html) `/citizen-report-portal/` | `a0000000-0000-4000-8000-000000000009` |

**Notes**

- Juan Dela Cruz logs in as `student` and is routed to the mobile app; he is also seeded as a pending co-author on *Smart Irrigation for Smallholder Farms*.
- School portal serves both `adviser` and `research_office` roles (different sidebar modules).
- Login quick-fill chips on [`login.html`](../login.html) only pre-fill Maria, Research office, and DOST evaluator — type other emails manually.

---

## Suggested showcase combos

Use in-app **+** tabs or [showcase.html](../showcase.html) to stay signed in as multiple users at once.

| Pane | Email | Portal |
|------|-------|--------|
| Student | `maria.santos@student.umak.edu.ph` | Mobile |
| School | `research.office@umak.edu.ph` | School |
| DOST | `evaluator@dost.gov.ph` | DOST |
| Government | `planner@lgu-makati.gov.ph` | Government |
| Company | `partner@agritech-demo.ph` | Private company |
| Citizen | `citizen@example.ph` | Citizen report |

---

## Frontend / Supabase project config

Set in project root `.env` (copy from [`.env.example`](../.env.example)). **Do not commit `.env`.**

| Variable | Where to get it | Usage |
|----------|-----------------|--------|
| `SUPABASE_URL` | Supabase Dashboard → **Project Settings** → **API** → Project URL | Dev server only (`npm run dev`) |
| `SUPABASE_ANON_KEY` | Same page → **anon** / **public** key | Browser client only |

**Never** put the **service_role** or `sb_secret_…` key in `.env` as `SUPABASE_ANON_KEY` — the browser will reject it.

Run the app with:

```bash
npm run dev
```

Open `http://localhost:3000/login.html` (not `npx serve`).

---

## Seed demo users on your Supabase project

From the repository root:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
supabase db query --linked -f supabase/seed.sql
supabase db query --linked -f supabase/fix-auth-users.sql
```

If sign-in fails with *Database error querying schema*, run [`fix-auth-users.sql`](./fix-auth-users.sql) in the SQL Editor. See [README.md](./README.md#troubleshooting-login).

---

## Seeded organizations (reference)

| Organization | UUID |
|--------------|------|
| University of Makati | `b0000000-0000-4000-8000-000000000001` |
| DOST | `b0000000-0000-4000-8000-000000000002` |
| LGU Makati (sample) | `b0000000-0000-4000-8000-000000000003` |
| AgriTech Demo Corp | `b0000000-0000-4000-8000-000000000004` |

## Seeded research submissions (reference)

| Submission | UUID |
|------------|------|
| Smart Irrigation for Smallholder Farms | `c0000000-0000-4000-8000-000000000001` |
| Water Quality Sensor Network | `c0000000-0000-4000-8000-000000000002` |

---

*Simulation only — not production credentials. Rotate or delete demo users before any public deployment.*
