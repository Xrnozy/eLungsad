# eLunsad — System Flow (Phases 05–12)

End-to-end flow of the **implemented** research-to-impact simulation. This document reflects working code, migrations, and demo accounts — not aspirational spec items.

**Related:** [detailed-user-flow.md](detailed-user-flow.md) (step-by-step UI fields, buttons & gates) · [demo-walkthrough.md](demo-walkthrough.md) · [credentials.md](../supabase/credentials.md) · [database.md](database.md)

**Password (all demo accounts):** `Demo@eLunsad2026`

---

## 1. Actors & portals

| Actor | Role(s) | Portal path | Demo account |
|-------|---------|-------------|--------------|
| **Student** | `student` | `/mobile/` | `maria.santos@student.umak.edu.ph` |
| **Co-author** | `student` (invited) | `/mobile/` | `juan.delacruz@umak.edu.ph` |
| **Adviser** | `adviser` | `/school-portal/` | `ana.reyes@umak.edu.ph` |
| **Research office** | `research_office` | `/school-portal/` | `research.office@umak.edu.ph` |
| **DOST evaluator** | `dost_evaluator` | `/dost-portal/` | `evaluator@dost.gov.ph` |
| **Government planner** | `government` | `/government-portal/` | `planner@lgu-makati.gov.ph` |
| **Citizen reporter** | `citizen` | `/citizen-report-portal/` | `citizen@example.ph` |
| **Private company** | `private_company` | `/private-company-portal/` | `partner@agritech-demo.ph` |

Six entry points share one Supabase project. Each portal keeps its own auth session on the same origin. Cross-portal search, notifications, activity logs, and deadline views are available on all **web** portals (Phase 11).

> **Simulation disclaimer:** This is not eGovPH, DOST, or any official government system.

---

## 2. Primary research lifecycle

The golden demo path (Option A in [demo-walkthrough.md](demo-walkthrough.md)) follows institutional verification → DOST → government match → pilot → adoption, with optional commercialization in parallel.

```mermaid
flowchart TD
    subgraph Mobile["Student mobile /mobile/"]
        A[Create draft] --> B[Six-step wizard]
        B --> C{Pending co-authors?}
        C -->|Yes| D[co_author_pending]
        C -->|No| E[school_review]
        D -.->|Re-submit when all confirmed*| E
    end

    subgraph School["School portal /school-portal/"]
        E --> F{Adviser affirms?}
        F -->|Affirm| G[compliance_review]
        F -->|Return ≥10 chars| H[returned_for_correction]
        H --> B
        G --> I[Research office: Endorse to DOST]
    end

    subgraph DOST["DOST portal /dost-portal/"]
        I --> J[dost_screening]
        J -->|Pass| K[dost_review]
        J -->|Return| L[revision_requested]
        K -->|Scorecard: eligible| M[eligible]
        K -->|Scorecard: revision| L
        M --> N[Shortlist optional]
        N --> O[shortlisted]
        M --> P[Match to government need]
        O --> P
        P --> Q[matched]
    end

    subgraph Gov["Government portal /government-portal/"]
        Q --> R[Express interest]
        R --> S[Create pilot proposal]
        S --> T[Approve pilot + clearances]
        T --> U[pilot status on submission]
        U --> V[Milestones + feedback]
        V --> W[Recommend adoption]
        W --> X[adopted]
    end

    subgraph Company["Private company portal optional"]
        M --> Y[Discovery / NDA / EOI]
        Y --> Z[commercialization_cases workflow]
    end

    style D fill:#fff3cd
    style L fill:#fff3cd
    style H fill:#fff3cd
```

\* **Co-author note:** Co-authors confirm or decline in mobile Notifications (`respondToCoAuthorInvite`). The demo golden path submits **without** pending co-authors so the record moves straight to `school_review`. Auto-advance from `co_author_pending` → `school_review` after all confirmations is **not** implemented; the student must re-submit once co-authors are resolved.

### Sequence — golden path actors

```mermaid
sequenceDiagram
    participant S as Maria (student)
    participant Adv as Ana Reyes (adviser)
    participant RO as Research office
    participant D as DOST evaluator
    participant G as LGU planner
    participant C as AgriTech (company)

    S->>S: Submit research (wizard)
    Adv->>Adv: Verification queue — affirm
    RO->>RO: Endorse to DOST
    D->>D: Screening pass → technical evaluation
    D->>D: Mark eligible → match to LGU need
    G->>G: Express interest → pilot proposal
    G->>G: Approve pilot → milestones → adoption
    G-->>S: Notification — adopted
    C->>C: Discovery → NDA/EOI (parallel track)
    D->>D: Facilitate rights + agreement
```

