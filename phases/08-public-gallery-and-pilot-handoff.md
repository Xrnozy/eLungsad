# Phase 8 — Public Gallery and Pilot Handoff

## Goal

Publish only authorized, implemented work with durable attribution and provide a clean handoff for a real government pilot.

## Public gallery

- Web-only public view; students manage publication consent in the native app.
- Publish title, approved summary, sector, broad region, implementation status, authorized author display names, participating institution, and integrity receipt reference.
- Never publish the paper, contact details, exact eReport case, private evaluation, biometrics, or National ID data unless a separate explicit legal basis and consent exist.
- Filters: sector, project type, region, institution, and implementation status.
- Search is deterministic; optional eGovAI assistance must be labelled.

## Publication rules

- Requires all authors' publication consent, school name-display authorization, implementing agency/LGU confirmation, and `IMPLEMENTED` status.
- Withdrawal hides public presentation while preserving legally required audit/integrity records.
- Corrections create versions and do not rewrite the original anchor.
- Attribution remains linked to the anchored author-consent package.

## Pilot handoff package

- Approved requirements and success metrics
- Data-protection and security assessment
- Ownership/licensing and maintenance agreement reviewed by counsel
- Deployment owner and support contacts
- Procurement/funding path handled outside e-Innovation
- Incident response and rollback plan
- Pilot start/end dates and evaluation method

## Acceptance tests

- P8-01: Non-consented author names and private projects never appear publicly.
- P8-02: Public data cannot reveal an eReport complainant or exact sensitive incident.
- P8-03: Gallery attribution matches the verified anchored package.
- P8-04: Withdrawal removes public visibility without deleting the integrity trail.
- P8-05: Gallery never describes a recommended or proposed project as implemented.

## Exit gate

One fully authorized test project can be published and withdrawn correctly, and its public attribution can be verified against the eGovChain integrity receipt.

