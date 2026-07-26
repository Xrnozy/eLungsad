/**
 * DOST portal — live completeness screening queue (Phase 07).
 */
import {
  canUseLiveDostEvaluation,
  formatRecordDate,
  getDostSubmissionDetail,
  listDostScreeningQueue,
  passScreening,
  returnFromScreening,
  statusBadgeClass,
  statusLabel,
  visibilityLabel,
} from "../../shared/js/dost-evaluation-service.js";
import { getClient } from "../../shared/js/supabase-client.js";
import { showToast } from "../../shared/js/ui.js";
import { applyIcons } from "../../shared/js/icons.js";

const DOST_PORTAL = "/dost-portal/";

/** @type {string | null} */
let selectedQueueId = null;
/** @type {string | null} */
let selectedSubmissionId = null;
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
export async function initScreeningQueue(root, guard) {
  const panel = root.querySelector('[data-module-panel="screening"]');
  if (!panel) return;

  if (guard.demo || !(await canUseLiveDostEvaluation())) return;

  panel.addEventListener("click", handlePanelClick);
  await refreshScreeningQueue(root);
}

/**
 * @param {HTMLElement} root
 */
export async function refreshScreeningQueue(root) {
  const mount = root.querySelector("[data-screening-live]");
  if (!mount) return;

  mount.innerHTML = `<p class="text-body-soft">Loading screening queue…</p>`;

  const items = await listDostScreeningQueue();
  if (!items.length) {
    selectedQueueId = null;
    selectedSubmissionId = null;
    mount.innerHTML = `
      <div class="empty-state verification-empty">
        <p class="empty-state__title">No pending screening</p>
        <p class="empty-state__text">Endorsed and independent-track submissions appear here for completeness review.</p>
      </div>`;
    return;
  }

  if (!selectedQueueId || !items.some((q) => q.id === selectedQueueId)) {
    selectedQueueId = items[0].id;
    selectedSubmissionId = items[0].submission?.id ?? items[0].submission_id ?? null;
  }

  const [orgNames, studentNames] = await Promise.all([loadOrgNameMap(items), loadStudentNameMap(items)]);

  mount.innerHTML = `
    <div class="alert-banner alert-banner--info mb-lg">
      <div class="alert-banner__content">Confirm files, metadata, and disclosures before technical evaluation.</div>
    </div>
    <div class="portal-workspace portal-workspace--split verification-workspace">
      <section class="verification-queue-panel" aria-label="Screening queue">
        <header class="verification-queue-panel__header">
          <h2 class="verification-queue-panel__title">Awaiting screening</h2>
          <span class="verification-queue__count">${items.length} active</span>
        </header>
        <div class="verification-queue-list">
          ${items.map((item) => renderQueueRow(item, orgNames, studentNames)).join("")}
        </div>
      </section>
      <aside class="research-panel research-panel--detail verification-detail" data-screening-detail aria-live="polite">
        <p class="text-body-soft">Loading…</p>
      </aside>
    </div>`;

  applyIcons(mount);
  await renderDetailPanel(root);
}

/**
 * @param {import("../../shared/js/data-service.js").QueueRecord[]} items
 */
