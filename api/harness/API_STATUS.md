# eGov API Integration Status

Last harness run: see `harness/results/latest.json` (`npm run harness` from repo root).

## Configuration

| Setting | Purpose |
|---|---|
| `LIVE_API=true` | Try real eGov endpoints before demo fallback (auto-detects when credentials present even if unset) |
| `DEMO_MODE=true` | Full simulation only — no live calls |
| Portal-format `api/.env` | Auto-maps partner codes, tokens, and keys |

## Default base URLs (override in `api/.env` if portal differs)

| Service | Default base URL |
|---|---|
| eGov SSO | `https://stg-superapp-sso.oueg.info` |
| Face Liveness | `https://hackathon-face-liveness.e.gov.ph` |
| eVerify (NIDAS) | `https://hackathon-nidas-everify.e.gov.ph` |
| eGovAI | `https://hackathon-api.e.gov.ph` |
| eMessage | `https://hackathon-api.e.gov.ph` |
| eReport | `https://hackathon-api.e.gov.ph` |

Uncomment and set in `api/.env` if defaults 404:

```env
# EVERIFY_BASE_URL=https://hackathon-nidas-everify.e.gov.ph
# EMESSAGE_BASE_URL=https://hackathon-api.e.gov.ph
# EGOVAI_BASE_URL=https://hackathon-api.e.gov.ph
# EREPORT_BASE_URL=https://hackathon-api.e.gov.ph
```

## Harness proof status (typical with portal credentials + `LIVE_API=true`)

| Proof | Live when | Notes |
|---|---|---|
| P0-SSO-01/02 | `HARNESS_EXCHANGE_CODE` set | Widget exchange code from SSO bridge |
| P0-EV-01 | `EVERIFY_BASE_URL` resolves + valid client creds | Token at `POST /api/auth` |
| P0-LIVE-01 | Liveness key + base URL | **Confirmed live** in last run |
| P0-AI-01 | `EGOVAI_BASE_URL` resolves + access code | `POST /api/v1/egov/integration/token` |
| P0-MSG-01 | `HARNESS_SMS_TEST_NUMBER` + eMessage token | Approved test recipient required |
| P0-REPORT-01 | `EREPORT_BASE_URL` resolves + access code | View token = access code or exchanged integration token |

## Hybrid mode

When `LIVE_API=true` (or credentials auto-detect) and `DEMO_MODE` is off:

1. Each adapter tries the real API first.
2. On failure, falls back to demo fixtures with console warning `[hybrid] …`.
3. UI shows **Live API** vs **Demo fallback** badges via `apiMode` on responses.

Check runtime modes: `GET /config/public` → `serviceModes`.

## eReport token flow

- `EREPORT_ACCESS_CODE` ← portal `eReport` → `access-token`
- `EREPORT_VIEW_TOKEN` ← same value if no separate view token issued
- `POST {EREPORT_BASE_URL}/api/integration/token` with `{ "access_code": "…" }` → `access_token`
- List/view reports use `X-EReport-View-Token` (portal view token, or integration token from exchange)

## Last observed service modes

From most recent harness (`liveApiEnabled: true`):

| Service | Mode | Likely cause if fallback |
|---|---|---|
| liveness | **live** | — |
| everify | demo_fallback | DNS/network to `hackathon-nidas-everify.e.gov.ph` |
| egovai | demo_fallback | DNS/network to `hackathon-api.e.gov.ph` |
| emessage | (not tested) | Set `HARNESS_SMS_TEST_NUMBER` |
| ereport | demo_fallback | DNS/network to `hackathon-api.e.gov.ph` |

If `hackathon-api.e.gov.ph` does not resolve on your network, paste the base URL from your eGOV APIS portal into `api/.env`.

## Out of scope

- eGovChain (P0-CHAIN-01..03) — not implemented; Stage 3 uses local SHA-256 digest receipt (demo).
