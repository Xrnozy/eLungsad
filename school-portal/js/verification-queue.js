/**
 * School portal — live verification queue (Phase 06).
 */
import {
  affirmSubmission,
  canUseLiveSchoolVerification,
  formatRecordDate,
  getSchoolReviewTracking,
  getSchoolSubmissionDetail,
  listSchoolVerificationQueue,
  returnForCorrection,
  reviewDeadlineSummary,
  statusBadgeClass,
  statusLabel,
  visibilityLabel,
} from "../../shared/js/school-verification-service.js";
import { Role } from "../../shared/js/permissions.js";
import { getClient } from "../../shared/js/supabase-client.js";
import { toDateOnlyIso, getNow } from "../../shared/js/sim-clock.js";
import { showToast } from "../../shared/js/ui.js";
import { applyIcons } from "../../shared/js/icons.js";

const SCHOOL_PORTAL = "/school-portal/";
const PAGE_SIZE = 5;

/** @type {string | null} */
let selectedQueueId = null;
/** @type {string | null} */
let selectedSubmissionId = null;
/** @type {boolean} */
let busy = false;
/** @type {boolean} */
let viewerIsResearchOffice = false;
let currentPage = 1;

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

function paginationHtml(page, totalPages, totalItems) {
  if (totalPages <= 1) return "";
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1)
    .map((value) => `<button type="button" class="portal-pagination__page${value === page ? " portal-pagination__page--active" : ""}" data-verification-page="${value}" aria-label="Go to verification page ${value}" ${value === page ? 'aria-current="page"' : ""}>${value}</button>`)
    .join("");
  return `
    <nav class="portal-pagination" aria-label="Verification queue pages">
      <span class="portal-pagination__summary">${totalItems} submissions</span>
      <div class="portal-pagination__controls">
        <button type="button" class="portal-pagination__arrow" data-verification-page="${page - 1}" aria-label="Previous page" ${page === 1 ? "disabled" : ""}>&lsaquo;</button>
        <div class="portal-pagination__numbers">${pages}</div>
        <button type="button" class="portal-pagination__arrow" data-verification-page="${page + 1}" aria-label="Next page" ${page === totalPages ? "disabled" : ""}>&rsaquo;</button>
      </div>
      <label class="portal-pagination__jump">Page
        <input type="number" min="1" max="${totalPages}" value="${page}" data-verification-page-input aria-label="Type verification page number">
        <span>of ${totalPages}</span>
      </label>
    </nav>`;
}

/**
 * @param {{ display_name?: string | null, email?: string | null } | null | undefined} profile
 * @returns {string}
 */
function resolveProfileName(profile) {
  if (!profile) return "—";
  const name = profile.display_name?.trim();
  if (name) return name;
  const email = profile.email?.trim();
  if (email) return email.split("@")[0];
  return "—";
}

/**
 * @param {string} action
 * @returns {string}
 */
