# eLunsad comprehensive end-to-end retest — 2026-07-26

## Verdict

The documented flow is **partly real, but the complete start-to-finish golden path is not currently working**.

The application can complete:

- student draft creation, PDF upload/hash, visibility, attestation, identity simulation, signature, and submission;
- adviser affirmation, research-office endorsement, DOST screening, scorecard, eligibility, and DOST matching when a valid queued record is used;
- citizen report submission, government review, validation, conversion, and citizen status tracking;
- pilot proposal creation and approval on an existing readable match;
- public-summary EOI and protected-access NDA → DOST approval → company EOI.

The complete flow still stops at two important places:

1. A newly DOST-matched record is unreadable in the government portal. Its title and field render as `—`, and **Express interest** returns `Matched research not found`.
2. An approved active pilot can save all three completed milestones, but the **Pilot feedback**, **Submit feedback**, and **Request improvement** controls never appear. Adoption therefore cannot be completed.

Commercialization also cannot reach negotiation/agreement with the documented Maria account because her **Opportunities** page says `No matches yet`, so the required student rights-verification action is unavailable.

No application code was fixed during this retest.

## Test basis

- `spec/`
- `docs/detailed-user-flow.md`
- `docs/system-flow.md`
- `docs/demo-walkthrough.md`
- `docs/test-cases-phase-12.md`
- Live Supabase-backed UI served from a clean local origin: `http://127.0.0.1:3002`
- Demo password: `Demo@eLunsad2026`

## Automated baseline

`npm test` passed:

- all seven logic self-checks;
- all launcher/login/showcase/portal entry points;
- migrations `001` through `021`.

This proves the repository smoke assertions pass. It does **not** prove live RLS, cross-role visibility, or the complete UI workflow.

## Records created or changed

These mutations were made deliberately so the result can be traced:

| Record | Final observed state |
|---|---|
| `Comprehensive E2E Retest 2026-07-26` | `school_review`; PDF uploaded and SHA-256 shown |
| `Solar-Powered Soil Nutrient Analyzer` | adviser affirmed → endorsed → screened → scored → `matched` |
| `Comprehensive E2E Need 2026-07-26` | created `open`, then matched to Solar |
| `Comprehensive E2E pilot site` | pilot created, approved, three milestones checked; still `active` |
| `Comprehensive E2E citizen report 2026-07-26` | submitted → under review → validated → converted to need |
| Low-Cost Water Quality Sensor Network commercialization case | public EOI → rights verification |
| Portable UV Water Purifier commercialization case | NDA pending → NDA approved → EOI → rights verification |

## End-to-end results

### 1. Launcher and authentication

| Test | Result | Evidence |
|---|---|---|
| Launcher shows six portals | PASS | Mobile, school, DOST, government, company, and citizen cards rendered. |
| Simulation disclaimer | PASS | Visible on launcher and portal footers. |
| Valid student login | PASS with defect | Authentication succeeded and Maria's mobile app loaded after signing in inside the account slot. |
| Correct role routing from the correct portal | PASS | Adviser, research office, DOST, government, company, and citizen accounts loaded their expected portal. |
| Login environment notice | FAIL | Login says `Supabase is not configured` while the dev server says `Supabase: configured from .env`, and live authentication works. |
| Login from launcher into account shell | FAIL | The first successful login redirected to `/mobile/index.html?slot=1`, but the embedded slot still showed the login form and required another sign-in. |
| Wrong-role redirect from mobile slot | FAIL | Adviser authentication logged that it was redirecting to school, but the embedded slot remained on login instead of opening the school portal. |

### 2. Student submission

| Step/button | Result | Evidence |
|---|---|---|
| **Submit research** | PASS | Opened Step 1 of 6. |
| Empty-title **Continue** | PASS | Toast: `Enter a research title.` |
| Save details | PASS | Live draft created. |
| Upload PDF | PASS | File uploaded; toast said `Paper uploaded and hashed`; completion rose to 90%. |
| Non-PDF rejection | NOT RUN | The live positive upload was prioritized; this branch remains unproved in this run. |
| Add co-author | NOT RUN | Golden-path record intentionally used zero co-authors. |
| Visibility | PASS | Changed from confidential review to public summary; review step displayed the new choice. |
| Review | PASS | Correct title, field, abstract, PDF version, author count, and visibility displayed. |
| Terms scroll gate | PASS | Checkbox stayed disabled until the end of the terms, then enabled. |
| Submitter attestation | PASS | Consent scroll/checkbox gate worked. |
| Identity simulation | PASS | `Identity verified successfully`. |
| Electronic signature | PASS | Signed state and final submission button rendered. |
| Final submit | PASS with defect | Toast: `Submitted for school verification`; card persisted as `School review`. The verification overlay closed, but the underlying Step 6 wizard remained open instead of returning cleanly to the app. |
| Secure hash | PASS | Step 6 displayed hash prefix `5729f63f6e9f…`. |
| New record reaches adviser queue | FAIL | The record was visible to adviser global search as `school review` but absent from the four-item adviser verification queue. This prevents continuing the same newly created record through school review. |

