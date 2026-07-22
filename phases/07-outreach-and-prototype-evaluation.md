# Phase 7 — Outreach and Prototype Evaluation

## Goal

Obtain fresh consent from authors, school, and requesting government unit before evaluating a prototype for possible pilot use.

## Flow

1. DOST reviewer opens an approved match candidate.
2. eMessage notifies the lead author to review the opportunity inside the native app.
3. Author accepts, declines, or requests clarification. No private case details appear in SMS.
4. If accepted, school/OSD confirms authorization boundaries; this is not automatic ownership approval.
5. The relevant LGU/barangay confirms that the need is current and identifies an authorized contact.
6. Student submits a prototype link, technical summary, deployment dependencies, security/privacy risks, estimated operating cost, accessibility notes, and reuse/scaling plan.
7. DOST records rubric scores and written findings. Human reviewers own the decision.

## Evaluation dimensions

- Demonstrated problem fit
- Functional evidence
- Security, privacy, and legal readiness
- Deployment and maintenance cost
- Scalability and reuse across LGUs
- Accessibility and offline/low-connectivity behavior
- Student/team capacity and needed institutional support

## Status boundaries

`OUTREACH_PENDING`, `AUTHOR_INTERESTED`, `AUTHOR_DECLINED`, `STAKEHOLDER_CONFIRMED`, `PROTOTYPE_REVIEW`, `PILOT_RECOMMENDED`, `NOT_RECOMMENDED`, and `NEEDS_REVISION` do not mean funding is approved.

## Acceptance tests

- P7-01: Declining outreach exposes no penalty and stops further nonessential messages.
- P7-02: Only authorized DOST reviewers create evaluations.
- P7-03: Every score includes reviewer, rubric version, time, and written basis.
- P7-04: AI cannot submit a final evaluation or stakeholder consent.
- P7-05: No payment, award, procurement, or fund-release claim is made.

## Exit gate

A matched project completes the three-party confirmation flow and receives a traceable human prototype evaluation.