function formatActivityAction(action) {
  return action.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * @param {string} action
 * @returns {string}
 */
function activityIconName(action) {
  if (action.includes("co_author") || action.includes("invite")) return "authors";
  if (action.includes("submit") || action.includes("verification")) return "submit";
  if (action.includes("return") || action.includes("correction")) return "alertTriangle";
  return "history";
}

/**
 * @param {Object | null | undefined} tracking
 * @param {{ daysRemaining: number | null, isOverdue: boolean }} summary
 * @returns {string}
 */
function renderDeadlineChip(tracking, summary) {
  if (!tracking?.deadline_at) {
    return `<span class="verification-meta__value">—</span>`;
  }

  let tone = "ok";
  let hint = "";
  if (summary.daysRemaining !== null) {
    if (summary.isOverdue) {
      tone = "danger";
      hint = `${Math.abs(summary.daysRemaining)} day${Math.abs(summary.daysRemaining) === 1 ? "" : "s"} overdue`;
    } else if (summary.daysRemaining === 0) {
      tone = "warn";
      hint = "Due today";
    } else if (summary.daysRemaining <= 3) {
      tone = "warn";
      hint = `${summary.daysRemaining} day${summary.daysRemaining === 1 ? "" : "s"} left`;
    } else {
      hint = `${summary.daysRemaining} days left`;
    }
  }

  return `<span class="deadline-chip deadline-chip--${tone}">
    <span class="deadline-chip__date">${escapeHtml(tracking.deadline_at)}</span>
    ${hint ? `<span class="deadline-chip__hint">${escapeHtml(hint)}</span>` : ""}
  </span>`;
}

/**
 * @param {string} label
 * @param {string} value
 * @param {{ wide?: boolean }} [opts]
 * @returns {string}
 */
function renderMetaItem(label, value, opts = {}) {
  return `<div class="verification-meta__item${opts.wide ? " verification-meta__item--wide" : ""}">
    <dt class="verification-meta__term">${escapeHtml(label)}</dt>
    <dd class="verification-meta__value">${value}</dd>
  </div>`;
}

/**
 * @param {HTMLElement} root
 * @param {{ demo: boolean }} guard
 */
export async function initVerificationQueue(root, guard) {
  const panel = root.querySelector('[data-module-panel="verification"]');
  if (!panel) return;

  if (guard.demo || !(await canUseLiveSchoolVerification())) {
    return;
  }

  viewerIsResearchOffice = guard.session?.role === Role.RESEARCH_OFFICE;
  panel.addEventListener("click", handlePanelClick);
  await refreshVerificationQueue(root);
}

/**
 * @param {HTMLElement} root
 */
export async function refreshVerificationQueue(root) {
  const panel = root.querySelector('[data-module-panel="verification"]');
  const mount = panel?.querySelector("[data-verification-live]");
  if (!mount) return;

  mount.innerHTML = `<p class="text-body-soft">Loading verification queue…</p>`;

  const items = await listSchoolVerificationQueue();
  if (!items.length) {
    selectedQueueId = null;
    selectedSubmissionId = null;
    mount.innerHTML = `
      <div class="empty-state verification-empty">
        <p class="empty-state__title">No pending verifications</p>
        <p class="empty-state__text">Student submissions awaiting institutional review will appear here.</p>
      </div>`;
    return;
  }

  const totalPages = Math.ceil(items.length / PAGE_SIZE);
  currentPage = Math.min(Math.max(1, currentPage), totalPages);
  let visibleItems = items.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  if (!selectedQueueId || !visibleItems.some((q) => q.id === selectedQueueId)) {
    selectedQueueId = visibleItems[0].id;
    selectedSubmissionId = visibleItems[0].submission?.id ?? null;
  }

  const studentNames = await loadStudentNameMap(items);

  mount.innerHTML = `
    <div class="verification-queue-banner" role="note">
      <span class="verification-queue-banner__icon" data-icon="shield" aria-hidden="true"></span>
      <p class="verification-queue-banner__text">
        Verify student enrollment and research record before compliance review.
        Use <strong>Return for correction</strong> when the submission needs student revisions.
      </p>
    </div>
    <div class="portal-workspace portal-workspace--split verification-workspace">
      <section class="verification-queue-panel" aria-label="Verification queue">
        <header class="verification-queue-panel__header">
          <h2 class="verification-queue-panel__title">Verification queue</h2>
          <span class="verification-queue__count">${items.length} active</span>
        </header>
        <div class="verification-queue-list" data-verification-list>
          ${visibleItems.map((item) => renderQueueRow(item, studentNames)).join("")}
          ${paginationHtml(currentPage, totalPages, items.length)}
        </div>
      </section>
      <aside class="research-panel research-panel--detail verification-detail" data-verification-detail aria-live="polite">
        <p class="text-body-soft">Loading submission…</p>
      </aside>
    </div>`;

  applyIcons(mount);
  bindPagination(root, mount, totalPages);
  await renderDetailPanel(root);
}

function bindPagination(root, mount, totalPages) {
  mount.querySelectorAll("[data-verification-page]").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.disabled) return;
      currentPage = Math.min(Math.max(1, Number(button.dataset.verificationPage) || 1), totalPages);
      selectedQueueId = null;
      selectedSubmissionId = null;
      void refreshVerificationQueue(root);
    });
  });
  mount.querySelector("[data-verification-page-input]")?.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    currentPage = Math.min(Math.max(1, Number(event.currentTarget.value) || 1), totalPages);
    selectedQueueId = null;
    selectedSubmissionId = null;
    void refreshVerificationQueue(root);
  });
}

