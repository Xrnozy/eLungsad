/**
 * DOST portal — live technical evaluation queue (Phase 07).
 */
import {
  SCORECARD_CRITERIA,
  assignEvaluator,
  canUseLiveDostEvaluation,
  formatRecordDate,
  getDostSubmissionDetail,
  listDostEvaluationQueue,
  markEligible,
  requestEvaluationRevision,
  statusBadgeClass,
  statusLabel,
} from "../../shared/js/dost-evaluation-service.js";
import { Role } from "../../shared/js/permissions.js";
import { getClient } from "../../shared/js/supabase-client.js";
import { showToast } from "../../shared/js/ui.js";
import { applyIcons } from "../../shared/js/icons.js";

const DOST_PORTAL = "/dost-portal/";
const EVALUATOR_ID = "a0000000-0000-4000-8000-000000000005";

/** @type {string | null} */
let selectedQueueId = null;
/** @type {string | null} */
let selectedSubmissionId = null;
/** @type {boolean} */
let busy = false;
/** @type {boolean} */
let viewerIsAdmin = false;

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

/**
 * @param {HTMLElement} root
 * @param {{ demo: boolean, session?: { role?: string } }} guard
 */
export async function initEvaluationQueue(root, guard) {
  const panel = root.querySelector('[data-module-panel="evaluation"]');
  if (!panel) return;

  if (guard.demo || !(await canUseLiveDostEvaluation())) return;

  viewerIsAdmin = guard.session?.role === Role.DOST_ADMIN;
  panel.addEventListener("click", handlePanelClick);
  panel.addEventListener("input", handleScoreInput);
  await refreshEvaluationQueue(root);
}

/**
 * @param {HTMLElement} root
 */