async function loadOrgNameMap(items) {
  const ids = [...new Set(items.map((i) => i.submission?.organization_id).filter(Boolean))];
  if (!ids.length) return new Map();

  try {
    const client = await getClient(DOST_PORTAL);
    const { data } = await client.from("organizations").select("id, name").in("id", ids);
    return new Map((data ?? []).map((o) => [o.id, o.name]));
  } catch {
    return new Map();
  }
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
  const ids = [...new Set(items.map((i) => i.submission?.student_id).filter(Boolean))];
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
 * @param {string | null | undefined} dueAt
 * @returns {string}
 */
function renderDueChip(dueAt) {
  if (!dueAt) return "";
  const due = dueAt.slice(0, 10);
  return `<span class="deadline-chip deadline-chip--ok"><span class="deadline-chip__date">Due ${escapeHtml(due)}</span></span>`;
}

/**
 * @param {import("../../shared/js/data-service.js").QueueRecord} item
 * @param {Map<string, string>} orgNames
 * @param {Map<string, string>} studentNames
 */
function renderQueueRow(item, orgNames, studentNames) {
  const sub = item.submission;
  const submissionId = sub?.id ?? item.submission_id ?? "";
  const selected = item.id === selectedQueueId;
  const title = sub?.title ?? "Untitled submission";
  const org = sub?.organization_id ? orgNames.get(sub.organization_id) : null;
  const studentName = sub?.student_id ? studentNames.get(sub.student_id) : null;
  const track = sub?.track ?? sub?.metadata?.track ?? "institutional";
  const metaParts = [
    studentName && studentName !== "—" ? studentName : null,
    sub?.field_of_study,
    org,
    track === "independent" ? "Independent track" : null,
  ].filter(Boolean);
  const dueChip = renderDueChip(item.due_at);

  return `
    <button
      type="button"
      class="queue-row queue-row--selectable verification-queue-item${selected ? " queue-row--selected" : ""}"
      data-screening-select="${item.id}"
      data-submission-id="${submissionId}"
      aria-pressed="${selected}"
    >
      <div class="verification-queue-item__body">
        <div class="verification-queue-item__top">
          <p class="verification-queue-item__title">${escapeHtml(title)}</p>
          <span class="status-badge ${statusBadgeClass(sub?.status ?? "dost_screening")} verification-queue-item__badge">${escapeHtml(statusLabel(sub?.status ?? "dost_screening"))}</span>
        </div>
        ${metaParts.length ? `<p class="verification-queue-item__meta">${escapeHtml(metaParts.join(" · "))}</p>` : ""}
        ${dueChip ? `<div class="verification-queue-item__footer">${dueChip}</div>` : ""}
      </div>
    </button>`;
}

/**
 * @param {HTMLElement} root
 */
async function renderDetailPanel(root) {
  const detailEl = root.querySelector("[data-screening-detail]");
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

  const { submission, versions, student, organization } = detail;
  const latest = versions[0];
  const studentName = student?.display_name ?? "—";
  const canScreen = ["dost_screening", "endorsed", "independent_track"].includes(submission.status);

  detailEl.innerHTML = `
    <header class="verification-detail__header">
      <p class="verification-detail__eyebrow">Completeness screening</p>
      <div class="verification-detail__title-row">
        <h2 class="verification-detail__title">${escapeHtml(submission.title)}</h2>
        <span class="status-badge ${statusBadgeClass(submission.status)}">${escapeHtml(statusLabel(submission.status))}</span>
      </div>
      <p class="verification-detail__abstract">${escapeHtml(submission.abstract ?? "No abstract.")}</p>
    </header>
    <div class="verification-detail__body">
      <dl class="verification-meta">
        <div class="verification-meta__item"><dt class="verification-meta__term">Student</dt><dd class="verification-meta__value">${escapeHtml(studentName)}</dd></div>
        <div class="verification-meta__item"><dt class="verification-meta__term">Institution</dt><dd class="verification-meta__value">${escapeHtml(organization?.name ?? "Independent")}</dd></div>
        <div class="verification-meta__item"><dt class="verification-meta__term">Visibility</dt><dd class="verification-meta__value">${escapeHtml(visibilityLabel(submission.visibility))}</dd></div>
        <div class="verification-meta__item"><dt class="verification-meta__term">Files</dt><dd class="verification-meta__value">${latest?.paper_file_path ? "PDF uploaded" : "Missing PDF"}${latest?.prototype_url ? " · Prototype link" : ""}</dd></div>
        <div class="verification-meta__item"><dt class="verification-meta__term">Endorsed</dt><dd class="verification-meta__value">${escapeHtml(formatRecordDate(submission.endorsed_at))}</dd></div>
      </dl>
      ${
        canScreen
          ? `<div class="verification-detail__actions">
        <button type="button" class="button-primary" data-screening-pass ${busy ? "disabled" : ""}>Pass screening</button>
        <button type="button" class="button-ghost" data-screening-return ${busy ? "disabled" : ""}>Return for revision</button>
      </div>`
          : `<p class="text-body-soft">This record is <strong>${escapeHtml(statusLabel(submission.status))}</strong> — screening actions apply only while status is DOST screening.</p>`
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

  const selectBtn = e.target.closest("[data-screening-select]");
  if (selectBtn) {
    selectedQueueId = selectBtn.dataset.screeningSelect;
    selectedSubmissionId = selectBtn.dataset.submissionId || null;
    root.querySelectorAll("[data-screening-select]").forEach((btn) => {
      const active = btn === selectBtn;
      btn.classList.toggle("queue-row--selected", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    await renderDetailPanel(root);
    return;
  }

  if (busy) return;

  if (e.target.closest("[data-screening-pass]")) {
    if (!selectedQueueId || !selectedSubmissionId) return;
    busy = true;
    try {
      const { status } = await passScreening({ queueId: selectedQueueId, submissionId: selectedSubmissionId });
      showToast(`Passed screening — ${statusLabel(status)}.`);
      await refreshScreeningQueue(root);
      root.dispatchEvent(new CustomEvent("dost-queues-changed"));
    } catch (err) {
      showToast(err.message || "Could not pass screening.");
    } finally {
      busy = false;
    }
    return;
  }

  if (e.target.closest("[data-screening-return]")) {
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

  overlay.innerHTML = `
    <div class="confirmation-modal verification-return-dialog__panel">
      <h2 class="confirmation-modal__title">Return from screening</h2>
      <p class="verification-return-dialog__hint">Describe missing files or disclosures. The student will be notified.</p>
      <label class="verification-return-dialog__label" for="screening-return-comment">Revision notes</label>
      <textarea id="screening-return-comment" class="verification-return-dialog__textarea" rows="4" placeholder="e.g. Add prior publication disclosure and ethics clearance reference."></textarea>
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
    const comment = overlay.querySelector("#screening-return-comment")?.value ?? "";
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
      const { status } = await returnFromScreening({
        queueId: selectedQueueId,
        submissionId: selectedSubmissionId,
        comment,
      });
      close();
      showToast(`Returned — ${statusLabel(status)}.`);
      await refreshScreeningQueue(root);
      root.dispatchEvent(new CustomEvent("dost-queues-changed"));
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
  overlay.querySelector("#screening-return-comment")?.focus();
}

export function openScreeningModule(root) {
  root.querySelector('.sidebar-nav-item[data-module="screening"]')?.click();
}