### 3. Co-author flow

| Branch | Result |
|---|---|
| Invite creation | NOT RUN in this pass |
| Decline | NOT RUN in this pass |
| Four-step co-author confirmation | NOT RUN in this pass |
| Primary student re-submit after resolution | NOT RUN in this pass |

These mutually exclusive branches were not counted as passing. Existing shared records had already been modified by earlier retests, and the comprehensive golden record used no co-author so the institutional path could be tested.

### 4. School verification and escalation

| Step/button | Result | Evidence |
|---|---|---|
| Adviser dashboard and queue | PASS | Four assigned items loaded. |
| Global search | PASS | Found the newly submitted comprehensive record. |
| **Affirm submission** | PASS | Solar changed to `compliance_review`; toast confirmed the transition. |
| **Return for correction** and 10-character gate | NOT RUN | Mutually exclusive with affirmation on the selected live record. |
| Compliance module | PARTIAL | Module exists, but the specification already describes the checklist as static. |
| Research-office dashboard | PASS | Verification, endorsement, independent-track, and escalation modules rendered. |
| **Endorse to DOST** | PASS | Solar changed to `dost_screening`; toast confirmed it. |
| Simulated deadline/escalation | OBSERVED, NOT RE-TRIGGERED | Overdue deadlines and nine escalation items rendered; a fresh date-driven escalation was not created in this run. |
| Assign another reviewer | NOT RUN |
| Request corrections from escalation | NOT RUN |
| Record rejection | NOT RUN |
| Allow independent track | NOT RUN |
| Student **Start Independent Review** | NOT RUN |

Additional defect: after Solar was affirmed, the next selected `school_review` item showed **Affirm submission** and **Return for correction** disabled even though the row said `Your review`.

### 5. DOST evaluation and matching

| Step/button | Result | Evidence |
|---|---|---|
| Completeness queue | PASS | Solar appeared as the sole active screening record. |
| **Pass screening** | PASS | Changed to `dost_review`. |
| Screening **Return for revision** | NOT RUN |
| Technical review scorecard | PASS | All five 1–5 scores accepted `4.2`. |
| **Mark eligible** | PASS | Toast confirmed `Eligible`. |
| Technical **Request revision** | NOT RUN |
| Evaluator assignment/admin-only path | NOT RUN |
| Similarity review | NOT RUN; static/visual reviewer aid |
| Shortlist | NOT RUN |
| Government need refresh | PASS after reload | Newly posted need was initially absent until the DOST portal reloaded. |
| **Create documented match** | PASS | Solar and `Comprehensive E2E Need 2026-07-26` changed to matched; relevance 84. |
| Match visible to government | FAIL | Government rendered the new card as title `Matched research`, field `—`, score `—`; **Express interest** returned `Matched research not found`. |

### 6. Citizen and government needs

| Step/button | Result | Evidence |
|---|---|---|
| Citizen non-emergency warning | PASS | Visible on intake and tracker. |
| Submit report | PASS | Comprehensive report created and tracker opened. |
| Track submitted status | PASS | Status initially `Submitted`. |
| Government **Mark under review** | PASS |
| **Validate report** | PASS |
| **Convert to government need** | PASS |
| Citizen sees converted state | PASS | Tracker showed `Converted to need` and explanatory text. |
| Direct **Submit government need** | PASS | `Comprehensive E2E Need 2026-07-26` appeared as `Open`. |
| Reject report and 10-character note gate | NOT RUN | Mutually exclusive with the validated/converted branch. |

### 7. Government interest, pilot, and adoption

| Step/button | Result | Evidence |
|---|---|---|
| Express interest on the new Solar match | FAIL | `Matched research not found`. |
| Create pilot on an existing readable/interested match | PASS | `Comprehensive E2E pilot site` created. This confirms the migration-021 insert/RPC fix is active live. |
| Clearance gate | PASS | **Approve pilot** remained disabled until legal, privacy, cybersecurity, and procurement were checked. |
| **Approve pilot** | PASS | Pilot changed to `Active`; research status update was reported. |
| Three milestones | PASS for persistence | All three reloaded as checked. |
| Pilot feedback controls | FAIL | With all milestones visibly checked, **Pilot feedback**, **Submit feedback**, and **Request improvement** never rendered. |
| Recommend adoption | BLOCKED | Page says no pilots are ready because feedback cannot be submitted. |
| Finalize adoption / need fulfilled / student notification | BLOCKED | Upstream feedback step is unavailable. |
| Discussion | PRESENT, NOT MUTATED | **Open discussion** rendered; no message was posted. |

