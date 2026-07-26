# Phase 04 — Authentication and Role Routing

## Status

**Complete** — Supabase auth, login page, portal guards, role-based routing, and header auth UI delivered. Manual sign-in verification on a linked project is pending approver sign-off.

## Gate

Users can access only their correct portal and records (see [docs/test-cases-phase-04.md](../../docs/test-cases-phase-04.md)).

## Scope

- `auth.js` — `signIn`, `signOut`, `getSession`, `getProfile`, `onAuthStateChange`
- `permissions.js` — `getModulesForRole`, `canAccess`, `getPortalForRole`, `canAccessPortal`
- `auth-guard.js` — `requireAuth(expectedPortal)` on every portal entry
- `login.html` — email/password form with demo quick-fill chips
- Portal header auth UI (sign in link or user chip + sign out)
- Mobile profile auth controls

## Out of scope (Phase 05+)

- Submission writes, file upload, workflow transitions
- Binding data-service lists to live Supabase data in UI
- Co-author invite flows

## Deliverables

### Frontend

| File | Purpose |
|------|---------|
| [shared/js/auth.js](../../shared/js/auth.js) | Supabase Auth session + profile role |
| [shared/js/permissions.js](../../shared/js/permissions.js) | Role → portal path and module map |
| [shared/js/auth-guard.js](../../shared/js/auth-guard.js) | Portal entry guards |
| [shared/js/portal-shell.js](../../shared/js/portal-shell.js) | `initPortalAuth`, `initMobileAuth` |
| [login.html](../../login.html) | Sign-in page |
| [js/login.js](../../js/login.js) | Login form controller |
| Portal `js/app.js` files | `requireAuth` wired on load |

### Documentation

| File | Purpose |
|------|---------|
| [docs/test-cases-phase-04.md](../../docs/test-cases-phase-04.md) | Login, wrong-portal, sign-out tests |
| [docs/permissions.md](../../docs/permissions.md) | Role matrix (UI routing references this) |

## Demo login accounts

Password for all seed accounts: `Demo@eLunsad2026` (documented in seed only — never in frontend code).

| Email | Role | Portal after login |
|-------|------|-------------------|
| maria.santos@student.umak.edu.ph | student | `/mobile/` |
| juan.delacruz@umak.edu.ph | student / co_author | `/mobile/` |
| ana.reyes@umak.edu.ph | adviser | `/school-portal/` |
| research.office@umak.edu.ph | research_office | `/school-portal/` |
| evaluator@dost.gov.ph | dost_evaluator | `/dost-portal/` |
| admin@dost.gov.ph | dost_admin | `/dost-portal/` |
| planner@lgu-makati.gov.ph | government | `/government-portal/` |
| partner@agritech-demo.ph | private_company | `/private-company-portal/` |
| citizen@example.ph | citizen | `/citizen-report-portal/` |

Fixed UUIDs are in [supabase/seed.sql](../../supabase/seed.sql).

## Guard behavior

| Supabase configured | Session | Result |
|---------------------|---------|--------|
| No | — | **Allow** — static demo mode; console warns; Sign in link shown |
| Yes | None | **Redirect** to `/login.html?redirect=…` |
| Yes | Wrong role for portal | **Redirect** to correct portal `index.html` |
| Yes | Matching role | **Allow** — user chip, module filter, data-service can use session |

## Completion checklist

- [x] `auth.js` implemented with graceful not-configured handling
- [x] `permissions.js` role → portal and module maps
- [x] `auth-guard.js` on all six portals
- [x] `login.html` with demo hint and quick-fill chips
- [x] Header auth UI on desktop portals
- [x] Mobile profile sign-in / sign-out
- [x] Launcher footer Sign in link
- [x] Phase 04 test cases documented
- [ ] Manual login test per role on linked Supabase project (approver sign-off)

## Self-check (agent)

- [x] Import paths use `../../shared/...` from portal `js/app.js`
- [x] No password in frontend source
- [x] Mobile debug instrumentation preserved
- [x] Phase 02/03 completion sections untouched

## Known limitations

- Remote Supabase may need Dashboard user creation if seed `auth.users` insert is unavailable
- Adviser sees fewer sidebar modules than research office (by design)
- `co_author` routes to mobile with reduced module set; full co-author UX is Phase 05+
- Wrong-portal redirect uses role home portal, not an access-denied page

## Sign-off

| Approver | Date | Notes |
|----------|------|-------|
| | | Phase 04 approved — proceed to Phase 05 |

---

**Next phase:** Phase 05 — Student Mobile Submission
