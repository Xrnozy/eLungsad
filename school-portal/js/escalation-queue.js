/**
 * School portal — live escalation queue with school-head actions.
 */
import {
  affirmSubmission,
  allowIndependentTrack,
  assignAlternativeReviewer,
  canUseLiveSchoolVerification,
  formatRecordDate,
  getSchoolReviewTracking,
  getSchoolSubmissionDetail,
  listSchoolEscalationQueue,
  recordSchoolRejection,
  returnForCorrection,
  reviewDeadlineSummary,
  statusBadgeClass,
  statusLabel,
} from "../../shared/js/school-verification-service.js";
import { Role } from "../../shared/js/permissions.js";
import { toDateOnlyIso, getNow } from "../../shared/js/sim-clock.js";
import { showToast } from "../../shared/js/ui.js";
import { applyIcons } from "../../shared/js/icons.js";

const PAGE_SIZE = 5;

/** @type {string | null} */
let selectedQueueId = null;
/** @type {string | null} */
let selectedSubmissionId = null;
/** @type {boolean} */
let busy = false;
let currentPage = 1;

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

function paginationHtml(page, totalPages, totalItems) {
  if (totalPages <= 1) return "";
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1)
    .map((value) => `<button type="button" class="portal-pagination__page${value === page ? " portal-pagination__page--active" : ""}" data-escalation-page="${value}" aria-label="Go to escalation page ${value}" ${value === page ? 'aria-current="page"' : ""}>${value}</button>`)
    .join("");
  return `
    <nav class="portal-pagination" aria-label="Escalation queue pages">
      <span class="portal-pagination__summary">${totalItems} submissions</span>
      <div class="portal-pagination__controls">
        <button type="button" class="portal-pagination__arrow" data-escalation-page="${page - 1}" aria-label="Previous page" ${page === 1 ? "disabled" : ""}>&lsaquo;</button>
        <div class="portal-pagination__numbers">${pages}</div>
        <button type="button" class="portal-pagination__arrow" data-escalation-page="${page + 1}" aria-label="Next page" ${page === totalPages ? "disabled" : ""}>&rsaquo;</button>
      </div>
      <label class="portal-pagination__jump">Page
        <input type="number" min="1" max="${totalPages}" value="${page}" data-escalation-page-input aria-label="Type escalation page number">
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
 * @returns {string}
 */
function renderMetaItem(label, value) {
  return `<div class="verification-meta__item">
    <dt class="verification-meta__term">${escapeHtml(label)}</dt>
    <dd class="verification-meta__value">${value}</dd>
  </div>`;
}

/**
 * @param {HTMLElement} root
 * @param {{ demo: boolean }} guard
 */
export async function initEscalationQueue(root, guard) {
  const panel = root.querySelector('[data-module-panel="escalation"]');
  if (!panel) return;

  if (guard.session?.role && guard.session.role !== Role.RESEARCH_OFFICE) return;
  if (guard.demo || !(await canUseLiveSchoolVerification())) return;

  panel.addEventListener("click", handlePanelClick);
  await refreshEscalationQueue(root);
}

/**
 * @param {HTMLElement} root
 */
export async function refreshEscalationQueue(root) {
  const panel = root.querySelector('[data-module-panel="escalation"]');
  const mount = panel?.querySelector("[data-escalation-live]");
  if (!mount) return;

  mount.innerHTML = `<p class="text-body-soft">Loading escalation queue…</p>`;

  const items = await listSchoolEscalationQueue();
  if (!items.length) {
    selectedQueueId = null;
    selectedSubmissionId = null;
    mount.innerHTML = `
      <div class="empty-state verification-empty">
        <p class="empty-state__title">No open escalations</p>
        <p class="empty-state__text">Adviser non-response cases appear here after the 10-day deadline.</p>
      </div>`;
    return;
  }

  const totalPages = Math.ceil(items.length / PAGE_SIZE);
  currentPage = Math.min(Math.max(1, currentPage), totalPages);
  const visibleItems = items.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  if (!selectedQueueId || !visibleItems.some((q) => q.id === selectedQueueId)) {
    selectedQueueId = visibleItems[0].id;
    selectedSubmissionId = visibleItems[0].submission?.id ?? null;
  }

  mount.innerHTML = `
    <div class="verification-queue-banner verification-queue-banner--warning" role="note">
      <span class="verification-queue-banner__icon" data-icon="alertTriangle" aria-hidden="true"></span>
      <p class="verification-queue-banner__text">
        Escalated submissions need a research office decision: affirm, reassign, return, reject, or allow independent track.
      </p>
    </div>
    <div class="portal-workspace portal-workspace--split verification-workspace">
      <section class="verification-queue-panel" aria-label="Escalation queue">
        <header class="verification-queue-panel__header">
          <h2 class="verification-queue-panel__title">Escalation queue</h2>
          <span class="verification-queue__count verification-queue__count--danger">${items.length} open</span>
        </header>
        <div class="verification-queue-list" data-escalation-list>
          ${visibleItems.map((item) => renderQueueRow(item)).join("")}
          ${paginationHtml(currentPage, totalPages, items.length)}
        </div>
      </section>
      <aside class="research-panel research-panel--detail verification-detail" data-escalation-detail aria-live="polite">
        <p class="text-body-soft">Loading…</p>
      </aside>
    </div>`;

  applyIcons(mount);
  bindPagination(root, mount, totalPages);
  await renderDetailPanel(root);
}

function bindPagination(root, mount, totalPages) {
  mount.querySelectorAll("[data-escalation-page]").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.disabled) return;
      currentPage = Math.min(Math.max(1, Number(button.dataset.escalationPage) || 1), totalPages);
      selectedQueueId = null;
      selectedSubmissionId = null;
      void refreshEscalationQueue(root);
    });
  });
  mount.querySelector("[data-escalation-page-input]")?.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    currentPage = Math.min(Math.max(1, Number(event.currentTarget.value) || 1), totalPages);
    selectedQueueId = null;
    selectedSubmissionId = null;
    void refreshEscalationQueue(root);
  });
}

/**
 * @param {import("../../shared/js/data-service.js").QueueRecord} item
 */
function renderQueueRow(item) {
  const sub = item.submission;
  const selected = item.id === selectedQueueId;
  const tracking = getSchoolReviewTracking(sub?.metadata);
  const reason = item.metadata?.reason ?? tracking?.escalated_at ? "Adviser non-response" : "Escalated";
  const deadlineSummary = reviewDeadlineSummary(tracking, toDateOnlyIso(getNow()));
  const deadlineChip = tracking?.deadline_at ? renderDeadlineChip(tracking, deadlineSummary) : "";

  return `
    <button
      type="button"
      class="queue-row queue-row--selectable queue-row--escalated verification-queue-item${selected ? " queue-row--selected" : ""}"
      data-escalation-select="${item.id}"
      data-submission-id="${sub?.id ?? ""}"
      aria-pressed="${selected}"
    >
      <div class="verification-queue-item__body">
        <div class="verification-queue-item__top">
          <p class="verification-queue-item__title">${escapeHtml(sub?.title ?? "Untitled")}</p>
          <span class="status-badge status-badge--danger verification-queue-item__badge">Escalated</span>
        </div>
        <p class="verification-queue-item__meta">${escapeHtml(reason)}</p>
        ${deadlineChip ? `<div class="verification-queue-item__footer">${deadlineChip}</div>` : ""}
      </div>
    </button>`;
}

/**
 * @param {HTMLElement} root
 */
async function renderDetailPanel(root) {
  const detailEl = root.querySelector("[data-escalation-detail]");
  if (!detailEl || !selectedSubmissionId) {
    if (detailEl) detailEl.innerHTML = `<p class="text-body-soft">Select an escalated submission.</p>`;
    return;
  }

  const detail = await getSchoolSubmissionDetail(selectedSubmissionId);
  if (!detail?.submission) {
    detailEl.innerHTML = `<p class="text-body-soft">Could not load submission.</p>`;
    return;
  }

  const { submission, student, adviser } = detail;
  const tracking = getSchoolReviewTracking(submission.metadata);
  const simIso = toDateOnlyIso(getNow());
  const summary = reviewDeadlineSummary(tracking, simIso);

  detailEl.innerHTML = `
    <header class="verification-detail__header">
      <p class="verification-detail__eyebrow">Escalated submission</p>
      <div class="verification-detail__title-row">
        <h2 class="verification-detail__title">${escapeHtml(submission.title)}</h2>
        <span class="status-badge status-badge--danger">Escalated</span>
      </div>
      <p class="verification-detail__abstract">${escapeHtml(submission.abstract ?? "No abstract provided.")}</p>
    </header>
    <div class="verification-detail__body">
      <dl class="verification-meta">
        ${renderMetaItem("Student", escapeHtml(resolveProfileName(student)))}
        ${renderMetaItem("Original adviser", escapeHtml(resolveProfileName(adviser)))}
        ${renderMetaItem("Review deadline", renderDeadlineChip(tracking, summary))}
        ${renderMetaItem("Escalated", escapeHtml(tracking?.escalated_at ?? "—"))}
      </dl>
      <div class="info-card info-card--notice" role="status">
        <span class="info-card__icon" data-icon="alertTriangle" aria-hidden="true"></span>
        <div class="info-card__content">
          <p class="info-card__label">Escalation status</p>
          <p class="info-card__text">Level: ${escapeHtml(tracking?.escalation_level ?? "school_head")} · ${summary.daysElapsed} days since review start</p>
        </div>
      </div>
      <div class="escalation-actions">
        <button type="button" class="button-primary" data-escalation-affirm ${busy ? "disabled" : ""}>Confirm submission</button>
        <button type="button" class="button-secondary" data-escalation-assign ${busy ? "disabled" : ""}>Assign another reviewer</button>
        <button type="button" class="button-ghost" data-escalation-return ${busy ? "disabled" : ""}>Request corrections</button>
        <button type="button" class="button-ghost" data-escalation-reject ${busy ? "disabled" : ""}>Record rejection</button>
        <button type="button" class="button-ghost" data-escalation-independent ${busy ? "disabled" : ""}>Allow independent track</button>
      </div>
    </div>`;

  applyIcons(detailEl);
}

/**
 * @param {MouseEvent} e
 */
async function handlePanelClick(e) {
  const root = document.getElementById("portal-root");
  if (!root) return;

  const selectBtn = e.target.closest("[data-escalation-select]");
  if (selectBtn) {
    selectedQueueId = selectBtn.dataset.escalationSelect;
    selectedSubmissionId = selectBtn.dataset.submissionId || null;
    root.querySelectorAll("[data-escalation-select]").forEach((btn) => {
      const active = btn === selectBtn;
      btn.classList.toggle("queue-row--selected", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    await renderDetailPanel(root);
    return;
  }

  if (busy || !selectedSubmissionId) return;

  if (e.target.closest("[data-escalation-affirm]")) {
    busy = true;
    try {
      const { status } = await affirmSubmission({
        queueId: selectedQueueId,
        submissionId: selectedSubmissionId,
      });
      showToast(`Confirmed — ${statusLabel(status)}.`);
      await refreshEscalationQueue(root);
    } catch (err) {
      showToast(err.message || "Could not confirm.");
    } finally {
      busy = false;
    }
    return;
  }

  if (e.target.closest("[data-escalation-assign]")) {
    busy = true;
    try {
      const detail = await getSchoolSubmissionDetail(selectedSubmissionId);
      await assignAlternativeReviewer({
        queueId: selectedQueueId,
        submissionId: selectedSubmissionId,
        reviewerId: detail?.submission?.adviser_id,
      });
      showToast("Reviewer reassigned — new 10-day deadline started.");
      await refreshEscalationQueue(root);
    } catch (err) {
      showToast(err.message || "Could not assign reviewer.");
    } finally {
      busy = false;
    }
    return;
  }

  if (e.target.closest("[data-escalation-return]")) {
    openCommentDialog(root, "return", "Return for correction", "Describe what the student must fix.");
    return;
  }

  if (e.target.closest("[data-escalation-reject]")) {
    openCommentDialog(root, "reject", "Record justified rejection", "Provide the institutional reason (min. 10 characters).");
    return;
  }

  if (e.target.closest("[data-escalation-independent]")) {
    busy = true;
    try {
      const { status } = await allowIndependentTrack({ submissionId: selectedSubmissionId });
      showToast(`Independent track allowed — ${statusLabel(status)}.`);
      await refreshEscalationQueue(root);
    } catch (err) {
      showToast(err.message || "Could not allow independent track.");
    } finally {
      busy = false;
    }
  }
}

/**
 * @param {HTMLElement} root
 * @param {"return" | "reject"} mode
 * @param {string} title
 * @param {string} hint
 */
function openCommentDialog(root, mode, title, hint) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay modal-overlay--open verification-return-dialog";
  overlay.innerHTML = `
    <div class="confirmation-modal verification-return-dialog__panel">
      <h2 class="confirmation-modal__title">${escapeHtml(title)}</h2>
      <p class="verification-return-dialog__hint">${escapeHtml(hint)}</p>
      <textarea class="verification-return-dialog__textarea" rows="4" data-escalation-comment></textarea>
      <p class="verification-return-dialog__error hidden" data-escalation-error role="alert"></p>
      <div class="confirmation-modal__actions">
        <button type="button" class="button-secondary" data-escalation-cancel>Cancel</button>
        <button type="button" class="button-primary" data-escalation-submit>Submit</button>
      </div>
    </div>`;

  const close = () => overlay.remove();
  overlay.addEventListener("click", (ev) => {
    if (ev.target === overlay) close();
  });
  overlay.querySelector("[data-escalation-cancel]")?.addEventListener("click", close);
  overlay.querySelector("[data-escalation-submit]")?.addEventListener("click", async () => {
    const comment = overlay.querySelector("[data-escalation-comment]")?.value ?? "";
    const errorEl = overlay.querySelector("[data-escalation-error]");
    busy = true;
    try {
      if (mode === "return") {
        const { status } = await returnForCorrection({
          queueId: selectedQueueId,
          submissionId: selectedSubmissionId,
          comment,
        });
        close();
        showToast(`Returned — ${statusLabel(status)}.`);
      } else {
        const { status } = await recordSchoolRejection({
          submissionId: selectedSubmissionId,
          reason: comment,
        });
        close();
        showToast(`Recorded rejection — ${statusLabel(status)}.`);
      }
      await refreshEscalationQueue(root);
    } catch (err) {
      if (errorEl) {
        errorEl.textContent = err.message || "Action failed.";
        errorEl.classList.remove("hidden");
      }
    } finally {
      busy = false;
    }
  });

  document.body.appendChild(overlay);
}