---

## 3. Submission status state machine

`research_submissions.status` enum (migration `001_initial_schema.sql`). There is **no** `commercialized` submission status — commercial interest is tracked in `commercialization_cases`.

```mermaid
stateDiagram-v2
    [*] --> draft
    draft --> co_author_pending: Submit (pending co-authors)
    draft --> school_review: Submit (no pending co-authors)
    co_author_pending --> school_review: Re-submit* (no pending co-authors)

    school_review --> compliance_review: Adviser affirms
    school_review --> returned_for_correction: Adviser returns
    school_review --> withdrawn: School rejects
    school_review --> independent_track: Allow independent (school) OR student starts independent**

    returned_for_correction --> school_review: Student re-submits

    compliance_review --> dost_screening: Research office endorses

    independent_track --> dost_review: DOST screening pass
    dost_screening --> dost_review: Screening pass
    dost_screening --> revision_requested: Screening return
    independent_track --> revision_requested: Screening return

    dost_review --> eligible: Evaluation — mark eligible
    dost_review --> revision_requested: Evaluation — request revision

    eligible --> shortlisted: DOST shortlist
    eligible --> matched: DOST match to need
    shortlisted --> matched: DOST match to need

    matched --> pilot: Government approves pilot
    pilot --> adopted: Government finalizes adoption

    draft --> withdrawn: Student withdraws
    revision_requested --> dost_screening: Re-enter pipeline after revision***

    adopted --> [*]
    withdrawn --> [*]
```

\* See co-author limitation above.  
\*\* Independent track: after escalation timeout (see §4) or school **Allow Independent Track**.  
\*\*\* Re-entry after `revision_requested` is supported at the database/RLS layer; student mobile treats `revision_requested` as read-only (not in the draft editor list) — use seed or DOST return during demo if needed.

### Status labels (UI)

| Status | Badge label |
|--------|-------------|
| `draft` | Draft |
| `co_author_pending` | Co-author pending |
| `school_review` | School review |
| `returned_for_correction` | Returned |
| `compliance_review` | Compliance review |
| `dost_screening` | DOST screening |
| `dost_review` | DOST review |
| `revision_requested` | Revision requested |
| `eligible` | Eligible |
| `shortlisted` | Shortlisted |
| `matched` | Matched |
| `pilot` | Pilot |
| `adopted` | Adopted |
| `independent_track` | Independent track |
| `withdrawn` | Withdrawn |

---

## 4. Co-author & school deadline branches

### Co-author branch

| Step | Actor | Portal | What happens |
|------|-------|--------|--------------|
| 1 | Student adds co-authors in wizard | Mobile | Rows in `co_authors` (`pending`) |
| 2 | Student submits | Mobile | `co_author_pending` if any co-author still `pending`; **no** `school_verification` queue yet |
| 3 | Co-author receives notification | Mobile | `juan.delacruz@umak.edu.ph` — Notifications → confirm (eGov sim) or decline |
| 4 | All co-authors resolved | Mobile | Student re-submits → `school_review` + `school_verification` queue |

Seed scenario: *Indigenous Plant DB* (`co_author_pending`, Juan pending).

### School verification & deadlines

| Step | Actor | Portal | Status / queue change |
|------|-------|--------|------------------------|
| Adviser affirms | `ana.reyes@umak.edu.ph` | School — Verification queue | → `compliance_review`; creates `school_compliance` queue |
| Adviser returns (≥10 chars) | Adviser | School | → `returned_for_correction`; student notified |
| Research office endorses | `research.office@umak.edu.ph` | School — Endorsement | → `dost_screening`; creates `dost_screening` queue |
| Assign alternative reviewer | Research office | School — Escalation queue | Resets `school_review` tracking; reassigns adviser |
| Allow independent track | Research office | School — Escalation | → `independent_track` immediately |
| School rejection | Research office | School — Escalation | → `withdrawn` |

**Deadline engine** (school portal header sim-date picker + `processSchoolReviewDeadlines`):

