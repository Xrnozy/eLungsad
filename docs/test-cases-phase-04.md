# Phase 04 Test Cases — Authentication and Role Routing

Run with `npm run dev` and a linked Supabase project with seed data applied. Password for all demo accounts: `Demo@eLunsad2026`.

## Static demo mode (no Supabase config)

| ID | Case | Steps | Expected | Pass |
|----|------|-------|----------|------|
| D1 | Portals without config | Open any portal via plain `npx serve .` (no dev server) | Page loads; console warns about demo mode; no redirect to login | [ ] |
| D2 | Login page without config | Open `/login.html` | Config notice shown; submit disabled | [ ] |
| D3 | Sign in link | Open school portal header | "Sign in" link points to `../login.html` | [ ] |

## Login and role routing

| ID | Case | Steps | Expected | Pass |
|----|------|-------|----------|------|
| L1 | Student login | Sign in as `maria.santos@student.umak.edu.ph` | Redirect to `/mobile/index.html` | [ ] |
| L2 | Research office login | Sign in as `research.office@umak.edu.ph` | Redirect to `/school-portal/index.html` | [ ] |
| L3 | Adviser login | Sign in as `ana.reyes@umak.edu.ph` | Redirect to `/school-portal/index.html`; fewer sidebar modules than research office | [ ] |
| L4 | DOST evaluator login | Sign in as `evaluator@dost.gov.ph` | Redirect to `/dost-portal/index.html` | [ ] |
| L5 | Government login | Sign in as `planner@lgu-makati.gov.ph` | Redirect to `/government-portal/index.html` | [ ] |
| L6 | Private company login | Sign in as `partner@agritech-demo.ph` | Redirect to `/private-company-portal/index.html` | [ ] |
| L7 | Citizen login | Sign in as `citizen@example.ph` | Redirect to `/citizen-report-portal/index.html` | [ ] |
| L8 | Invalid credentials | Wrong password | Error message on login form; no redirect | [ ] |
| L9 | Demo quick-fill | Click "Maria (student)" chip | Email field filled | [ ] |
| L10 | Redirect after login | Visit `/school-portal/` while logged out, sign in as Maria | After login, land on student mobile portal (wrong role redirect) or requested redirect per guard | [ ] |

## Wrong portal blocked

| ID | Case | Steps | Expected | Pass |
|----|------|-------|----------|------|
| W1 | Student on school portal | Logged in as Maria, open `/school-portal/index.html` | Redirect to `/mobile/index.html` | [ ] |
| W2 | DOST on government | Logged in as evaluator, open `/government-portal/index.html` | Redirect to `/dost-portal/index.html` | [ ] |
| W3 | Citizen on mobile | Logged in as citizen, open `/mobile/index.html` | Redirect to `/citizen-report-portal/index.html` | [ ] |
| W4 | Unauthenticated portal | Logged out, open `/dost-portal/index.html` (configured) | Redirect to `/login.html?redirect=…` | [ ] |

## Sign out and session UI

| ID | Case | Steps | Expected | Pass |
|----|------|-------|----------|------|
| S1 | Desktop sign out | Sign in, click Sign out on school portal | Session cleared; login page or portal shows Sign in | [ ] |
| S2 | User chip | Sign in as research office | Header shows display name / initials chip | [ ] |
| S3 | Mobile sign out | Sign in as Maria, Profile → Sign out | Session cleared | [ ] |
| S4 | Mobile greeting | Sign in as Maria | Home greeting uses profile display name | [ ] |
| S5 | Session persistence | Sign in, reload portal | Still authenticated (Supabase persisted session) | [ ] |

## Module visibility (UI only)

| ID | Case | Steps | Expected | Pass |
|----|------|-------|----------|------|
| M1 | Adviser modules | Sign in as adviser | Verification + compliance visible; endorsement hidden | [ ] |
| M2 | Research office modules | Sign in as research office | All school workflow modules visible | [ ] |

## Notes

- RLS enforcement remains in PostgreSQL (Phase 03); these cases cover client routing and session UX.
- Service-role key must never appear in browser network tab or source.