/**
 * @param {import("../../shared/js/data-service.js").QueueRecord[]} items
 * @returns {Promise<Map<string, string>>}
 */
async function loadStudentNameMap(items) {
  const ids = [...new Set(items.map((item) => item.submission?.student_id).filter(Boolean))];
  if (!ids.length) return new Map();

  try {
    const client = await getClient(SCHOOL_PORTAL);
    const { data } = await client.from("profiles").select("id, display_name, email").in("id", ids);
    const map = new Map();
    for (const profile of data ?? []) {
      map.set(profile.id, resolveProfileName(profile));
    }
    return map;
  } catch {
    return new Map();
  }
}

/**
 * @param {string} status
 * @returns {string}
 */
function queueItemStatusLabel(status) {
  if (status === "school_review") {
    return viewerIsResearchOffice ? "Adviser review" : "Your review";
  }
  return statusLabel(status);
}

/**
 * @param {string | undefined} field
 * @param {string | undefined} studentName
 * @returns {string}
 */
function renderQueueMeta(field, studentName) {
  const parts = [];
  if (studentName && studentName !== "—") parts.push(studentName);
  if (field && field !== "—") parts.push(field);
  return parts.join(" · ");
}

/**
 * @param {import("../../shared/js/data-service.js").QueueRecord} item
 * @param {Map<string, string>} studentNames
 */
function renderQueueRow(item, studentNames) {
  const sub = item.submission;
  const selected = item.id === selectedQueueId;
  const title = sub?.title ?? "Untitled submission";
  const field = sub?.field_of_study ?? "—";
  const status = sub?.status ?? "school_review";
  const studentName = sub?.student_id ? studentNames.get(sub.student_id) : undefined;
  const meta = renderQueueMeta(field, studentName);
  const tracking = getSchoolReviewTracking(sub?.metadata);
  const deadlineSummary = reviewDeadlineSummary(tracking, toDateOnlyIso(getNow()));
  const deadlineChip = tracking?.deadline_at ? renderDeadlineChip(tracking, deadlineSummary) : "";

  return `
    <button
      type="button"
      class="queue-row queue-row--selectable verification-queue-item${selected ? " queue-row--selected" : ""}"
      data-verification-select="${item.id}"
      data-submission-id="${sub?.id ?? ""}"
      aria-pressed="${selected}"
    >
      <div class="verification-queue-item__body">
        <div class="verification-queue-item__top">
          <p class="verification-queue-item__title">${escapeHtml(title)}</p>
          <span class="status-badge ${statusBadgeClass(status)} verification-queue-item__badge">${escapeHtml(queueItemStatusLabel(status))}</span>
        </div>
        ${meta ? `<p class="verification-queue-item__meta">${escapeHtml(meta)}</p>` : ""}
        ${deadlineChip ? `<div class="verification-queue-item__footer">${deadlineChip}</div>` : ""}
      </div>
    </button>`;
}

/**
 * @param {HTMLElement} root
 */