| Day | Event |
|-----|-------|
| 0 | Submit → `school_review`; 10-day deadline starts (`metadata.school_review.deadline_at`) |
| 5, 8, 10 | Reminder notifications to adviser + student |
| >10 (no adviser action) | Auto-escalation → `school_escalation` queue; research office notified |
| +7 days after escalation | `independent_eligible` in metadata; student sees **Start Independent Review** on mobile |
| Student starts independent | Mobile | → `independent_track` (enters DOST pipeline at screening) |

```mermaid
flowchart LR
    SR[school_review] -->|Day 10 overdue| ESC[school_escalation queue]
    ESC -->|+7 days| IND[independent_eligible metadata]
    IND -->|Student: Start Independent Review| IT[independent_track]
    IND -->|School: Allow Independent Track| IT
    IT --> DS[dost_screening / dost_review]
```

---

## 5. Citizen → government → pilot branch

Government needs can be created **directly** or **from a citizen report**. DOST matching connects eligible research to open needs.

```mermaid
flowchart TD
    subgraph CitizenPortal["Citizen report /citizen-report-portal/"]
        CR[Submit report] --> CR1[submitted]
        CR1 --> CR2[under_review / validated]
    end

    subgraph GovPortal["Government /government-portal/"]
        GN1[Post need directly] --> OPEN[open]
        CR2 -->|Convert to need| OPEN
        CR2 -->|Reject| REJ[rejected]
        OPEN -->|DOST matches research| MATCHED[matched]
        MATCHED --> EI[Express interest]
        EI --> PP[Create pilot proposal]
        PP --> PROP[pilot: proposed]
        PROP -->|Clearances complete| ACT[pilot: active]
        ACT --> FB[feedback_submitted]
        FB --> RFA[ready_for_adoption]
        RFA --> AD[pilot: adopted + submission adopted]
        ACT -->|Request improvement| IMP[improvement_requested]
    end

    subgraph DOSTmatch["DOST /dost-portal/"]
        EL[eligible / shortlisted] -->|matchToGovernmentNeed| MATCHED
    end

    subgraph StudentMobile["Student /mobile/"]
        OPP[Opportunities tab] --> ACC[Accept match]
    end

    MATCHED --> OPP
```

### Citizen report statuses

`submitted` → `under_review` → `validated` → `converted_to_need` (or `rejected` / `closed`)

### Government need statuses

`draft` → `open` → `matched` → `in_pilot` → `fulfilled` (on adoption) or `closed`

### Pilot prerequisites (implemented checks)

1. Government need status = `matched`
2. Government has **expressed interest** (`metadata.government_interest`)
3. Matched submission ID on need metadata
4. All clearance checklist items checked before pilot approval

### Demo accounts — Phase 08–09

| Step | Account | Portal |
|------|---------|--------|
| Citizen report | `citizen@example.ph` | Citizen report |
| Validate / convert / post need | `planner@lgu-makati.gov.ph` | Government |
| Match research to need | `evaluator@dost.gov.ph` | DOST — Problem matching |
| Express interest + pilot | `planner@lgu-makati.gov.ph` | Government — Matched research / Pilot dashboard |
| View match + accept | `maria.santos@student.umak.edu.ph` | Mobile — Opportunities |

Seed need example: *Flood-prone barangay drainage* (LGU Makati).

---

## 6. Commercialization branch

Commercialization runs **in parallel** after research reaches `eligible` or later. It does **not** change `research_submissions.status` to a commercialized state. Cases live in `commercialization_cases`.

```mermaid
stateDiagram-v2
    [*] --> nda_pending: Protected access request
    [*] --> rights_verification: Public summary EOI (no NDA)
    nda_pending --> nda_approved: DOST approves NDA
    nda_approved --> rights_verification: Company submits EOI
    rights_verification --> negotiation: Student + DOST rights verified
    negotiation --> agreement_signed: DOST records agreement
    agreement_signed --> [*]
```

### Visibility rules

| Visibility | Company path |
|------------|--------------|
| `public_summary` | Expression of interest directly → `rights_verification` |
| `protected_access` | NDA request → `nda_pending` → DOST approve → EOI → `rights_verification` |
| `confidential_review` / `full_public` | Discovery respects RLS; protected flow as applicable |

### Rights verification

Both **student** (mobile Opportunities) and **DOST** must confirm rights (`rights.student` + `rights.dost`) before status advances to `negotiation`.

### DOST TAPI referral

DOST can **Refer to TAPI** on eligible+ research — adds `commercialization` queue row and `metadata.commercialization_referral`; does not change submission status.

### Demo accounts — Phase 10

