# Phase 6 — eReport Problem Matching

## Users and client

DOST evaluators and authorized LGU/barangay users use the web portal only.

## Goal

Match endorsed student research to actual public needs already recorded in eReport without building a duplicate complaint system.

## eReport integration

- Obtain an integration token through `POST /api/integration/token` where required.
- Read report types and geographic datasets from documented dataset endpoints.
- Read cases through `GET /api/integration/reports` and `GET /api/integration/reports/:case_number` using the required view token.
- Do not submit new complaints from e-Innovation unless separately requested; citizens continue using eReport's own flow.
- Keep eReport complainant identity hidden from student researchers and school reviewers.

## Matching flow

1. Authorized reviewer selects an eReport case or sanitized cluster.
2. The serverless API strips complainant/contact and unnecessary evidence before matching.
3. Deterministic filters narrow by geography, sector, project status, and endorsement.
4. eGovAI may summarize sanitized case text and explain candidate relevance.
5. Human reviewer approves or rejects a match candidate.
6. Store only the eReport case number/reference and match decision in the e-Innovation record; eReport remains the complaint source of truth.

The documented eGovAI service does not guarantee embeddings or ranking. If structured ranking is unavailable, use explicit tag overlap and use AI only to produce a reviewable explanation.

## Acceptance tests

- P6-01: Invalid view token cannot list or view reports.
- P6-02: Student-facing data contains no complainant name, phone, email, exact home address, or sensitive evidence.
- P6-03: AI failure leaves deterministic filters and manual matching usable.
- P6-04: AI output cannot automatically create an official match.
- P6-05: A barangay/LGU user cannot view cases outside the authorized jurisdiction unless the eReport authorization model explicitly permits it.
- P6-06: eReport status is never overwritten by an e-Innovation workflow status.

## Exit gate

An authorized reviewer can create a human-approved match from a real test report to an endorsed test project with privacy redaction verified.

