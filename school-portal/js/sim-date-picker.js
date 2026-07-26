/**
 * School portal — simulated date picker for deadline testing.
 */
import {
  clearSimDate,
  getSimDate,
  isSimulating,
  setSimDate,
  toDateOnlyIso,
} from "../../shared/js/sim-clock.js";
import { processReviewDeadlines } from "../../shared/js/school-verification-service.js";
import { showToast } from "../../shared/js/ui.js";

/** @type {(() => void) | null} */
let onDateChange = null;

const CALENDAR_ICON = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/></svg>`;

/**
 * @param {HTMLElement} root
 * @param {{ onProcessed?: () => void }} [options]
 */
export function initSimDatePicker(root, options = {}) {
  onDateChange = options.onProcessed ?? null;
  const mount = root.querySelector("[data-sim-date-mount]");
  if (!mount) return;

  renderBanner(mount);

  mount.addEventListener("change", async (e) => {
    const input = e.target.closest("[data-sim-date-input]");
    if (!input?.value) return;
    setSimDate(input.value);
    renderBanner(mount);
    await runDeadlineEngine(root);
  });

  mount.addEventListener("click", async (e) => {
    if (e.target.closest("[data-sim-date-reset]")) {
      clearSimDate();
      renderBanner(mount);
      await runDeadlineEngine(root);
      showToast("Simulated date cleared — using today.");
    }
  });
}

/**
 * @param {HTMLElement} mount
 */
function renderBanner(mount) {
  const sim = getSimDate();
  const today = toDateOnlyIso(new Date());
  const active = isSimulating();

  mount.innerHTML = `
    <div class="sim-date-chip${active ? " sim-date-chip--active" : ""}" role="group" aria-label="Simulate today's date">
      <span class="sim-date-chip__icon" aria-hidden="true">${CALENDAR_ICON}</span>
      <span class="sim-date-chip__label" id="sim-date-label">Sim date</span>
      <input
        id="sim-date-input"
        class="sim-date-chip__input"
        type="date"
        data-sim-date-input
        aria-labelledby="sim-date-label"
        value="${sim ? toDateOnlyIso(sim) : today}"
      />
      ${
        active
          ? `<button type="button" class="sim-date-chip__reset" data-sim-date-reset>Reset</button>`
          : ""
      }
    </div>`;
}

/**
 * @param {HTMLElement} root
 */
export async function runDeadlineEngine(root) {
  const result = await processReviewDeadlines();
  if (result.reminders || result.escalated || result.independent) {
    const parts = [];
    if (result.reminders) parts.push(`${result.reminders} reminder(s)`);
    if (result.escalated) parts.push(`${result.escalated} escalated`);
    if (result.independent) parts.push(`${result.independent} independent eligible`);
    showToast(`Deadline engine: ${parts.join(", ")}`);
  }
  onDateChange?.();
}

/**
 * Called on portal load after auth.
 * @param {HTMLElement} root
 * @param {{ onProcessed?: () => void }} [options]
 */
export async function bootstrapDeadlineEngine(root, options = {}) {
  initSimDatePicker(root, options);
  await runDeadlineEngine(root);
}