async function renderDetailPanel(root) {
  const detailEl = root.querySelector("[data-verification-detail]");
  if (!detailEl || !selectedSubmissionId) {
    if (detailEl) {
      detailEl.innerHTML = `<p class="text-body-soft">Select a submission from the queue.</p>`;
    }
    return;
  }

  const detail = await getSchoolSubmissionDetail(selectedSubmissionId);
  if (!detail?.submission) {
    detailEl.innerHTML = `<p class="text-body-soft">Could not load submission details.</p>`;
    return;
  }

  const { submission, versions, coAuthors, student, adviser, activity } = detail;
  const pendingCoAuthors = coAuthors.filter((c) => c.status === "pending").length;
  const latestVersion = versions[0];
  const tracking = getSchoolReviewTracking(submission.metadata);
  const deadlineSummary = reviewDeadlineSummary(tracking, toDateOnlyIso(getNow()));
  const studentName = resolveProfileName(student);
  const adviserName = resolveProfileName(adviser);
  const authorList = coAuthors.length
    ? coAuthors
        .map((c) => `${c.display_name || c.email?.split("@")[0] || "Co-author"}${c.status === "pending" ? " (pending)" : ""}`)
        .join(", ")
    : studentName;

  detailEl.innerHTML = `
    <header class="verification-detail__header">
      <p class="verification-detail__eyebrow">Selected submission</p>
      <div class="verification-detail__title-row">
        <h2 class="verification-detail__title">${escapeHtml(submission.title)}</h2>
        <span class="status-badge ${statusBadgeClass(submission.status)}">${escapeHtml(statusLabel(submission.status))}</span>
      </div>
      <p class="verification-detail__abstract">${escapeHtml(submission.abstract ?? "No abstract provided.")}</p>
    </header>
    <div class="verification-detail__body">
      <dl class="verification-meta">
        ${renderMetaItem("Student", escapeHtml(studentName))}
        ${renderMetaItem("Field of study", escapeHtml(submission.field_of_study ?? "—"))}
        ${renderMetaItem("Authors", escapeHtml(authorList), { wide: true })}
        ${renderMetaItem("Visibility", escapeHtml(visibilityLabel(submission.visibility)))}
        ${renderMetaItem("Submitted", escapeHtml(formatRecordDate(submission.submitted_at)))}
        ${renderMetaItem("Review deadline", renderDeadlineChip(tracking, deadlineSummary))}
        ${renderMetaItem(
          "Latest version",
          latestVersion ? `v${latestVersion.version_number}` : "No file uploaded"
        )}
      </dl>
      ${
        pendingCoAuthors
          ? `<div class="info-card info-card--notice" role="status">
              <span class="info-card__icon" data-icon="authors" aria-hidden="true"></span>
              <div class="info-card__content">
                <p class="info-card__label">Co-author confirmations pending</p>
                <p class="info-card__text">${pendingCoAuthors} confirmation${
                  pendingCoAuthors === 1 ? "" : "s"
                } still pending. You may still affirm or return this record.</p>
              </div>
            </div>`
          : ""
      }
      <div class="info-card">
        <span class="info-card__icon" data-icon="profile" aria-hidden="true"></span>
        <div class="info-card__content">
          <p class="info-card__label">Adviser</p>
          <p class="info-card__text">${escapeHtml(adviserName === "—" ? "Not assigned" : adviserName)}</p>
        </div>
      </div>
      <div class="verification-detail__actions">
        <button type="button" class="button-primary" data-verification-affirm ${busy ? "disabled" : ""}>
          Affirm submission
        </button>
        <button type="button" class="button-ghost" data-verification-return ${busy ? "disabled" : ""}>
          Return for correction
        </button>
      </div>
      ${
        activity.length
          ? `<section class="verification-timeline" aria-label="Submission activity">
              <h3 class="verification-timeline__heading">Activity</h3>
              <ol class="verification-timeline__list">
                ${activity
                  .map(
                    (row) => `
                  <li class="verification-timeline__item">
                    <span class="verification-timeline__icon" data-icon="${activityIconName(row.action)}" aria-hidden="true"></span>
                    <div class="verification-timeline__content">
                      <p class="verification-timeline__title">${escapeHtml(formatActivityAction(row.action))}</p>
                      <time class="verification-timeline__time" datetime="${escapeHtml(row.created_at ?? "")}">${escapeHtml(formatRecordDate(row.created_at))}</time>
                    </div>
                  </li>`
                  )
                  .join("")}
              </ol>
            </section>`
          : ""
      }
    </div>`;

  applyIcons(detailEl);
}

