# eLunsad — Deployment guide

How to run the demo locally and deploy to a hosted environment. This is a **simulation** — use demo credentials only; rotate or remove seed users before any public production use.

---

## 1. Supabase backend

### Create project

1. [supabase.com](https://supabase.com) → New project.
2. Note **Project URL** and **anon public** key (Settings → API).

### Apply schema & seed

From repository root:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
supabase db query --linked -f supabase/seed.sql
supabase db query --linked -f supabase/fix-auth-users.sql
```

All 18 migrations apply in filename order. See [database.md](database.md) for the full list.

**Without CLI:** Run each file in `supabase/migrations/` in order in the SQL Editor, then `seed.sql`, then `fix-auth-users.sql`.

### Local Supabase (optional)

```bash
supabase start
supabase db reset
```

Copy printed URL and anon key to `.env`.

### Verify

- Sign in at `http://localhost:3000/login.html` as `maria.santos@student.umak.edu.ph` / `Demo@eLunsad2026`
- Run RLS spot checks in [test-cases-phase-03.md](test-cases-phase-03.md)

---

## 2. Local frontend (recommended for demo)

```bash
cp .env.example .env
# Edit SUPABASE_URL and SUPABASE_ANON_KEY (anon only)

npm run dev
```

Open `http://localhost:3000` (or the port shown).

The dev server:

- Serves static files from the repo root
- Injects Supabase config at `/shared/js/runtime-env.js` from `.env` (never written to disk)
- Enables auth redirects on all portals

**Do not use `npx serve .` for authenticated demo** — credentials are not loaded and auth is skipped.

### Pre-flight

```bash
npm run smoke
```

---

## 3. Static hosting (UI-only or pre-built config)

For hackathon judging or GitHub Pages where you cannot run the Node dev server:

### Option A — Static preview (no live Supabase)

```bash
npx serve .
# or: gh-pages, Netlify drop, VS Code Live Server
```

Portals run in **demo mode** (no login). Mobile uses `localStorage`. Good for layout walkthrough only.

### Option B — Static host + Supabase (manual config)

1. Deploy the repo root as a static site.
2. Generate runtime config once (gitignored output):

   ```bash
   npm run config
   ```

   This writes `shared/js/runtime-env.js` from `.env`. **Do not commit** this file if it contains real keys — add to `.gitignore` or use host env at build time.

3. Ensure ES modules load over HTTPS (required for some browsers).
4. In Supabase Dashboard → Authentication → URL configuration, add your site URL to **Redirect URLs**.

### Option C — Keep using dev server on a VM

For presentation laptops, `npm run dev` behind a tunnel (ngrok, Cloudflare Tunnel) is the simplest path with working runtime env injection.

---

## 4. Environment variables

| Variable | Required | Notes |
|----------|----------|-------|
| `SUPABASE_URL` | Yes (live demo) | `https://xxxx.supabase.co` |
| `SUPABASE_ANON_KEY` | Yes (live demo) | **anon / public** key only |
| `PORT` | No | Dev server port (default 3000) |

**Never** deploy or commit:

- `service_role` / `sb_secret_…` keys
- `.env` with real credentials

---

## 5. Post-deploy checklist

- [ ] `npm run smoke` passes in CI or locally before deploy
- [ ] Login works for at least student, school, DOST, government accounts
- [ ] Storage buckets exist (migration `003`) if testing file upload
- [ ] Simulation disclaimer visible on launcher
- [ ] Demo password documented: [supabase/credentials.md](../supabase/credentials.md)

---

## 6. Troubleshooting

| Symptom | Action |
|---------|--------|
| Database error on login | Run `supabase/fix-auth-users.sql` |
| Forbidden secret key in browser | Replace with anon key in `.env` |
| Empty queues / dashes on dashboard | Re-run `seed.sql` |
| Student submit RLS error | Run `supabase/quick-fix-submission.sql` |
| CORS / auth redirect errors | Add site URL in Supabase Auth settings |

---

## 7. What is out of scope (MVP)

- Production CI/CD pipeline
- Playwright/Cypress browser E2E (use `npm run smoke` + manual walkthrough)
- Server-side deadline cron
- Custom domain SSL automation

For the full demo script see [demo-walkthrough.md](demo-walkthrough.md).
