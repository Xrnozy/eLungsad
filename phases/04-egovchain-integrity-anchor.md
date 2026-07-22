# Phase 4 — eGovChain Integrity Anchor

## Goal

Create verifiable timestamp evidence for the fully consented package without publishing the research itself.

## Canonical digest

1. Normalize metadata with a versioned canonical JSON scheme.
2. Compute the PDF SHA-256 digest locally.
3. Build a manifest containing schema version, PDF digest, normalized metadata, author consent-event digests, and agreement version.
4. Compute the manifest SHA-256 digest.
5. Send only the manifest digest and approved minimal metadata to the serverless anchor function.

## Requirements

- Use the official eGovChain timestamp/block time as the authoritative anchor time.
- Return a receipt with network, transaction/record ID, digest, confirmation state, and verification instructions.
- Idempotency key is the manifest digest; retries must not create misleading duplicate anchors.
- Exact-duplicate checks compare canonical digests. A later identical digest proves a repeat, not plagiarism intent.
- “First found on this service” is not the same as universal first authorship or legal ownership.
- The receipt screen uses **Integrity Receipt** or **Authorship Timestamp**, never **Patent Certificate**.

## Acceptance tests

- P4-01: Local recomputation matches the anchored digest.
- P4-02: One-byte PDF change produces a different digest.
- P4-03: Retry returns the original receipt or a clearly linked idempotent result.
- P4-04: Receipt can be verified from a clean session using the official query method.
- P4-05: Chain payload contains no PDF, name, contact detail, biometric reference, National ID data, or private description.

## Exit gate

An independent verifier can recompute a test package digest and match it to a confirmed eGovChain record. If official eGovChain interfaces remain unavailable, this phase is blocked—not replaced with a local fake blockchain.

