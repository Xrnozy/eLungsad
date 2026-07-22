# Phase 0 Verification Checklist

Run these after configuring `api/.env` from `api/.env.example`.

## 1. Install and build

```bash
npm install
npm run build
```

## 2. Start API

```bash
npm run dev:api
```

Confirm `GET http://localhost:3001/health` returns `{ "ok": true }`.

## 3. Run harness

```bash
npm run harness
```

Or open `http://localhost:5173/harness` after `npm run dev:web`.

## 4. Expected proof outcomes

| Proof | Requires |
|---|---|
| P0-SSO-01/02 | `HARNESS_EXCHANGE_CODE` from widget |
| P0-EV-01 | eVerify credentials |
| P0-LIVE-01 | Liveness API key + base URL |
| P0-AI-01 | eGovAI access code |
| P0-MSG-01 | eMessage token + `HARNESS_SMS_TEST_NUMBER` |
| P0-REPORT-01 | eReport access + view tokens |
| P0-CHAIN-01..03 | **Out of scope** — eGovChain not implemented |

## 5. Mobile deep-link proof

```bash
npm run dev:mobile
```

1. Open app → **Continue with eGovPH** (opens SSO bridge in system browser)
2. Complete widget login → deep link returns to app
3. **Verify with Face Liveness** → provider redirect → deep link callback

## 6. Exit gate

- All applicable proofs: **pass** or **skipped** (with credentials noted)
- Chain proofs: excluded (see `outOfScope` in harness report)
- Report saved to `api/harness/results/latest.json`
