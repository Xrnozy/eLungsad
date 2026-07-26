/**
 * Government portal — citizen report validation (Phase 08).
 */
import {
  canUseLiveGovernmentNeeds,
  convertCitizenReportToNeed,
  listCitizenReportsForReview,
  reviewCitizenReport,
} from "../../shared/js/government-needs-service.js";
import { citizenReportStatusLabel } from "../../shared/js/citizen-report-service.js";
import { openModal, showToast } from "../../shared/js/ui.js";
import { applyIcons } from "../../shared/js/icons.js";

/** @type {string | null} */
let selectedReportId = null;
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
export async function initCitizenValidation(root, guard) {
  const panel = root.querySelector('[data-module-panel="citizen-reports"]');
  if (!panel || guard.demo) return;

  panel.addEventListener("click", handleClick);
  root.addEventListener("government-needs-changed", () => refreshCitizenValidation(root));
  await refreshCitizenValidation(root);
}

/**
 * @param {HTMLElement} root
 */
export async function refreshCitizenValidation(root) {
  const mount = root.querySelector("[data-citizen-validation-live]");
  if (!mount) return;

  if (!(await canUseLiveGovernmentNeeds())) {
    mount.innerHTML = `
      <div class="alert-banner alert-banner--info">
        <div class="alert-banner__content">Sign in as a government user to review citizen reports.</div>
      </div>`;
    return;
  }

  mount.innerHTML = `<p class="text-body-soft">Loading citizen reports…</p>`;
  const reports = await listCitizenReportsForReview();

  if (!reports.length) {
    mount.innerHTML = `
      <div class="empty-state verification-empty">
        <p class="empty-state__title">No pending citizen reports</p>
        <p class="empty-state__text">Community problem reports appear here for validation. This is not emergency dispatch.</p>
      </div>`;
    return;
  }

  if (!selectedReportId || !reports.some((r) => r.id === selectedReportId)) {
    selectedReportId = reports[0].id;
  }

  mount.innerHTML = `
    <div class="portal-workspace portal-workspace--split verification-workspace">
      <section class="verification-queue-panel">
        <header class="verification-queue-panel__header">
          <h2 class="verification-queue-panel__title">Citizen reports</h2>
          <span class="verification-queue__count">${reports.length} pending</span>
        </header>
        <div class="verification-queue-list">
          ${reports
            .map((report) => {
              const selected = report.id === selectedReportId;
              return `
              <button type="button" class="queue-row queue-row--selectable verification-queue-item${selected ? " queue-row--selected" : ""}"
                data-citizen-select="${report.id}" aria-pressed="${selected}">
                <div class="verification-queue-item__body">
                  <div class="verification-queue-item__top">
                    <p class="verification-queue-item__title">${escapeHtml(report.title)}</p>
                    <span class="status-badge">${escapeHtml(citizenReportStatusLabel(report.status))}</span>
                  </div>
                  <p class="verification-queue-item__meta">${escapeHtml(report.location ?? "—")} · ${escapeHtml(report.reporter_email ?? "Anonymous")}</p>
                </div>
              </button>`;
            })
            .join("")}
        </div>
      </section>
      <aside class="research-panel research-panel--detail verification-detail" data-citizen-detail aria-live="polite">
        <p class="text-body-soft">Loading…</p>
      </aside>
    </div>`;

  applyIcons(mount);
  await renderDetail(root, reports);
}

/**
 * @param {HTMLElement} root
 * @param {Object[]} [reports]
 */
async function renderDetail(root, reports) {
  const detail = root.querySelector("[data-citizen-detail]");
  if (!detail) return;

  const items = reports ?? (await listCitizenReportsForReview());
  const report = items.find((r) => r.id === selectedReportId);
  if (!report) {
    detail.innerHTML = `<p class="text-body-soft">Select a report.</p>`;
    return;
  }

  detail.innerHTML = `
    <div class="research-panel__header">
      <p class="research-panel__title">${escapeHtml(report.title)}</p>
      <p class="research-panel__abstract">${escapeHtml(report.description)}</p>
    </div>
    <div class="research-panel__body">
      <p class="text-body-soft"><strong>Location:</strong> ${escapeHtml(report.location ?? "—")}</p>
      <p class="text-body-soft mt-sm"><strong>Reporter:</strong> ${escapeHtml(report.reporter_email ?? "—")}</p>
      <p class="text-body-soft mt-sm"><strong>Status:</strong> ${escapeHtml(citizenReportStatusLabel(report.status))}</p>
      <div class="verification-detail__actions mt-lg">
        ${
          report.status === "submitted"
            ? `<button type="button" class="button-soft" data-citizen-action="under_review">Mark under review</button>`
            : ""
        }
        ${
          ["submitted", "under_review"].includes(report.status)
            ? `<button type="button" class="button-secondary" data-citizen-action="validate">Validate report</button>`
            : ""
        }
        <button type="button" class="button-primary" data-citizen-action="convert">Convert to government need</button>
        <button type="button" class="button-text" data-citizen-action="reject">Reject report</button>
      </div>
      <p class="text-body-soft mt-md" style="font-size:var(--text-caption)">Validated or converted reports enter the national matching pool. Not for emergencies.</p>
    </div>`;
}

/**
 * @param {MouseEvent} e
 */
async function handleClick(e) {
  const target = /** @type {HTMLElement} */ (e.target);
  const selectBtn = target.closest("[data-citizen-select]");
  if (selectBtn) {
    selectedReportId = selectBtn.getAttribute("data-citizen-select");
    await refreshCitizenValidation(
      /** @type {HTMLElement} */ (selectBtn.closest("#portal-root"))
    );
    return;
  }

  const actionBtn = target.closest("[data-citizen-action]");
  if (!actionBtn || busy || !selectedReportId) return;

  const action = actionBtn.getAttribute("data-citizen-action");
  const root = /** @type {HTMLElement} */ (actionBtn.closest("#portal-root"));

  if (action === "reject") {
    openModal({
      title: "Reject citizen report",
      message: "Enter a brief reason (at least 10 characters). This is not emergency dispatch.",
      confirmLabel: "Reject",
      onConfirm: async () => {
        const note = window.prompt("Rejection note for the reporter:");
        if (!note) return;
        busy = true;
        try {
          await reviewCitizenReport({ reportId: selectedReportId, action: "reject", note });
          showToast("Report rejected — citizen notified.");
          root.dispatchEvent(new CustomEvent("government-needs-changed"));
          await refreshCitizenValidation(root);
        } catch (err) {
          showToast(err instanceof Error ? err.message : "Action failed.");
        } finally {
          busy = false;
        }
      },
    });
    return;
  }

  busy = true;
  try {
    if (action === "convert") {
      await convertCitizenReportToNeed({ reportId: selectedReportId });
      showToast("Report converted to an open government need.");
    } else if (action === "validate") {
      await reviewCitizenReport({ reportId: selectedReportId, action: "validate" });
      showToast("Report validated.");
    } else if (action === "under_review") {
      await reviewCitizenReport({ reportId: selectedReportId, action: "under_review" });
      showToast("Marked under review.");
    }
    root.dispatchEvent(new CustomEvent("government-needs-changed"));
    await refreshCitizenValidation(root);
  } catch (err) {
    showToast(err instanceof Error ? err.message : "Action failed.");
  } finally {
    busy = false;
  }
}