/**
 * @param {MouseEvent} e
 */
async function handlePanelClick(e) {
  const root = document.getElementById("portal-root");
  if (!root) return;

  const selectBtn = e.target.closest("[data-verification-select]");
  if (selectBtn) {
    selectedQueueId = selectBtn.dataset.verificationSelect;
    selectedSubmissionId = selectBtn.dataset.submissionId || null;
    root.querySelectorAll("[data-verification-select]").forEach((btn) => {
      const active = btn === selectBtn;
      btn.classList.toggle("queue-row--selected", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    await renderDetailPanel(root);
    return;
  }

  if (busy) return;

  if (e.target.closest("[data-verification-affirm]")) {
    if (!selectedQueueId || !selectedSubmissionId) return;
    busy = true;
    try {
      const { status } = await affirmSubmission({
        queueId: selectedQueueId,
        submissionId: selectedSubmissionId,
      });
      showToast(`Submission affirmed — now ${statusLabel(status)}.`);
      await refreshVerificationQueue(root);
    } catch (err) {
      showToast(err.message || "Could not affirm submission.");
    } finally {
      busy = false;
    }
    return;
  }

  if (e.target.closest("[data-verification-return]")) {
    if (!selectedQueueId || !selectedSubmissionId) return;
    openReturnDialog(root);
  }
}

/**
 * @param {HTMLElement} root
 */
function openReturnDialog(root) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay modal-overlay--open verification-return-dialog";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-labelledby", "verification-return-title");

  overlay.innerHTML = `
    <div class="confirmation-modal verification-return-dialog__panel">
      <h2 id="verification-return-title" class="confirmation-modal__title">Return for correction</h2>
      <p class="verification-return-dialog__hint">Describe what the student must fix. They will be notified on mobile.</p>
      <label class="verification-return-dialog__label" for="verification-return-comment">Correction notes</label>
      <textarea
        id="verification-return-comment"
        class="verification-return-dialog__textarea"
        rows="4"
        placeholder="e.g. Update the IP declaration to include co-inventor confirmation."
      ></textarea>
      <p class="verification-return-dialog__error hidden" data-return-error role="alert"></p>
      <div class="confirmation-modal__actions">
        <button type="button" class="button-secondary" data-return-cancel>Cancel</button>
        <button type="button" class="button-primary" data-return-submit>Send to student</button>
      </div>
    </div>`;

  const close = () => overlay.remove();

  overlay.addEventListener("click", (ev) => {
    if (ev.target === overlay) close();
  });
  overlay.querySelector("[data-return-cancel]")?.addEventListener("click", close);
  overlay.querySelector("[data-return-submit]")?.addEventListener("click", async () => {
    const comment = overlay.querySelector("#verification-return-comment")?.value ?? "";
    const errorEl = overlay.querySelector("[data-return-error]");
    const { validateCorrectionComment } = await import("../../shared/js/school-verification-logic.js");
    const validationError = validateCorrectionComment(comment);
    if (validationError) {
      if (errorEl) {
        errorEl.textContent = validationError;
        errorEl.classList.remove("hidden");
      }
      return;
    }

    busy = true;
    try {
      const { status } = await returnForCorrection({
        queueId: selectedQueueId,
        submissionId: selectedSubmissionId,
        comment,
      });
      close();
      showToast(`Returned to student — ${statusLabel(status)}.`);
      await refreshVerificationQueue(root);
    } catch (err) {
      if (errorEl) {
        errorEl.textContent = err.message || "Could not return submission.";
        errorEl.classList.remove("hidden");
      }
    } finally {
      busy = false;
    }
  });

  document.body.appendChild(overlay);
  overlay.querySelector("#verification-return-comment")?.focus();
}

/**
 * Switch sidebar to verification module (dashboard CTA).
 * @param {HTMLElement} root
 */
export function openVerificationModule(root) {
  const navItem = root.querySelector('.sidebar-nav-item[data-module="verification"]');
  navItem?.click();
}