export async function refreshEvaluationQueue(root) {
  const mount = root.querySelector("[data-evaluation-live]");
  if (!mount) return;

  mount.innerHTML = `<p class="text-body-soft">Loading evaluation queue…</p>`;

  const items = await listDostEvaluationQueue();
  if (!items.length) {
    selectedQueueId = null;
    selectedSubmissionId = null;
    mount.innerHTML = `
      <div class="empty-state verification-empty">
        <p class="empty-state__title">No pending evaluations</p>
        <p class="empty-state__text">Submissions that pass screening appear here for technical review.</p>
      </div>`;
    return;
  }

  if (!selectedQueueId || !items.some((q) => q.id === selectedQueueId)) {
    selectedQueueId = items[0].id;
    selectedSubmissionId = items[0].submission?.id ?? items[0].submission_id ?? null;
  }

  const studentNames = await loadStudentNameMap(items);

  mount.innerHTML = `
    <div class="portal-workspace portal-workspace--split verification-workspace">
      <section class="verification-queue-panel" aria-label="Evaluation queue">
        <header class="verification-queue-panel__header">
          <h2 class="verification-queue-panel__title">Technical review</h2>
          <span class="verification-queue__count">${items.length} active</span>
        </header>
        <div class="verification-queue-list">
          ${items.map((item) => renderQueueRow(item, studentNames)).join("")}
        </div>
      </section>
      <aside class="research-panel research-panel--detail verification-detail" data-evaluation-detail aria-live="polite">
        <p class="text-body-soft">Loading…</p>
      </aside>
    </div>`;

  applyIcons(mount);
  await renderDetailPanel(root);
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
 * @param {import("../../shared/js/data-service.js").QueueRecord[]} items
 */
async function loadStudentNameMap(items) {
  const ids = [...new Set(items.map((item) => item.submission?.student_id).filter(Boolean))];
  if (!ids.length) return new Map();

  try {
    const client = await getClient(DOST_PORTAL);
    const { data } = await client.from("profiles").select("id, display_name, email").in("id", ids);
    return new Map((data ?? []).map((profile) => [profile.id, resolveProfileName(profile)]));
  } catch {
    return new Map();
  }
}

/**
 * @param {import("../../shared/js/data-service.js").QueueRecord} item
 * @param {Map<string, string>} studentNames
 */
function renderQueueRow(item, studentNames) {
  const sub = item.submission;
  const submissionId = sub?.id ?? item.submission_id ?? "";
  const selected = item.id === selectedQueueId;
  const title = sub?.title ?? "Untitled submission";
  const assigned = item.assigned_to ? "Assigned" : "Unassigned";
  const studentName = sub?.student_id ? studentNames.get(sub.student_id) : null;
  const metaParts = [studentName && studentName !== "—" ? studentName : null, sub?.field_of_study, assigned].filter(
    Boolean
  );

  return `
    <button
      type="button"
      class="queue-row queue-row--selectable verification-queue-item${selected ? " queue-row--selected" : ""}"
      data-evaluation-select="${item.id}"
      data-submission-id="${submissionId}"
      aria-pressed="${selected}"
    >
      <div class="verification-queue-item__body">
        <div class="verification-queue-item__top">
          <p class="verification-queue-item__title">${escapeHtml(title)}</p>
          <span class="status-badge ${statusBadgeClass(sub?.status ?? "dost_review")} verification-queue-item__badge">${escapeHtml(statusLabel(sub?.status ?? "dost_review"))}</span>
        </div>
        ${metaParts.length ? `<p class="verification-queue-item__meta">${escapeHtml(metaParts.join(" · "))}</p>` : ""}
      </div>
    </button>`;
}

/**
 * @param {Record<string, number>} [existing]
 * @returns {string}
 */
function renderScorecard(existing = {}) {
  return SCORECARD_CRITERIA.map((criterion) => {
    const label = criterion.charAt(0).toUpperCase() + criterion.slice(1);
    const value = existing[criterion] ?? "";
    const width = value ? `${(Number(value) / 5) * 100}%` : "0%";
    return `
      <div class="scorecard__row" data-score-row="${criterion}">
        <span class="scorecard__criterion">${escapeHtml(label)}</span>
        <input type="number" min="1" max="5" step="0.1" class="scorecard__input" data-score-input="${criterion}" value="${value}" aria-label="${escapeHtml(label)} score">
        <div class="scorecard__bar"><div class="scorecard__bar-fill" data-score-bar="${criterion}" style="width:${width}"></div></div>
      </div>`;
  }).join("");
}

/**
 * @param {HTMLElement} root
 */
async function renderDetailPanel(root) {
  const detailEl = root.querySelector("[data-evaluation-detail]");
  if (!detailEl) return;

  if (!selectedSubmissionId) {
    detailEl.innerHTML = `
      <div class="verification-detail__empty">
        <p class="text-body-soft">Select a submission from the queue.</p>
      </div>`;
    return;
  }

  const detail = await getDostSubmissionDetail(selectedSubmissionId);
  if (!detail?.submission) {
    detailEl.innerHTML = `<p class="text-body-soft">Could not load details.</p>`;
    return;
  }

  const { submission, student, scorecard } = detail;
  const scores = scorecard?.scores ?? {};
  const canEvaluate = submission.status === "dost_review";

  detailEl.innerHTML = `
    <header class="verification-detail__header">
      <p class="verification-detail__eyebrow">Evaluation scorecard</p>
      <div class="verification-detail__title-row">
        <h2 class="verification-detail__title">${escapeHtml(submission.title)}</h2>
        <span class="status-badge ${statusBadgeClass(submission.status)}">${escapeHtml(statusLabel(submission.status))}</span>
      </div>
      <p class="verification-detail__abstract">${escapeHtml(student?.display_name ?? "Student")} · ${escapeHtml(submission.field_of_study ?? "—")}</p>
    </header>
    <div class="verification-detail__body">
      <div class="scorecard" data-scorecard-form>
        ${renderScorecard(scores)}
      </div>
      ${
        viewerIsAdmin
          ? `<button type="button" class="button-soft mt-md" data-evaluation-assign>Assign to Dr. Mendoza</button>`
          : ""
      }
      ${
        canEvaluate
          ? `<div class="verification-detail__actions mt-lg">
        <button type="button" class="button-primary" data-evaluation-eligible ${busy ? "disabled" : ""}>Mark eligible</button>
        <button type="button" class="button-ghost" data-evaluation-revision ${busy ? "disabled" : ""}>Request revision</button>
      </div>`
          : `<p class="text-body-soft mt-lg">This record is <strong>${escapeHtml(statusLabel(submission.status))}</strong> — evaluation actions apply only while status is DOST review.</p>`
      }
    </div>`;

  applyIcons(detailEl);
}

/**
 * @param {HTMLElement} root
 * @returns {Record<string, number>}
 */
function readScores(root) {
  /** @type {Record<string, number>} */
  const scores = {};
  for (const criterion of SCORECARD_CRITERIA) {
    const input = root.querySelector(`[data-score-input="${criterion}"]`);
    if (input?.value) scores[criterion] = Number(input.value);
  }
  return scores;
}

/**
 * @param {Event} e
 */
function handleScoreInput(e) {
  const input = e.target.closest("[data-score-input]");
  if (!input) return;
  const criterion = input.dataset.scoreInput;
  const bar = document.querySelector(`[data-score-bar="${criterion}"]`);
  const value = Number(input.value);
  if (bar && !Number.isNaN(value)) {
    bar.style.width = `${Math.min(100, Math.max(0, (value / 5) * 100))}%`;
  }
}

/**
 * @param {MouseEvent} e
 */
async function handlePanelClick(e) {
  const root = document.getElementById("portal-root");
  if (!root) return;

  const selectBtn = e.target.closest("[data-evaluation-select]");
  if (selectBtn) {
    selectedQueueId = selectBtn.dataset.evaluationSelect;
    selectedSubmissionId = selectBtn.dataset.submissionId || null;
    root.querySelectorAll("[data-evaluation-select]").forEach((btn) => {
      const active = btn === selectBtn;
      btn.classList.toggle("queue-row--selected", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    await renderDetailPanel(root);
    return;
  }

  if (busy) return;

  if (e.target.closest("[data-evaluation-assign]")) {
    if (!selectedQueueId) return;
    busy = true;
    try {
      await assignEvaluator({ queueId: selectedQueueId, evaluatorId: EVALUATOR_ID });
      showToast("Evaluator assigned.");
      await refreshEvaluationQueue(root);
    } catch (err) {
      showToast(err.message || "Could not assign evaluator.");
    } finally {
      busy = false;
    }
    return;
  }

  if (e.target.closest("[data-evaluation-eligible]")) {
    if (!selectedQueueId || !selectedSubmissionId) return;
    busy = true;
    try {
      const scores = readScores(root);
      const { status } = await markEligible({ queueId: selectedQueueId, submissionId: selectedSubmissionId, scores });
      showToast(`Marked eligible — ${statusLabel(status)}.`);
      await refreshEvaluationQueue(root);
      root.dispatchEvent(new CustomEvent("dost-queues-changed"));
    } catch (err) {
      showToast(err.message || "Could not mark eligible.");
    } finally {
      busy = false;
    }
    return;
  }

  if (e.target.closest("[data-evaluation-revision]")) {
    if (!selectedQueueId || !selectedSubmissionId) return;
    openRevisionDialog(root);
  }
}

/**
 * @param {HTMLElement} root
 */
function openRevisionDialog(root) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay modal-overlay--open verification-return-dialog";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");

  overlay.innerHTML = `
    <div class="confirmation-modal verification-return-dialog__panel">
      <h2 class="confirmation-modal__title">Request technical revision</h2>
      <label class="verification-return-dialog__label" for="eval-revision-comment">Requirements</label>
      <textarea id="eval-revision-comment" class="verification-return-dialog__textarea" rows="4" placeholder="e.g. Provide field trial data and update TRL justification."></textarea>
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
    const comment = overlay.querySelector("#eval-revision-comment")?.value ?? "";
    const { validateRevisionComment } = await import("../../shared/js/dost-evaluation-logic.js");
    const validationError = validateRevisionComment(comment);
    const errorEl = overlay.querySelector("[data-return-error]");
    if (validationError) {
      if (errorEl) {
        errorEl.textContent = validationError;
        errorEl.classList.remove("hidden");
      }
      return;
    }

    busy = true;
    try {
      const scores = readScores(root);
      const { status } = await requestEvaluationRevision({
        queueId: selectedQueueId,
        submissionId: selectedSubmissionId,
        comment,
        scores,
      });
      close();
      showToast(`Revision requested — ${statusLabel(status)}.`);
      await refreshEvaluationQueue(root);
      root.dispatchEvent(new CustomEvent("dost-queues-changed"));
    } catch (err) {
      if (errorEl) {
        errorEl.textContent = err.message || "Could not request revision.";
        errorEl.classList.remove("hidden");
      }
    } finally {
      busy = false;
    }
  });

  document.body.appendChild(overlay);
  overlay.querySelector("#eval-revision-comment")?.focus();
}

export function openEvaluationModule(root) {
  root.querySelector('.sidebar-nav-item[data-module="evaluation"]')?.click();
}
