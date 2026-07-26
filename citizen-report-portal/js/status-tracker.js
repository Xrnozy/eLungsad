/**
 * Citizen report portal — status tracker (Phase 08).
 */
import {
  canUseLiveCitizenReports,
  citizenReportStatusLabel,
  listMyCitizenReports,
} from "../../shared/js/citizen-report-service.js";
import { applyIcons } from "../../shared/js/icons.js";

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/**
 * @param {HTMLElement} root
 * @param {{ demo: boolean }} guard
 */
export async function initStatusTracker(root, guard) {
  if (guard.demo) return;
  root.addEventListener("citizen-reports-changed", () => refreshStatusTracker(root));
  await refreshStatusTracker(root);
}

/**
 * @param {HTMLElement} root
 */
export async function refreshStatusTracker(root) {
  const mount = root.querySelector("[data-citizen-status-live]");
  if (!mount) return;

  if (!(await canUseLiveCitizenReports())) {
    mount.innerHTML = `
      <div class="alert-banner alert-banner--info">
        <div class="alert-banner__content">Sign in to view your submitted reports.</div>
      </div>`;
    return;
  }

  mount.innerHTML = `<p class="text-body-soft">Loading your reports…</p>`;
  const reports = await listMyCitizenReports();

  if (!reports.length) {
    mount.innerHTML = `
      <div class="empty-state">
        <div class="empty-state__icon" data-icon="empty"></div>
        <p class="empty-state__title">No reports submitted</p>
        <p class="empty-state__text">Submitted problems appear here with validation status from authorized government users.</p>
      </div>`;
    applyIcons(mount);
    return;
  }

  mount.innerHTML = `
    <div class="review-queue">
      <div class="review-queue__header"><h2 class="review-queue__title">Your reports</h2></div>
      <div class="verification-queue-list">
        ${reports
          .map(
            (report) => `
          <article class="queue-row verification-queue-item">
            <div class="verification-queue-item__body">
              <div class="verification-queue-item__top">
                <p class="verification-queue-item__title">${escapeHtml(report.title)}</p>
                <span class="status-badge">${escapeHtml(citizenReportStatusLabel(report.status))}</span>
              </div>
              <p class="verification-queue-item__meta">${escapeHtml(report.location ?? "Location not specified")} · ${formatDate(report.created_at)}</p>
              <p class="text-body-soft" style="font-size:var(--text-caption);margin-top:8px">${escapeHtml(report.description)}</p>
              ${
                report.status === "converted_to_need"
                  ? `<p class="text-body-soft mt-sm" style="font-size:var(--text-caption)">Converted to an open government need for research matching.</p>`
                  : ""
              }
            </div>
          </article>`
          )
          .join("")}
      </div>
    </div>`;
  applyIcons(mount);
}
