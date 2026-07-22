# Phase 3 — Co-author Consent and Signing

## Dependency

Phase 0 eGovChain write/query proof must pass. This phase cannot be production-complete using eMessage alone.

## Goal

Ensure every named author knowingly confirms the same final work under a verified identity.

## Flow

1. Lead author freezes a candidate submission package and uploads/records it only through the approved eGovChain-compatible mechanism.
2. The serverless API creates opaque, single-use invitation references.
3. eMessage sends each co-author a neutral notification with no confidential research content.
4. Co-author opens the native app, completes eGovPH SSO, and reviews the title, abstract, authors, institution, agreement, and final document digest.
5. Co-author accepts or disputes being named.
6. Immediately before acceptance, Face Liveness runs again. A successful result is bound to the consent event.
7. Once all accept, the canonical package is frozen. Any content or author change invalidates prior consents and creates a new version.

## Agreement principles

- Authors affirm their contribution and consent to the submitted version.
- Authorship is not transferred to the school by mere affiliation.
- Government evaluation and later deployment require separate, purpose-specific consent.
- False authorship information may cause rejection.
- The product records evidence of electronic consent; it does not claim to determine copyright ownership or create a patent.

Actual wording requires DICT/DOST and institutional legal review under RA 8792, RA 10173, copyright law, school policy, and rules applicable to minors.

## Record shape

Store only opaque actor references, package digest, agreement version, decision, provider verification reference, event time, and previous event hash. Keep personal details and the paper off-chain unless eGovChain is explicitly private and approved for that data.

## Acceptance tests

- P3-01: Only the invited verified eGov identity can respond.
- P3-02: Invitation reuse, expiry, and forwarding are rejected.
- P3-03: Signing fails if liveness is not successful at the required threshold.
- P3-04: Changing any frozen field changes the digest and invalidates prior consent.
- P3-05: A dispute blocks anchoring and notifies the lead author without exposing the work by SMS.
- P3-06: Concurrent responses are idempotent and never create conflicting final states.

## Exit gate

Two or more real test identities can consent to one identical package, and the consent trail remains queryable from a clean client session.

