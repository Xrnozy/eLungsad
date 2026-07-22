
# e-Innovation — Revised Platform Flow

**APIs in scope:** eGovPH (SSO) · NationalID eVerify · Face Liveness · eGovAI · eGovChain · eMessage · eReport
**Removed / out of scope:** PhilHealth check, eGovPay, DBM Compass — none of these were requested, so nothing below depends on them. Where funding disbursement comes up later, it's flagged as future work.

---

## What changed and why

| Original idea | Problem | Fix |
|---|---|---|
| Check user via "PhilHealth" | Not one of your 7 APIs | Identity check runs entirely on **NationalID eVerify** (PhilSys) |
| "Patented to them, prevents theft by teacher" | Research papers/theses aren't patentable; a patent claim here is legally meaningless and could get flagged as misleading users | Reframe as **authorship/copyright attribution**, proven by a blockchain timestamp, not a patent |
| Build a new complaint-reporting demo for barangay problems | Duplicates a system that already exists | **Use eReport directly** — it already does complaint submission, OTP verification, and case-status lookup |
| "Blockchain detects duplicates" | Vague — eGovChain anchors records, it doesn't run similarity detection on its own | Use **eGovAI** for text-similarity/plagiarism detection; use **eGovChain** to timestamp-anchor the hash of each submission so duplicate hashes are provably later in time |
| No mention of minors | Many submitters are students, some may be under 18 | Add a guardian-consent step for minors before any biometric capture |
| Vague "sign it" steps | E-signatures need a legal basis | Signatures are valid under the Philippines' Electronic Commerce Act (RA 8792); each signer is re-verified via Face Liveness at the moment of signing |

---

## Stage 0 — Onboarding & Identity

1. App is embedded inside the eGovPH super-app. User is already authenticated via **eGovPH SSO** before the app can even open — no separate login screen needed.
2. First submission triggers a one-time identity binding:
   - **NationalID eVerify** confirms the user against PhilSys.
   - **Face Liveness** captures and confirms a live person matches that identity.
   - This pair prevents spam accounts and impersonation on future submissions — it only needs to run once per user, not on every action.
3. If the declared age is under 18 (common for senior-high researchers), the flow branches to a **guardian consent step** before any biometric data is captured. This is a Data Privacy Act (RA 10173) requirement for minors' personal data.

## Stage 1 — Research Submission

User submits:
- PDF of the paper
- Project name, short description (what it is), long description (why it was made, the problem it addresses)
- Co-authors + affiliated school/group
- Status: defended / ongoing / proposed
- Category tags: sector (health, urban, economic, convenience, etc.) and type (mobile, web, system/software)
- Video demo (≤10 min, spoken + subtitled) or a live demo link
- Visibility: public or private

**eGovAI** can pre-fill the category tags automatically by reading the abstract, and flag likely duplicate/near-duplicate text against prior submissions — useful before the human review step, not instead of it.

## Stage 2 — Multi-Party Verification & Signing

1. **eMessage** notifies every listed co-author that a submission naming them exists and needs their confirmation.
2. Each co-author reviews the submission and signs. Each signer is re-verified with **Face Liveness** at the moment of signing — this is what actually stops one person from forging a co-author's consent, not just having a signature field.
3. The agreement text should state, in plain terms:
   - Authors retain authorship/ownership of the work.
   - The affiliated school is not automatically a co-owner — only if the authors and the school separately agree to that.
   - The work may be shared with government agencies to evaluate its fit for public-sector problems, with the authors' further consent required before any deployment.
   - Submitting false co-author information is stated as a basis for rejection.
4. This is informational structure, not legal drafting — have DICT legal or your school's legal office review the actual clause wording before publishing it.

## Stage 3 — Integrity Anchor (Blockchain)

- Once fully signed, the system hashes the final PDF + metadata (not the raw content — hash only, for privacy) and anchors it on **eGovChain**.
- The anchor's timestamp is the proof of first authorship. If a school or third party later claims the work as theirs, the anchor shows who submitted it first.
- New incoming submissions are checked against existing anchors/hashes to catch exact-duplicate resubmission; **eGovAI** handles the softer case of paraphrased/near-duplicate text.

## Stage 4 — School (OSD) Review

- The web app gives the school/OSD a dashboard of submissions tied to their institution.
- **eMessage** notifies the school automatically when a new submission names them.
- OSD can view the signed agreement and the video demo before deciding whether to endorse a project for agency-level review.

## Stage 5 — Problem Matching (Agency Side)

Instead of building a second complaint system, pull the demand side directly from **eReport**:
- Agency staff pull open citizen cases (e.g., a barangay queuing complaint) already logged in eReport.
- Cases are matched against submitted-research category tags (the same sector/type tags from Stage 1).
- **eGovAI** can assist by summarizing clusters of similar complaints and ranking which submitted projects best match a given case.

