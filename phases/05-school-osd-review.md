# Phase 5 — School/OSD Web Review

## Users and client

Authorized school/OSD reviewers use the web portal only.

## Goal

Allow a school to validate affiliation and endorse a fully signed, anchored work without taking ownership from its authors.

## Access

- Reviewer authenticates with eGovPH SSO through the documented web widget.
- Serverless token exchange and profile lookup are mandatory.
- An eGov identity alone does not grant reviewer power. The identity must map to an institution-scoped role through a DOST/DICT-approved role registry stored in the supported eGovChain record model.

## Review flow

1. eMessage sends a notification that a submission names the institution.
2. Reviewer opens the portal queue for that institution.
3. Reviewer sees only necessary submission content, signed agreement version, author consent status, integrity receipt, and demo link.
4. Reviewer records one outcome: endorse, return for revision, reject, or dispute affiliation.
5. A reason is required. Endorsement records academic/institutional review only; it does not transfer IP or approve public deployment.
6. Any returned revision creates a new package version and repeats affected consent/anchor steps.

## Acceptance tests

- P5-01: Reviewer cannot access another institution's records by changing a URL or request body.
- P5-02: Student or unassigned citizen cannot invoke reviewer actions.
- P5-03: Decision is append-only, attributable, timestamped, and queryable.
- P5-04: Revision cannot silently overwrite an anchored version.
- P5-05: School name and endorsement cannot be shown publicly before authorization.

## Exit gate

An authorized test reviewer can decide an affiliated submission, while cross-institution and role-escalation tests fail safely.

