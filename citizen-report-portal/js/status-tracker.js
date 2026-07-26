/**
 * Citizen report portal — status tracker (Phase 08).
 */
import {
  canUseLiveCitizenReports,
  citizenReportStatusLabel,
  listMyCitizenReports,
} from "../../shared/js/citizen-report-service.js";
import { applyIcons } from "../../shared/js/icons.js";

const PAGE_SIZE = 5;
let currentReportPage = 1;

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

function reportStatusClass(status) {
  if (status === "rejected") return " citizen-report-status--rejected";
  if (status === "converted_to_need") return " citizen-report-status--converted";
  if (status === "validated") return " citizen-report-status--validated";
  if (status === "under_review") return " citizen-report-status--review";
  return " citizen-report-status--submitted";
}

function reportPaginationHtml(page, totalPages, totalItems) {
  if (totalPages <= 1) return "";
  const pages = [];
  for (let value = 1; value <= totalPages; value += 1) {
    if (totalPages <= 5 || value === 1 || value === totalPages || Math.abs(value - page) <= 1) {
      pages.push(`<button type="button" class="portal-pagination__page${value === page ? " portal-pagination__page--active" : ""}" data-citizen-report-page="${value}" aria-label="Go to report page ${value}" ${value === page ? 'aria-current="page"' : ""}>${value}</button>`);
    } else if (pages[pages.length - 1] !== '<span class="portal-pagination__ellipsis">&hellip;</span>') {
      pages.push('<span class="portal-pagination__ellipsis">&hellip;</span>');
    }
  }
  return `
    <nav class="portal-pagination" aria-label="Report status pages">
      <span class="portal-pagination__summary">${totalItems} reports</span>
      <div class="portal-pagination__controls">
        <button type="button" class="portal-pagination__arrow" data-citizen-report-page="${page - 1}" aria-label="Previous page" ${page === 1 ? "disabled" : ""}>&lsaquo;</button>
        <div class="portal-pagination__numbers">${pages.join("")}</div>
        <button type="button" class="portal-pagination__arrow" data-citizen-report-page="${page + 1}" aria-label="Next page" ${page === totalPages ? "disabled" : ""}>&rsaquo;</button>
      </div>
      <label class="portal-pagination__jump">Page
        <input type="number" min="1" max="${totalPages}" value="${page}" data-citizen-report-page-input aria-label="Type report page number">
        <span>of ${totalPages}</span>
      </label>
    </nav>`;
}

/**
 * @param {HTMLElement} root
 * @param {{ demo: boolean }} guard
 */
export async function initStatusTracker(root, guard) {
  if (guard.demo) return;
  root.addEventListener("citizen-reports-changed", () => {
    currentReportPage = 1;
    void refreshStatusTracker(root);
  });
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

  const totalPages = Math.ceil(reports.length / PAGE_SIZE);
  currentReportPage = Math.min(Math.max(1, currentReportPage), totalPages);
  const visibleReports = reports.slice((currentReportPage - 1) * PAGE_SIZE, currentReportPage * PAGE_SIZE);

  mount.innerHTML = `
    <section class="citizen-reports-panel">
      <header class="citizen-reports-panel__header">
        <div>
          <h2 class="citizen-reports-panel__title">Your reports</h2>
          <p class="citizen-reports-panel__subtitle">Follow validation and matching progress</p>
        </div>
        <span class="citizen-reports-panel__count">${reports.length} ${reports.length === 1 ? "report" : "reports"}</span>
      </header>
      <div class="citizen-reports-list">
        ${visibleReports
          .map(
            (report) => `
          <article class="citizen-report-status-card">
            <div class="citizen-report-status-card__body">
              <div class="citizen-report-status-card__top">
                <h3 class="citizen-report-status-card__title">${escapeHtml(report.title)}</h3>
                <span class="citizen-report-status${reportStatusClass(report.status)}">${escapeHtml(citizenReportStatusLabel(report.status))}</span>
              </div>
              <p class="verification-queue-item__meta">${escapeHtml(report.location ?? "Location not specified")} · ${formatDate(report.created_at)}</p>
              <p class="citizen-report-status-card__description">${escapeHtml(report.description)}</p>
              ${
                report.status === "converted_to_need"
                  ? `<p class="citizen-report-status-card__outcome">Converted to an open government need for research matching.</p>`
                  : ""
              }
            </div>
          </article>`
          )
          .join("")}
        ${reportPaginationHtml(currentReportPage, totalPages, reports.length)}
      </div>
    </section>`;
  applyIcons(mount);

  mount.querySelectorAll("[data-citizen-report-page]").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.disabled) return;
      currentReportPage = Number(button.dataset.citizenReportPage) || 1;
      void refreshStatusTracker(root);
    });
  });
  mount.querySelector("[data-citizen-report-page-input]")?.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    const input = event.currentTarget;
    currentReportPage = Math.min(Math.max(1, Number(input.value) || 1), totalPages);
    void refreshStatusTracker(root);
  });
}