| Step | Account | Portal |
|------|---------|--------|
| Browse discovery, NDA, EOI | `partner@agritech-demo.ph` | Private company |
| Approve NDA, verify rights, record agreement | `evaluator@dost.gov.ph` | DOST — Shortlist / Commercialization panel |
| Verify rights | `maria.santos@student.umak.edu.ph` | Mobile — Opportunities |

---

## 7. Quick reference table

| # | Step | Actor | Portal | Status change |
|---|------|-------|--------|---------------|
| 1 | Create / edit draft | Student | Mobile | → `draft` |
| 2 | Submit for verification | Student | Mobile | → `co_author_pending` or `school_review` |
| 3 | Confirm co-authorship | Co-author | Mobile | `co_authors.status` → `confirmed` |
| 4 | Re-submit (co-authors done) | Student | Mobile | → `school_review` |
| 5 | Affirm submission | Adviser | School | → `compliance_review` |
| 6 | Return for correction | Adviser | School | → `returned_for_correction` |
| 7 | Endorse to DOST | Research office | School | → `dost_screening` |
| 8 | Escalation (auto day 10+) | System / research office | School | `school_escalation` queue |
| 9 | Start independent review | Student | Mobile | → `independent_track` |
| 10 | Allow independent track | Research office | School | → `independent_track` |
| 11 | Pass completeness screening | DOST | DOST | → `dost_review` |
| 12 | Return from screening | DOST | DOST | → `revision_requested` |
| 13 | Mark eligible (scorecard) | DOST | DOST | → `eligible` |
| 14 | Request technical revision | DOST | DOST | → `revision_requested` |
| 15 | Shortlist | DOST | DOST | → `shortlisted` |
| 16 | Match to government need | DOST | DOST | → `matched` (need → `matched`) |
| 17 | Submit citizen report | Citizen | Citizen report | report → `submitted` |
| 18 | Validate / convert report | Government | Government | need → `open`; report → `converted_to_need` |
| 19 | Post government need | Government | Government | need → `open` |
| 20 | Express interest in match | Government | Government | metadata only; student notified |
| 21 | Accept match | Student | Mobile | metadata; government notified |
| 22 | Create pilot proposal | Government | Government | pilot → `proposed` |
| 23 | Approve pilot (clearances) | Government | Government | pilot → `active`; submission → `pilot`; need → `in_pilot` |
| 24 | Submit pilot feedback | Government | Government | pilot → `feedback_submitted` |
| 25 | Recommend adoption | Government | Government | pilot → `ready_for_adoption` |
| 26 | Finalize adoption | Government | Government | pilot → `adopted`; submission → `adopted`; need → `fulfilled` |
| 27 | Request protected access / NDA | Company | Private company | case → `nda_pending` |
| 28 | Approve NDA | DOST | DOST | case → `nda_approved` |
| 29 | Expression of interest | Company | Private company | case → `rights_verification` |
| 30 | Verify rights (student + DOST) | Student + DOST | Mobile + DOST | case → `negotiation` |
| 31 | Record agreement | DOST | DOST | case → `agreement_signed` |
| 32 | Refer to TAPI | DOST | DOST | queue + metadata (no submission status change) |

### Review queues (`review_queues.queue_type`)

| Queue type | Created when |
|------------|--------------|
| `school_verification` | Student reaches `school_review` |
| `school_compliance` | Adviser affirms |
| `school_escalation` | 10-day adviser deadline exceeded |
| `dost_screening` | School endorses (or independent enters DOST) |
| `dost_evaluation` | Screening passed |
| `dost_matching` | Match completed (stored as completed) |
| `government_matching` | Reserved in schema |
| `commercialization` | DOST TAPI referral |

### Cross-portal operations (Phase 11)

Available on school, DOST, government, and company portals:

- Header **search** (≥2 chars, role-scoped)
- **Notifications** bell (unread badge, mark read)
- Dashboard **Operations overview** — deadlines, activity log, CSV export

---

## Known limitations (implemented MVP)

- Co-author auto-advance after all confirmations is not wired; golden path avoids pending co-authors.
- `revision_requested` submissions are not listed in the mobile draft editor (storage RLS allows uploads).
- Compliance checklist UI is static (school); similarity/IP checklists are static (DOST).
- Commercialization does not add a `commercialized` submission status — track cases separately.
- Pilot improvement loop sets `improvement_requested` but full re-test automation is manual.

For a live presentation script, see [demo-walkthrough.md](demo-walkthrough.md).
