# e-Innovation — Phase-Driven Specification Set

This folder divides e-Innovation into independently implementable phases. Each phase has its own scope, acceptance criteria, API mapping, tests, and stop conditions. A phase is complete only when its exit gate passes.

## Product in one sentence

e-Innovation is an eGovPH-connected platform where verified student researchers register and timestamp their work, obtain co-author consent, receive school endorsement, and allow DOST and LGUs/barangays to match suitable research with real public problems from eReport.

## Clients

| Client | Users | Form |
|---|---|---|
| Student app | Student authors and co-authors | True native iOS/Android app |
| Institutional portal | School/OSD, DOST, LGU/barangay reviewers | Responsive web app |
| Serverless API | Both clients | Stateless functions holding API secrets and validating requests |

The student app is not a responsive website and is not merely a page inside a WebView. A system browser or secure in-app browser may be opened only for an eGov-hosted authentication or liveness flow when the provider supplies no native SDK.

## Minimal architecture

- One native mobile codebase (recommended: React Native with Expo development builds; do not use Expo Go if native authentication callbacks are required).
- One web portal codebase (recommended: React/Vite).
- One shared TypeScript package for schemas, status rules, and API contracts.
- One serverless functions project for secrets, token exchange, eGov API calls, authorization checks, and hash anchoring.
- No continuously running application server.
- No self-managed database, queue, cache, or blockchain node.
- eGovPH SSO, NationalID eVerify, Face Liveness, eGovAI, eGovChain, eMessage, and eReport are the only external platform services in scope.

## Critical feasibility gate

The supplied documentation includes usable interfaces for eGovPH SSO, NationalID eVerify, Face Liveness, eMessage, eGovAI, and eReport. It does **not** include an eGovChain endpoint, contract address, transaction schema, read/query method, or signing model.

The complete product needs shared, durable records for submissions, co-author invitations, signatures, endorsements, negotiations, and status history. None of the documented APIs except the proposed eGovChain integration can serve that purpose. Browser/mobile memory and serverless process memory are not durable and must not be presented as persistence.

Therefore:

1. Phases 0–2 can be developed against real documented APIs, with research drafts kept locally on the student's device.
2. Phase 3 and later require a confirmed eGovChain record-write and record-query interface, or an explicit relaxation of the “eGov APIs only/no database” constraint.
3. Fixtures may be used for a hackathon demonstration, but every fixture-backed screen must be labelled demo data and the phase remains conditionally complete.

## Phase order

| Phase | Spec | Outcome |
|---:|---|---|
| 0 | [00-foundation-and-api-proof.md](00-foundation-and-api-proof.md) | Prove credentials, callbacks, native feasibility, and eGovChain capability |
| 1 | [01-native-mobile-identity.md](01-native-mobile-identity.md) | Verified student identity in the native app |
| 2 | [02-research-draft-and-ai-assist.md](02-research-draft-and-ai-assist.md) | Local research draft, PDF validation, and assistive AI metadata |
| 3 | [03-coauthor-consent-and-signing.md](03-coauthor-consent-and-signing.md) | Verified multi-author consent and immutable final package |
| 4 | [04-egovchain-integrity-anchor.md](04-egovchain-integrity-anchor.md) | Privacy-safe authorship timestamp and verification receipt |
| 5 | [05-school-osd-review.md](05-school-osd-review.md) | School/OSD review and endorsement in the web portal |
| 6 | [06-ereport-problem-matching.md](06-ereport-problem-matching.md) | DOST/LGU matching of endorsed projects to eReport cases |
| 7 | [07-outreach-and-prototype-evaluation.md](07-outreach-and-prototype-evaluation.md) | Consent-based outreach and prototype/scalability evaluation |
| 8 | [08-public-gallery-and-pilot-handoff.md](08-public-gallery-and-pilot-handoff.md) | Public gallery and documented implementation handoff |

## Global rules

- Never call the feature a patent or promise patent protection. Use authorship, attribution, consent, integrity receipt, and timestamp evidence.
- Never put a PDF, biometric, National ID number, access token, phone number, email, or private review on-chain.
- Never persist raw liveness photos. Keep only a provider reference, result, score where permitted, and verification time for the minimum required retention period.
- Derive age from the authoritative SSO birth date where available; do not trust a manually declared age.
- A minor's flow must be reviewed by DICT/DOST privacy and legal officers. Guardian consent alone is not automatically sufficient for every biometric-processing context.
- AI output is advisory. It may suggest tags, summaries, and rankings, but cannot decide plagiarism, ownership, endorsement, funding, or deployment.
- Least privilege applies to every portal role. A school sees only submissions affiliated with it; a barangay/LGU sees authorized cases and projects; DOST sees records required for evaluation.
- Funding approval and disbursement are out of scope. No screen may imply that funds were approved or transferred.
- All provider-specific code sits behind adapters so undocumented or changing eGov interfaces do not leak into product logic.

## Shared status model

`LOCAL_DRAFT → IDENTITY_VERIFIED → CONSENT_PENDING → FULLY_SIGNED → ANCHOR_PENDING → ANCHORED → SCHOOL_REVIEW → ENDORSED | RETURNED | REJECTED → MATCH_CANDIDATE → OUTREACH_PENDING → PROTOTYPE_REVIEW → PILOT_APPROVED → IMPLEMENTED → PUBLISHED`

Every transition must record actor reference, role, timestamp, previous status, new status, and reason/reference without storing unnecessary personal data.

## Definition of done for every phase

- All acceptance criteria pass on the intended client, not only in an API client.
- Secrets exist only in serverless environment configuration.
- Failure, cancellation, expiry, retry, and duplicate-request paths are tested.
- Logs redact tokens, identity data, biometric URLs, PDFs, and message contents.
- Accessibility and mobile/web responsive behavior applicable to the phase are checked.
- The phase file's exit gate is satisfied; otherwise the phase is reported as blocked or conditionally complete.

