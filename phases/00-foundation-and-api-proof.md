# Phase 0 — Foundation and API Proof

## Goal

Remove integration uncertainty before product screens depend on it.

## Build

- Monorepo folders: `apps/mobile`, `apps/web`, `api`, and `packages/contracts`.
- Environment validation for staging credentials; no credentials committed to source.
- Serverless health endpoint that reveals no secret values.
- Provider adapters for SSO, eVerify, Face Liveness, eGovAI, eGovChain, eMessage, and eReport.
- A private integration harness that records pass/fail, latency, sanitized response shape, and timestamp.
- Deep-link proof from a hosted authentication/liveness page back into the native app.

## Required proof tests

| ID | Proof |
|---|---|
| P0-SSO-01 | Widget returns an exchange code and a serverless function exchanges it through `POST /api/token`. |
| P0-SSO-02 | Serverless function resolves the profile through `POST /api/partner/sso_authentication`. |
| P0-EV-01 | Serverless function obtains an eVerify access token through `POST /api/auth`. |
| P0-LIVE-01 | Native app completes the provider-hosted liveness flow and receives a session reference through an allow-listed deep link. |
| P0-AI-01 | Token generation and one permitted eGovAI request work; credits and expiry are handled. |
| P0-MSG-01 | A test SMS is sent only to an approved test number. |
| P0-REPORT-01 | eReport token generation, report list, and report-by-case read work with the correct token types. |
| P0-CHAIN-01 | Create a test record containing a random hash and minimal metadata. |
| P0-CHAIN-02 | Query the same record from a clean session and verify transaction ID, authoritative timestamp, and payload. |
| P0-CHAIN-03 | Confirm who signs: managed signer or application-held key, supported network, fees, and idempotency behavior. |

## Security decisions

- The SSO widget is documented for web/React, not native. Host it on an approved HTTPS page and open it through the system authentication session; never copy the widget into an arbitrary WebView.
- The exchange code is sent immediately to the serverless exchange endpoint and is never logged.
- Partner secret, eVerify client secret, eMessage token, eReport access code/view token, eGovAI access code, and any eGovChain signing key remain server-side.
- Validate callback `state`, nonce where supported, redirect origin, and one-time use.

## Out of scope

User-facing submission, review, matching, gallery, and production data migration.

## Exit gate

Phase 0 passes only if all applicable tests use staging APIs and P0-CHAIN-01 through P0-CHAIN-03 are supported by official eGovChain documentation or a confirmed integration contract. If eGovChain fails, continue only through Phase 2; later phases are blocked except for clearly labelled fixture demonstrations.

