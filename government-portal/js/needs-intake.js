/**
 * Government portal — needs intake (Phase 08).
 */
import {
  canUseLiveGovernmentNeeds,
  createGovernmentNeed,
  governmentNeedStatusLabel,
  listMyGovernmentNeeds,
} from "../../shared/js/government-needs-service.js";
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
export async function initNeedsIntake(root, guard) {
  const panel = root.querySelector('[data-module-panel="needs"]');
  if (!panel || guard.demo) return;

  panel.addEventListener("submit", async (e) => {
    const form = /** @type {HTMLFormElement | null} */ (e.target.closest("[data-gov-need-form]"));
    if (!form) return;
    e.preventDefault();
    if (busy) return;
    if (!(await canUseLiveGovernmentNeeds())) {
      showToast("Sign in to post a government need.");
      return;
    }

    const title = /** @type {HTMLInputElement} */ (form.querySelector("#need-title"))?.value;
    const location = /** @type {HTMLInputElement} */ (form.querySelector("#need-location"))?.value;
    const urgency = /** @type {HTMLSelectElement} */ (form.querySelector("#need-urgency"))?.value;
    const description = /** @type {HTMLTextAreaElement} */ (form.querySelector("#need-outcome"))?.value;

    busy = true;
    const submitBtn = form.querySelector("[data-gov-need-submit]");
    submitBtn?.setAttribute("disabled", "true");

    try {
      await createGovernmentNeed({ title, description, location, urgency, publish: true });
      showToast("Government need posted to the matching pool.");
      form.reset();
      root.dispatchEvent(new CustomEvent("government-needs-changed"));
      await refreshNeedsList(root);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not post need.");
    } finally {
      busy = false;
      submitBtn?.removeAttribute("disabled");
    }
  });

  root.addEventListener("government-needs-changed", () => refreshNeedsList(root));
  await refreshNeedsList(root);
}

/**
 * @param {HTMLElement} root
 */
export async function refreshNeedsList(root) {
  const mount = root.querySelector("[data-gov-needs-list]");
  if (!mount || !(await canUseLiveGovernmentNeeds())) return;

  const needs = await listMyGovernmentNeeds();
  if (!needs.length) {
    mount.innerHTML = "";
    return;
  }

  mount.innerHTML = `
    <section class="portal-section mt-lg">
      <h2 class="portal-section__title">Your posted needs</h2>
      <div class="verification-queue-list">
        ${needs
          .slice(0, 8)
          .map(
            (need) => `
          <article class="queue-row verification-queue-item">
            <div class="verification-queue-item__body">
              <div class="verification-queue-item__top">
                <p class="verification-queue-item__title">${escapeHtml(need.title)}</p>
                <span class="status-badge">${escapeHtml(governmentNeedStatusLabel(need.status))}</span>
              </div>
              <p class="verification-queue-item__meta">${escapeHtml(need.location ?? "—")} · ${escapeHtml(need.urgency ?? "routine")}</p>
            </div>
          </article>`
          )
          .join("")}
      </div>
    </section>`;
  applyIcons(mount);
}
