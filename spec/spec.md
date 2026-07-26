# eLunsad — Concise Project Specification

## 1. Project Summary

eLunsad is a **web-based simulation** of a government research-to-impact platform. It helps verified student researchers preserve a record of their work, complete institutional or independent verification, enter DOST evaluation, match with real public-sector needs, run government pilots, and reach protected private-sector commercialization discussions.

The simulation consists of a mobile-sized student experience and separate browser-based portals for the participating organizations. All applications use one Supabase project and a shared design system.

## 2. Main Purpose

The project is intended to prevent useful student research from ending only in a school repository. It creates a visible, traceable path from submission to verification, technical evaluation, government testing, adoption, and legitimate commercialization while protecting authorship attribution and research visibility choices.

## 3. Target Users and Roles

| User or role | Main responsibility |
|---|---|
| Student researcher | Create submissions, upload files, invite co-authors, choose visibility, respond to reviews, and join pilots. |
| Co-author | Confirm or dispute authorship and view the records they are attached to. |
| Adviser / school verifier | Acknowledge the research, request corrections, or declare a conflict. |
| Research office / authorized school officer | Verify enrollment and research status, perform compliance checks, endorse, allow an independent track, or handle escalations. |
| DOST evaluator / administrator | Screen completeness, assign reviews, score feasibility, review similarity and disclosure, shortlist, match, and recommend pilots. |
| Government adopter / LGU / agency | Post operational needs, review matches, discuss solutions, prepare pilots, submit results, and recommend adoption. |
| Private-company representative | Discover eligible research, request protected access, express interest, and enter facilitated licensing, sponsorship, acquisition, or investment discussions. |
| Citizen / community reporter | Submit non-emergency societal problems that an authorized government user may validate and convert into a government need. |

## 4. Required Applications and Portals

- `mobile/` — student mobile-app simulation inside a browser frame.
- `school-portal/` — adviser, research office, compliance, endorsement, independent-track, and escalation workflows.
- `dost-portal/` — screening, evaluation, similarity review, disclosure review, matching, shortlisting, and referrals.
- `government-portal/` — government needs, discussions, pilot proposals, clearances, testing, and adoption.
- `private-company-portal/` — research discovery, protected-access requests, expressions of interest, rights verification, and facilitated negotiation.
- `citizen-report-portal/` — simple citizen problem intake and status tracking; it is not an emergency-dispatch system.

Each folder is a separate static entry point, but all portals reuse shared CSS, JavaScript modules, Supabase tables, storage buckets, and permission rules.

## 5. Core Features

1. **Submission and authorship** — research details, PDF and supporting files, prototype/demo links, co-author confirmation, visibility choices, version history, and withdrawal without deleting the preserved version.
2. **Secure research record** — client-side SHA-256 document hash, platform timestamp, confirmed authors, and immutable version reference.
3. **School verification** — adviser response, corrections, alternative verifier, conflict declaration, compliance checklist, institutional endorsement, independent student track, and escalation for delay or refusal.
4. **DOST pipeline** — completeness screening, evaluator assignment, scorecard, similarity grouping, IP/disclosure review, revision, eligibility, shortlisting, matching, and commercialization referral.
5. **Public-sector need and pilot flow** — government need intake, research matching, controlled discussion, pilot proposal, legal/privacy/cybersecurity checklist, milestones, feedback, improvement, adoption, and scaling recommendation.
6. **Commercialization flow** — discovery based on permitted visibility, protected-access/NDA request, expression of interest, rights-holder verification, DOST/TAPI-facilitated negotiation, agreement tracking, and revenue-sharing records.
7. **Cross-portal features** — dashboards, role-based queues, search and filters, notifications, comments, deadlines, audit history, reports, and demo data.

## 6. Technology Stack

| Layer | Required technology |
|---|---|
| Frontend | HTML5, vanilla CSS, and vanilla JavaScript using ES modules. No React, Vue, Angular, Tailwind, Bootstrap, or other frontend framework. |
| Backend | Supabase only. No custom Node, PHP, Python, or Java application server. |
| Database | Supabase PostgreSQL with migrations, foreign keys, check constraints, views, and Row Level Security. |
| Authentication | Supabase Auth with seeded demo accounts and role records. |
| Storage | Supabase Storage for research PDFs, evidence, prototype images, pilot files, and agreement documents. |
| Optional protected logic | Supabase SQL functions or Edge Functions only when a secret or privileged operation cannot safely run in the browser. Keep these minimal. |
| Hosting | Any static host for the frontend plus one Supabase project. |

## 7. Planned Project Structure

```text
elunsad/
├── index.html                       # demo portal launcher
├── spec/
├── mobile/
│   ├── index.html
│   ├── css/
│   ├── js/
│   └── assets/
├── school-portal/
│   ├── index.html
│   ├── css/
│   └── js/
├── dost-portal/
│   ├── index.html
│   ├── css/
│   └── js/
├── government-portal/
│   ├── index.html
│   ├── css/
│   └── js/
├── private-company-portal/
│   ├── index.html
│   ├── css/
│   └── js/
├── citizen-report-portal/
│   ├── index.html
│   ├── css/
│   └── js/
├── shared/
│   ├── css/
│   │   ├── tokens.css
│   │   ├── base.css
│   │   ├── components.css
│   │   └── utilities.css
│   ├── js/
│   │   ├── supabase-client.js
│   │   ├── auth.js
│   │   ├── permissions.js
│   │   ├── data-service.js
│   │   └── ui.js
│   └── assets/
├── supabase/
│   ├── migrations/
│   ├── seed.sql
│   ├── policies.sql
│   └── functions/
└── docs/
    ├── database.md
    ├── permissions.md
    ├── status-transitions.md
    └── test-cases.md
```

## 8. Visual Requirements

- Use a white-first, citizen-friendly government-service interface.
- Primary blue: `#2463e8`; deep blue: `#052b9f`; supporting yellow: `#f4c400`.
- Use Poppins for friendly headings and Inter/system fonts for dense forms and tables.
- Use soft 12–18px card corners, pale-blue selected surfaces, light borders, and restrained shadows.
- The student app should look like a 360–430px mobile experience with fixed bottom navigation.
- Desktop portals may use a sidebar, but must remain visually light rather than resembling a dense enterprise dashboard.
- Use original icons that follow the visual style. Do not copy protected government identity artwork or create unofficial digital-ID documents.

## 9. Important Limitations and Requirements

- This is a **simulation**, not an official eGovPH, DOST, National ID, eVerify, eGovChain, eMessage, eReport, or DOST-TAPI implementation.
- Government API steps must be represented through clearly labeled mock states or adapter stubs unless official credentials and approval are later provided.
- The secure record is a platform hash and timestamp. It is **not a patent, copyright registration, blockchain proof, or final legal determination of ownership**.
- Similarity results are reviewer aids and must never automatically label a submission as plagiarism.
- School endorsement is one valid path, but a documented independent track and escalation path must remain available.
- Private companies must not receive a direct “Buy Research” button. Commercialization follows expression of interest, rights verification, facilitated negotiation, and a documented agreement.
- Confidential files must never appear in public search or unauthorized accounts. Supabase Row Level Security and Storage policies are mandatory before real data is used.
- Never expose a Supabase service-role key in frontend code.
- No payment processing, procurement transaction, legally binding electronic signature, emergency dispatch, or automatic legal approval is included.
- Keep the architecture small: one shared Supabase backend, static frontend applications, shared modules, and no unnecessary microservices.
