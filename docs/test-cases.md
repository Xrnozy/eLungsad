# eLunsad — Phase 02 Test Cases

Manual test checklist for Project Foundation. Run these before approving Phase 02 and starting Phase 03.

## Setup

1. From the project root, start a static server:
   ```bash
   npx serve .
   ```
2. Open `http://localhost:3000` (or the URL shown by `serve`).
3. Use browser DevTools to test responsive widths: 360px, 430px, 768px, 1280px.

---

## Functional

| # | Test | Steps | Expected | Pass |
|---|------|-------|----------|------|
| F1 | Root launcher | Open `/index.html` | Hero, six portal cards, simulation footer | [ ] |
| F2 | Portal links | Click each "Open portal" link | Correct portal loads | [ ] |
| F3 | Mobile — no console errors | Open `/mobile/index.html`, check DevTools console | No errors | [ ] |
| F4 | Mobile bottom nav | Tap Home, Research, Alerts, Profile | View switches; active state updates | [ ] |
| F5 | Mobile secure record | Tap raised center Record button | Toast appears | [ ] |
| F6 | Mobile service tile | Tap any service tile | Toast appears | [ ] |
| F7 | Mobile sheet | Tap "More" service tile | Bottom sheet opens and closes on overlay click | [ ] |
| F8 | Desktop — no console errors | Open each desktop portal, check console | No errors | [ ] |
| F9 | Desktop sidebar | Click each sidebar item | Module panel switches; title/subtitle update; active highlight | [ ] |
| F10 | Desktop mobile nav | At &lt;768px, tap menu icon | Sidebar drawer opens | [ ] |
| F11 | Placeholder actions | Click "Sign in" or module action buttons | Toast indicates later phase | [ ] |
| F12 | Back to launcher | Use footer or sidebar link | Returns to root launcher | [ ] |
| F13 | Simulation disclaimer | Check every portal footer | Disclaimer visible | [ ] |
| F14 | Citizen disclaimer | Open citizen portal | Non-emergency warning visible | [ ] |

---

## Visual / Design Compliance

| # | Test | Expected | Pass |
|---|------|----------|------|
| V1 | Primary blue | Buttons, active nav use `#2463e8` | [ ] |
| V2 | White canvas | Functional screens are white / near-white | [ ] |
| V3 | Yellow accent | Yellow only on hero/campaign banners, not primary CTAs | [ ] |
| V4 | Typography | Headings use Poppins; form text uses Inter | [ ] |
| V5 | Card radius | Cards use soft 12–16px corners | [ ] |
| V6 | Shadows | Soft blue-tinted shadows, not heavy drops | [ ] |
| V7 | Service grid 390px | 4 icons per row on mobile home | [ ] |
| V8 | Service grid 340px | 3 icons per row below 350px | [ ] |
| V9 | Status badges | Draft, pending, review badges visible on mobile home | [ ] |
| V10 | Private company notice | No "Buy Research" button; workflow notice shown | [ ] |

---

## Responsive

| # | Width | Test | Expected | Pass |
|---|-------|------|----------|------|
| R1 | 360px | Mobile portal | No horizontal scroll; bottom nav visible | [ ] |
| R2 | 430px | Mobile portal | Comfortable layout in frame | [ ] |
| R3 | 768px | School portal | Sidebar visible; no drawer required | [ ] |
| R4 | 1280px | Launcher | Content max-width ~1280px, centered | [ ] |

---

## Accessibility

| # | Test | Expected | Pass |
|---|------|----------|------|
| A1 | Keyboard tab | Tab through launcher links and portal buttons | Focus visible on all interactives | [ ] |
| A2 | Focus rings | Tab to buttons and nav items | Blue focus outline visible | [ ] |
| A3 | Form labels | Citizen report and mobile profile forms | Inputs have associated `<label>` | [ ] |
| A4 | Contrast | Body text on white | Readable without strain | [ ] |
| A5 | aria-current | Mobile nav active item | `aria-current="page"` on active tab | [ ] |

---

## Security / Hygiene

| # | Test | Expected | Pass |
|---|------|----------|------|
| S1 | No secrets | Search project for `service_role`, `SUPABASE` keys | None in frontend files | [ ] |
| S2 | No .env committed | Check git status / file list | No `.env` with credentials | [ ] |

---

## Edge Cases

| # | Test | Expected | Pass |
|---|------|----------|------|
| E1 | Long agency name | Government portal needs form placeholder text | Text wraps, no overflow | [ ] |
| E2 | Empty queues | Desktop portal dashboard / review queue | Empty state with icon and message | [ ] |
| E3 | Filipino greeting | Mobile home header | "Mabuhay, Maria Santos" displays correctly | [ ] |

---

## Sign-off

| Role | Name | Date | Approved |
|------|------|------|----------|
| Tester | | | [ ] |

**Notes:**

---

*Phase 02 gate: All entry points load and share the same base system.*