## Stage 6 — Outreach & Negotiation

1. Agency contacts the researcher (via **eMessage**) to confirm willingness to have the work considered for the identified problem.
2. Agency contacts the school to confirm the ownership/authorization already on file from Stage 2 — this step exists specifically because Stage 2 recorded it, so there's no ambiguity about who has the right to say yes.
3. Agency contacts the requesting LGU/barangay to confirm the need and discuss funding.
4. Funding source (agency budget, LGU, or private) is a decision made outside this app; actual disbursement would need **eGovPay**, which isn't in current scope — worth flagging as a future integration if this moves past hackathon stage.

## Stage 7 — Prototype & Scaling Evaluation

- Researcher submits an optimized prototype with a scalability/cost plan — evaluated similarly to hackathon judging criteria (works, scales, cost-efficient, reusable elsewhere).

## Stage 8 — Implementation & Public Gallery

- Approved, implemented projects go into a public gallery, filterable by sector/region.
- Author/co-author attribution stays locked to the original eGovChain anchor — this is the actual mechanism that prevents an institution from later re-labeling the work as its own.

---

## Compliance notes (not legal advice — flag for your legal/DICT reviewer)

- **Biometric + national ID data** (Face Liveness, NationalID eVerify) falls under the Data Privacy Act (RA 10173): collect only what's needed, state the purpose up front, and get explicit consent — doubly so for anyone under 18.
- **E-signatures** are recognized under RA 8792, but pair each signature with a Face Liveness check at signing time so the signature is tied to a verified live person, not just a tap.
- **On-chain data**: anchor a hash, not the full paper — putting full text on a public/shared ledger creates its own privacy and IP exposure.
- **"Patent" language should be removed** from any user-facing agreement text; use authorship/copyright/attribution instead, since that's what the mechanism actually protects.



Here's the honest version of "no backend": you can skip a traditional server (no database to run, no server to provision), but you can't call these APIs straight from the browser. Government APIs like these need secret keys, and eGovChain needs a private key to sign transactions — both of those would be sitting in plain view in browser JavaScript if you called them client-side. Also most gov API gateways don't allow CORS from arbitrary origins, so the browser call would just fail.

The fix that keeps your architecture simple: Vercel Serverless Functions (the /api/* folder Vercel gives you for free in the same project). This isn't a "backend" in the sense judges will penalize — there's no server to manage, no database, it deploys with the same vercel command, and it scales to zero. It's just a thin proxy that holds secrets.

How each of your 7 APIs actually gets called:

API	Where it runs	Why
eGovPH SSO	Mostly client-side	Use Authorization Code + PKCE — this flow is designed for apps with no backend. The browser redirects to eGovPH login and gets a token back directly, no secret needed.
NationalID eVerify	Serverless function	Needs an API key, and you don't want raw PhilSys data touching the client more than necessary — the function calls eVerify, returns just pass/fail to the app.
Face Liveness	Serverless function	Same — create the liveness session and fetch the result server-side, forward only the result.
eGovAI	Serverless function	API key required; also keeps your prompt/config private from anyone inspecting the client bundle.
eGovChain	Serverless function (important)	Anchoring a hash means signing a blockchain transaction, which needs a private key. That key must never be in browser code. For the hackathon, hold one demo wallet as a Vercel environment variable and sign server-side with ethers.js.
eMessage	Serverless function	API key required to send SMS/email.
eReport	Serverless function for writes, direct client call may work for reads	If listing/viewing case-by-number is a public read endpoint with CORS allowed, you can call it straight from the browser — check their docs. Submitting/OTP almost certainly needs a key, so proxy that part.
Repo shape that stays simple:

/src            → React app (routes: /app for student mobile view, /admin for OSD view)
/api
  sso-callback.ts
  verify-identity.ts
  liveness-session.ts
  liveness-result.ts
  egovai-check.ts
  anchor-hash.ts
  send-message.ts
  ereport-submit.ts
One vercel.json, one deploy, one URL. No separate mobile codebase — since your "mobile app" is really opened inside eGovPH's webview, a responsive React web app doubles as both without needing React Native.

On "no database" for the demo: you don't need one. Use eGovChain itself as your source of truth (read back anchored records via JSON-RPC to prove originality), and keep session/demo state in the browser (React state, not localStorage since that's blocked in Claude artifacts but fine in your own Vercel app). For anything that needs to persist across a real session during judging, a simple in-memory array in a serverless function is fine for a hackathon demo — just be upfront with judges that a real deployment would need eGovChain's own record queries or a lightweight database later.

One thing worth checking today: confirm with the eGov API docs whether SSO truly supports PKCE for public clients, and whether eGovChain expects you to hold your own signing key or offers a managed-signer mode — that second one would remove the trickiest part of your serverless layer entirely.


