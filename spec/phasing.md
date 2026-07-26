# eLunsad — Phase-Driven Development Plan

## Development Approach

Development must progress through approval gates. A later phase should not begin until the current phase has working evidence, test results, and documented completion criteria. The first two phases intentionally avoid production coding so the workflow, permissions, and design are settled before database and feature work begins.

## Phase Order

| Phase | File | Focus | Main gate |
|---:|---|---|---|
| 00 | `phases/phase-00-scope-and-workflow-lock.md` | Scope, terminology, workflow, risks, and acceptance map | Approved scope and status flow; no unresolved core-role conflict |
| 01 | `phases/phase-01-information-architecture-and-design.md` | Screen inventory, navigation, wireframes, and shared visual rules | Every required flow is represented without coding |
| 02 | `phases/phase-02-project-foundation.md` | Static folder structure, shared design tokens, portal shells, and coding conventions | All entry points load and share the same base system |
| 03 | `phases/phase-03-supabase-data-and-security.md` | Database schema, storage, RLS, migrations, and seed data | Permission tests pass for every role |
| 04 | `phases/phase-04-authentication-and-role-routing.md` | Supabase authentication, demo accounts, memberships, guards, and role routing | Users can access only their correct portal and records |
| 05 | `phases/phase-05-student-mobile-submission.md` | Student mobile simulation, research submission, files, authors, visibility, secure record, and versions | A student can complete a valid submission end to end |
| 06 | `phases/phase-06-school-verification-and-escalation.md` | Adviser response, research-office verification, compliance, independent track, and escalation | Every adviser response path reaches a controlled outcome |
| 07 | `phases/phase-07-dost-evaluation-and-matching.md` | Completeness, evaluation, similarity, disclosure, eligibility, shortlisting, and matching | DOST can move an eligible record into a documented match |
| 08 | `phases/phase-08-citizen-and-government-needs.md` | Citizen reports, government validation, need intake, and match review | A validated problem can become a government need without duplicating emergency reporting |
| 09 | `phases/phase-09-pilot-and-government-adoption.md` | Discussion, pilot proposal, clearances, milestones, feedback, retest, and adoption | One matched research record can complete a pilot outcome |
| 10 | `phases/phase-10-private-sector-commercialization.md` | Discovery, protected access, expression of interest, rights verification, negotiation, and agreements | Commercial interest proceeds without bypassing rights checks |
| 11 | `phases/phase-11-cross-portal-operations.md` | Notifications, activity logs, search, filters, dashboards, reports, and deadline handling | Cross-portal events remain consistent and traceable |
| 12 | `phases/phase-12-testing-demo-and-deployment.md` | End-to-end testing, accessibility, security, demo data, deployment, and handoff | Demo is stable, reproducible, documented, and presentation-ready |

## Global Rules for Every Phase

1. Use only vanilla HTML, CSS, and JavaScript on the frontend.
2. Use one Supabase project for authentication, PostgreSQL, storage, and optional minimal protected logic.
3. Keep portal code separate by entry point but reuse shared tokens, components, data helpers, and permission utilities.
4. Build only the features assigned to the current phase. Do not implement later workflow shortcuts early.
5. Record schema changes as ordered SQL migrations. Never edit the production database manually without a matching migration.
6. Enforce access in Supabase RLS and Storage policies; hiding a button is not security.
7. Use mock labels for government integrations and never imply that the simulation is an official government system.
8. Preserve research versions, decisions, comments, and authorship events in the audit history.
9. Use real long names, empty states, errors, slow loading, and unauthorized-access cases during testing.
10. Keep a completion checklist and evidence for each phase before proceeding.

## Shared Definition of Done

A phase is complete only when:

- its planned screens and database changes are present;
- happy-path and failure-path tests have been performed;
- role access and confidential visibility have been verified;
- responsive behavior works at 360px, 430px, 768px, and desktop widths where applicable;
- keyboard navigation, labels, focus states, and readable contrast are checked;
- no service-role key or private credential appears in frontend files;
- the phase document has been updated with completed outputs and known limitations;
- the next phase can begin without relying on undocumented temporary behavior.

## Expected Final Deliverables

- Six working web entry points: student mobile simulation, school, DOST, government, private company, and citizen report.
- One shared Supabase schema with RLS, storage policies, seed data, and migrations.
- A complete demo path from student submission through school or independent verification, DOST evaluation, matching, pilot, adoption, and optional commercialization.
- Shared design tokens and reusable vanilla components based on the eGovPH-inspired visual system.
- Test cases, permission matrix, status-transition map, setup instructions, and presentation-ready sample accounts.
