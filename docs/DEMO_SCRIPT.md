# e-Innovation Demo — Quick Reference

## Minimal click path (~14 clicks)

| Step | Role | Clicks |
|------|------|--------|
| 1 | Home → **Start** Student | 1 |
| 2 | **Continue with Demo Account** (auto sign-in + verify) | 1 |
| 3 | **Submit research package** (pre-filled FloodWatch IoT) | 1 |
| 4 | **Continue to integrity receipt** | 1 |
| 5 | **Finish submission** | 1 |
| 6 | Home → **Start** Agency (DOST) | 1 |
| 7 | **Continue to eReport match** → **Approve match & express interest** | 2 |
| 8 | **Contact school about implementation** | 1 |
| 9 | Home → **Start** School Reviewer | 1 |
| 10 | **Confirm implementation support** (pre-selected inquiry, notes pre-filled) | 1 |
| 11 | Agency → **School confirmed — continue to evaluation** → **Record evaluation** → **Publish to gallery** | 3 |
| 12 | **View public gallery** | 1 |

**One command:** `npm run demo` → open http://localhost:5173

Yellow banner = client-side simulation (no API server required).

---

## 3-step judge script (~3–5 min)

### Step 1 — Student (Maria Santos) · ~2 min

1. Home → **Start** Student Researcher
2. **Continue with Demo Account** (auto-verifies identity)
3. **Submit research package** (pre-filled: *Barangay FloodWatch IoT*, UP Diliman)
4. **Continue to integrity receipt** → **Finish submission**

> "Maria signs in via simulated eGovPH, verifies identity, and submits her research package for DOST/agency evaluation — not school endorsement first. Co-author consent and a local integrity receipt are captured; no PDF leaves the device."

### Step 2 — Agency (DOST) · ~1.5 min

1. Home → **Start** Agency (DOST)
2. **Continue to eReport match** → **Approve match & express interest** (pre-selected FloodWatch ↔ eReport case)
3. **Contact school about implementation**

> "DOST is the first reviewer: evaluate the submission, match it to a sanitized eReport case, and reach out to the student's school only when interested in implementation."

### Step 3 — School + Gallery · ~1.5 min

1. Home → **Start** School Reviewer
2. **Confirm implementation support** (DOST inquiry for FloodWatch IoT / Maria Santos)
3. Agency → **Record evaluation** (pre-filled rubric) → **Publish to gallery** → **View public gallery**

> "The school responds to DOST's implementation inquiry — confirming willingness to support deployment, not endorsing the research itself. After school confirmation, DOST evaluates the prototype and publishes metadata to the public gallery."

---

## Opening line (15 sec)

> "e-Innovation connects Filipino student research to government needs — identity via eGovPH, demand via eReport, outreach via eMessage. Students submit for agency evaluation; schools confirm implementation support when DOST reaches out. This demo is **100% client-side simulation**: one `npm run dev:web`, zero API keys, zero port 3001."

---

## Closing line (15 sec)

> "Production uses the same UI against real staging APIs. Here every endpoint is mocked locally so judges see the full pipeline in under five minutes. Questions?"

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Empty agency candidates | Complete student submission or reload — FloodWatch IoT is pre-seeded at DOST review |
| Empty school inquiries | Run agency **Contact school about implementation** first |
| Empty gallery | Complete agency **Publish to gallery** |
| Want fresh data | Clear site localStorage and reload |

---

## Disable simulation (optional)

Set `VITE_SIMULATION_MODE=false` in `apps/web/.env` and run `npm run dev:api` with `VITE_API_URL=http://localhost:3001`.
