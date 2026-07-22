# Phase 1 — Native Mobile Identity

## Users and client

Student authors and co-authors use the native mobile app only. Institutional roles are not implemented in this phase.

## Goal

Create a verified student session without building a separate username/password system or retaining excessive identity data.

## Flow

1. Student taps **Continue with eGovPH**.
2. The app opens the approved hosted eGov SSO page in a secure system authentication session.
3. On success, the hosted page forwards the single-use exchange code to the serverless API; the API exchanges it and retrieves the profile.
4. The API issues a short-lived, app-specific session containing an opaque user reference and allowed role—not the full eGov access token.
5. The app displays the minimum profile confirmation fields.
6. The app derives whether the user is under 18 from the authoritative birth date.
7. If a minor, the app pauses before biometric processing and follows the legally approved guardian/assent flow. If that flow has not been approved, submission is blocked without blocking basic browsing.
8. The app opens Face Liveness, then the serverless API performs NationalID eVerify using the returned session ID and authoritative demographic fields.
9. The app receives only verified/not verified, a verification reference, and time.

## Functional requirements

- Cancellation returns safely to the app without a partial verified state.
- Expired/reused exchange codes and liveness sessions show recoverable errors.
- Name variation is handled by the provider result; the app does not invent fuzzy identity matching.
- Sign-out clears device session material.
- Identity binding has an explicit refresh/reverification policy.
- Camera and biometric consent copy states purpose, processing party, retention, and how to withdraw where applicable.

## Acceptance tests

- P1-01: Valid SSO completes and creates an app session.
- P1-02: Tampered state/deep link is rejected.
- P1-03: Expired or reused exchange code cannot create a session.
- P1-04: Adult can complete liveness and eVerify.
- P1-05: Minor cannot start biometric capture before the approved consent condition is satisfied.
- P1-06: Liveness status other than `SUCCEEDED` or confidence below the documented 95.0 threshold is rejected and may retry.
- P1-07: Logs and client storage contain no access token, National ID number, raw selfie, or full eVerify payload.

## Exit gate

A real staging identity completes the native round trip on at least one Android and one iOS test device or the unavailable platform is explicitly marked unverified. Legal/privacy approval is required before claiming the minor biometric path complete.

