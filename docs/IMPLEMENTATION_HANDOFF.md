# e-Innovation Implementation Handoff

Phases 3, 5, 6, 7, and 8 are implemented without eGovChain/blockchain. Phase 4 is intentionally skipped.

## Architecture

| Layer | Location | Persistence |
|-------|----------|-------------|
| Contracts | `packages/contracts/src/` | Shared types + status model |
| API | `api/src/routes/`, `api/src/lib/submissions.ts` | In-memory `Map` (lost on restart) |
| Web portal | `apps/web/src/pages/` | Stateless client |
| Mobile | `apps/mobile/app/` | Local draft (SecureStore) + API sessions |

**ponytail ceiling:** `api/src/lib/submissions.ts` uses an in-memory `Map`. Suitable for hackathon/demo; upgrade to file-backed JSON or Postgres before production.

## Status flow (no anchor)

```
CONSENT_PENDING → FULLY_SIGNED → SCHOOL_REVIEW → ENDORSED → MATCH_CANDIDATE
→ OUTREACH_PENDING → AUTHOR_INTERESTED → STAKEHOLDER_CONFIRMED → PROTOTYPE_REVIEW
→ PILOT_RECOMMENDED → IMPLEMENTED → PUBLISHED
```

`ANCHOR_PENDING` / `ANCHORED` remain in the enum for compatibility but are unused.

## Reviewer auth (hackathon mock)

Web portal sends headers (see `apps/web/src/lib/api.ts`):

- `X-Reviewer-Role`: `school` | `dost` | `lgu`
- `X-Reviewer-Institution`: institution name
- `X-Reviewer-Secret`: `demo-reviewer` (override via `MOCK_REVIEWER_SECRET` / `VITE_REVIEWER_SECRET`)

## Real vs fixture

| Feature | Real when configured | Fixture/demo fallback |
|---------|---------------------|----------------------|
| eMessage SMS | `EMESSAGE_*` credentials | Deep link shown in UI |
| eReport | `EREPORT_*` + view token | `/matching/ereport/*` returns labeled fixtures |
| eGovAI matching explain | `EGOVAI_*` | Error message; manual matching still works |
| School queue seed | — | `[DEMO] Flood Monitoring Capstone` at `Demo State University` |
| Consent/liveness | Liveness + eVerify credentials | Same code path; fails without creds |

## Pilot handoff checklist (outside app)

- [ ] Approved requirements and success metrics
- [ ] Data-protection and security assessment
- [ ] Ownership/licensing agreement (counsel review)
- [ ] Deployment owner and support contacts
- [ ] Procurement/funding path (external)
- [ ] Incident response and rollback plan
- [ ] Pilot start/end dates and evaluation method

## Manual test paths

See root README or run `npm run dev:api`, `npm run dev:web`, `npm run dev:mobile`.