### 8. Private-sector commercialization

| Step/button | Result | Evidence |
|---|---|---|
| Discovery respects visibility | PASS | Two records appeared: one public summary and one protected-access record; confidential records did not appear. |
| Direct `Buy Research` button absent | PASS |
| Public-summary **Express interest** | PASS | Low-Cost Water Quality case appeared in `Rights-holder verification`. |
| Protected **Submit NDA request** | PASS | Toast confirmed NDA pending. This confirms the migration-021 case-creation fix is active live. |
| DOST **Approve NDA** | PASS | Case changed to `Protected access approved`. |
| Company **Submit EOI** | PASS | Protected case changed to rights verification. |
| Student **Verify my rights** | FAIL / BLOCKED | Maria's Opportunities page showed `No matches yet`; neither commercialization case was available. |
| DOST **Verify rights** | AVAILABLE, NOT FINALIZED | Button rendered for cases, but advancing DOST alone would still leave the required student half unavailable. |
| Negotiation | BLOCKED | Both rights confirmations are required. |
| Record agreement | BLOCKED | Negotiation cannot be reached. |
| Agreement tracker / revenue-sharing completion | BLOCKED |

Identity inconsistency: the company shell account is `AgriTech Demo Corp`, while the sidebar says `AgriSense Technologies Inc.`.

### 9. Cross-portal operations

| Feature | Result |
|---|---|
| Role-scoped global search | PASS | Adviser search found the comprehensive student submission. |
| Operations dashboard | PASS | Stats, deadlines, and activity items rendered for school, DOST, government, and company. |
| Activity audit propagation | PASS | New submit, affirm, endorse, DOST actions, citizen actions, government need, and company actions appeared in activity feeds. |
| Notifications badge/list | PARTIAL | Badges rendered; mark-read behavior was not changed in this pass. |
| CSV export | NOT RUN | Button rendered; download was not triggered. |
| Government identity header | PASS | Correct Makati government identity in sidebar/header. |
| Government dashboard greeting | FAIL | Still says `Mabuhay, DA-RFO IV-B team`, conflicting with the Makati account. |

## Requirements not proved in this live pass

The following are explicitly **not** marked passing:

- co-author decline/confirm/re-submit;
- adviser return-for-correction;
- all five escalation decisions and the student independent-track action;
- DOST screening/evaluation revision branches, assignment, shortlist, and similarity detail;
- citizen rejection;
- pilot improvement/retest and adoption;
- student rights verification, negotiation, agreement, and revenue sharing;
- notification mark-read and CSV download;
- keyboard-only sweep, screen-reader semantics, contrast measurement;
- full responsive sweep at 360, 430, 768, and 1280 pixels;
- direct database RLS matrix for every table/role.

## Priority defects

### P0 — complete-flow blockers

1. Newly matched research is unreadable by government, so government interest cannot be recorded.
2. Completed active pilot never exposes feedback controls, so adoption is impossible.
3. Student commercialization rights-verification cases do not appear for the documented Maria account, blocking negotiation and agreement.

### P1 — workflow integrity

4. A newly submitted `school_review` record is searchable by adviser but absent from the adviser queue.
5. Login falsely reports that Supabase is unconfigured.
6. Initial login redirects into an account shell whose embedded slot still requires a second login.
7. Wrong-role login from a mobile slot logs a redirect but remains on login.
8. Post-submit wizard remains open after a successful final submission.

### P2 — presentation and consistency

9. Government dashboard greeting identifies the wrong agency.
10. Company account and sidebar organization names conflict.
11. Some adviser actions render disabled on apparently actionable `school_review` rows.
12. Newly created government needs require a DOST portal reload before matching sees them.

## Bottom line

`docs/detailed-user-flow.md` and `docs/system-flow.md` are useful descriptions of the intended and partially implemented application, but they currently overstate the reliability of a single continuous end-to-end run. The strongest working chains are:

- Student submission → persisted `school_review`
- Seeded queued school record → DOST eligibility → documented match
- Citizen report → converted government need
- Existing match → pilot creation → clearances → active milestones
- Company discovery → NDA/EOI → rights-verification status

The demonstrated terminal outcomes **adopted** and **agreement_signed** were not reachable in this retest.
