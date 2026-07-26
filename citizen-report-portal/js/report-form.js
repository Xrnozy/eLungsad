/**
 * Citizen report portal — submit form (Phase 08).
 */
import {
  canUseLiveCitizenReports,
  submitCitizenReport,
} from "../../shared/js/citizen-report-service.js";
import { showToast } from "../../shared/js/ui.js";

/** @type {boolean} */
let busy = false;

/**
 * @param {HTMLElement} root
 * @param {{ demo: boolean }} guard
 */
export async function initReportForm(root, guard) {
  const panel = root.querySelector('[data-module-panel="report"]');
  if (!panel || guard.demo) return;

  const form = panel.querySelector("[data-citizen-report-form]");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!(await canUseLiveCitizenReports())) {
      showToast("Sign in to submit a report.");
      return;
    }

    const title = /** @type {HTMLInputElement} */ (form.querySelector("#report-title"))?.value;
    const location = /** @type {HTMLInputElement} */ (form.querySelector("#report-location"))?.value;
    const description = /** @type {HTMLTextAreaElement} */ (
      form.querySelector("#report-description")
    )?.value;

    busy = true;
    const submitBtn = form.querySelector("[data-citizen-submit]");
    if (submitBtn) submitBtn.setAttribute("disabled", "true");

    try {
      await submitCitizenReport({ title, description, location });
      showToast("Report submitted — track status in Track status.");
      form.reset();
      root.dispatchEvent(new CustomEvent("citizen-reports-changed"));
      root.querySelector('.sidebar-nav-item[data-module="status"]')?.click();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not submit report.");
    } finally {
      busy = false;
      submitBtn?.removeAttribute("disabled");
    }
  });
}
