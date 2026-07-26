/**
 * Government portal — matched research review (Phase 08).
 */
import {
  canUseLiveGovernmentNeeds,
  expressInterestInMatch,
  listMatchedResearchForOrg,
} from "../../shared/js/government-needs-service.js";
import { createPilotProposal, listOrgPilots } from "../../shared/js/pilot-service.js";
import { statusLabel } from "../../shared/js/submission-service.js";
import { showToast } from "../../shared/js/ui.js";
import { applyIcons } from "../../shared/js/icons.js";

/** @type {boolean} */
let busy = false;

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

/**
 * @param {HTMLElement} root
 * @param {{ demo: boolean }} guard
 */
export async function initMatchedResearch(root, guard) {
  if (guard.demo) return;
  root.addEventListener("click", handleClick);
  root.addEventListener("government-needs-changed", () => refreshMatchedResearch(root));
  await refreshMatchedResearch(root);
}

/**
 * @param {HTMLElement} root
 */
export async function refreshMatchedResearch(root) {
  const mount = root.querySelector("[data-matches-live]");
  if (!mount) return;

  if (!(await canUseLiveGovernmentNeeds())) {
    mount.innerHTML = `
      <div class="alert-banner alert-banner--info">
        <div class="alert-banner__content">Sign in to review DOST-matched research for your needs.</div>
      </div>`;
    return;
  }

  mount.innerHTML = `<p class="text-body-soft">Loading matched research…</p>`;
  const [matches, pilots] = await Promise.all([listMatchedResearchForOrg(), listOrgPilots()]);
  const pilotByNeed = new Map(pilots.map((p) => [p.government_need_id, p]));

  if (!matches.length) {
    mount.innerHTML = `
      <div class="empty-state verification-empty">
        <p class="empty-state__title">No matched research yet</p>
        <p class="empty-state__text">When DOST matches eligible research to your open needs, recommendations appear here for review.</p>
      </div>`;
    return;
  }

  mount.innerHTML = matches
    .map(({ need, submission, relevance }) => {
      const interested = Boolean(need.metadata?.government_interest?.expressed_at);
      const existingPilot = pilotByNeed.get(need.id);
      return `
      <div class="match-card">
        <div class="match-card__header">
          <div>
            <p class="match-card__title">${escapeHtml(submission?.title ?? "Matched research")}</p>
            <p class="queue-row__meta">For need: ${escapeHtml(need.title)}</p>
          </div>
          <div class="match-card__score">
            <p class="match-card__score-value">${relevance ?? "—"}</p>
            <p class="match-card__score-label">Match</p>
          </div>
        </div>
        <div class="match-card__meta">
          <span>${escapeHtml(submission?.field_of_study ?? "—")}</span>
          <span>${escapeHtml(statusLabel(submission?.status ?? "matched"))}</span>
        </div>
        <div class="match-card__footer">
          ${
            interested
              ? `<span class="status-badge">Interest expressed</span>`
              : `<button type="button" class="button-primary" data-gov-express-interest="${need.id}">Express interest</button>`
          }
        </div>
        ${
          interested && !existingPilot
            ? `
        <form class="mt-md" data-pilot-proposal-form="${need.id}">
          <p class="queue-row__meta">Create pilot proposal</p>
          <div class="form-field">
            <label for="pilot-loc-${need.id}">Pilot location</label>
            <input type="text" id="pilot-loc-${need.id}" class="text-input" name="pilotLocation" placeholder="Barangay / municipality" required minlength="3">
          </div>
          <div class="form-field">
            <label for="pilot-weeks-${need.id}">Duration (weeks)</label>
            <input type="number" id="pilot-weeks-${need.id}" class="text-input" name="durationWeeks" min="1" max="104" value="12" required>
          </div>
          <div class="form-field">
            <label for="pilot-criteria-${need.id}">Success criteria</label>
            <textarea id="pilot-criteria-${need.id}" class="text-input" name="successCriteria" rows="2" placeholder="Measurable outcomes for the pilot" required minlength="10"></textarea>
          </div>
          <button type="button" class="button-secondary" data-pilot-propose="${need.id}">Create pilot proposal</button>
        </form>`
            : existingPilot
              ? `<p class="text-body-soft mt-md">Pilot: ${escapeHtml(existingPilot.pilot_location ?? "—")} · <button type="button" class="button-text" data-module-jump="pilots">Open dashboard</button></p>`
              : ""
        }
      </div>`;
    })
    .join("");

  applyIcons(mount);

  const dashboardMount = root.querySelector("[data-gov-dashboard-matches]");
  if (dashboardMount && matches.length) {
    const first = matches[0];
    dashboardMount.innerHTML = `
      <div class="match-card">
        <div class="match-card__header">
          <div>
            <p class="match-card__title">${escapeHtml(first.submission?.title ?? "Matched research")}</p>
            <p class="queue-row__meta">For need: ${escapeHtml(first.need.title)}</p>
          </div>
          <div class="match-card__score">
            <p class="match-card__score-value">${first.relevance ?? "—"}</p>
            <p class="match-card__score-label">Match</p>
          </div>
        </div>
        <div class="match-card__footer">
          <button type="button" class="button-soft" data-module-jump="matches">Review all matches</button>
        </div>
      </div>`;
  }
}

/**
 * @param {MouseEvent} e
 */
async function handleClick(e) {
  const target = /** @type {HTMLElement} */ (e.target);
  const form = target.closest("[data-pilot-proposal-form]");
  const proposeBtn = target.closest("[data-pilot-propose]");
  if ((form || proposeBtn) && !busy) {
    const needId =
      form?.getAttribute("data-pilot-proposal-form") ?? proposeBtn?.getAttribute("data-pilot-propose");
    if (!needId) return;
    const formEl = form ?? proposeBtn?.closest("[data-pilot-proposal-form]");
    if (!formEl) return;
    const root = /** @type {HTMLElement} */ (formEl.closest("#portal-root"));
    const loc = /** @type {HTMLInputElement} */ (formEl.querySelector('[name="pilotLocation"]')).value;
    const weeks = Number(/** @type {HTMLInputElement} */ (formEl.querySelector('[name="durationWeeks"]')).value);
    const criteria = /** @type {HTMLTextAreaElement} */ (formEl.querySelector('[name="successCriteria"]')).value;
    busy = true;
    try {
      await createPilotProposal({ needId, pilotLocation: loc, durationWeeks: weeks, successCriteria: criteria });
      showToast("Pilot proposal created — review in Pilot dashboard.");
      root.dispatchEvent(new CustomEvent("government-needs-changed"));
      await refreshMatchedResearch(root);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not create pilot.");
    } finally {
      busy = false;
    }
    return;
  }

  const btn = target.closest("[data-gov-express-interest]");
  if (!btn || busy) return;

  const needId = btn.getAttribute("data-gov-express-interest");
  if (!needId) return;

  const root = /** @type {HTMLElement} */ (btn.closest("#portal-root"));
  busy = true;
  try {
    await expressInterestInMatch({ needId });
    showToast("Interest expressed — student team notified.");
    root.dispatchEvent(new CustomEvent("government-needs-changed"));
    await refreshMatchedResearch(root);
  } catch (err) {
    showToast(err instanceof Error ? err.message : "Could not express interest.");
  } finally {
    busy = false;
  }
}
