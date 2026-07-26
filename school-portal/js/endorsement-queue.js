/**
 * School portal — endorse compliance submissions to DOST (Phase 07 bridge).
 */
import {
  canUseLiveSchoolEndorsement,
  endorseToDost,
  getEndorsementDetail,
  listEndorsementQueue,
} from "../../shared/js/school-endorsement-service.js";
import { statusBadgeClass, statusLabel } from "../../shared/js/submission-service.js";
import { showToast } from "../../shared/js/ui.js";
import { applyIcons } from "../../shared/js/icons.js";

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
export async function initEndorsementQueue(root, guard) {
  const panel = root.querySelector('[data-module-panel="endorsement"]');
  if (!panel) return;

  if (guard.demo || !(await canUseLiveSchoolEndorsement())) return;

  panel.addEventListener("click", handleClick);
  await refreshEndorsementQueue(root);
}

/**
 * @param {HTMLElement} root
 */
export async function refreshEndorsementQueue(root) {
  const mount = root.querySelector("[data-endorsement-live]");
  if (!mount) return;

  mount.innerHTML = `<p class="text-body-soft">Loading compliance queue…</p>`;

  const items = await listEndorsementQueue();
  if (!items.length) {
    mount.innerHTML = `
      <div class="empty-state verification-empty">
        <p class="empty-state__title">Nothing ready for endorsement</p>
        <p class="empty-state__text">Submissions in compliance review appear here after adviser affirmation.</p>
      </div>`;
    return;
  }

  if (!selectedQueueId || !items.some((q) => q.id === selectedQueueId)) {
    selectedQueueId = items[0].id;
    selectedSubmissionId = items[0].submission?.id ?? null;
  }

  mount.innerHTML = `
    <div class="portal-workspace portal-workspace--split verification-workspace">
      <section class="verification-queue-panel">
        <header class="verification-queue-panel__header">
          <h2 class="verification-queue-panel__title">Ready for DOST</h2>
          <span class="verification-queue__count">${items.length} in compliance</span>
        </header>
        <div class="verification-queue-list">
          ${items
            .map((item) => {
              const sub = item.submission;
              const selected = item.id === selectedQueueId;
              return `
              <button type="button" class="queue-row queue-row--selectable verification-queue-item${selected ? " queue-row--selected" : ""}"
                data-endorse-select="${item.id}" data-submission-id="${sub?.id ?? ""}" aria-pressed="${selected}">
                <div class="verification-queue-item__body">
                  <div class="verification-queue-item__top">
                    <p class="verification-queue-item__title">${escapeHtml(sub?.title ?? "Untitled")}</p>
                    <span class="status-badge ${statusBadgeClass(sub?.status ?? "compliance_review")}">${escapeHtml(statusLabel(sub?.status ?? "compliance_review"))}</span>
                  </div>
                  <p class="verification-queue-item__meta">${escapeHtml(sub?.field_of_study ?? "—")}</p>
                </div>
              </button>`;
            })
            .join("")}
        </div>
      </section>
      <aside class="research-panel research-panel--detail verification-detail" data-endorse-detail aria-live="polite">
        <p class="text-body-soft">Loading…</p>
      </aside>
    </div>`;

  applyIcons(mount);
  await renderDetail(root);
}

/**
 * @param {HTMLElement} root
 */
async function renderDetail(root) {
  const detailEl = root.querySelector("[data-endorse-detail]");
  if (!detailEl || !selectedSubmissionId) return;

  const detail = await getEndorsementDetail(selectedSubmissionId);
  if (!detail?.submission) {
    detailEl.innerHTML = `<p class="text-body-soft">Could not load submission.</p>`;
    return;
  }

  const { submission, student } = detail;
  const canEndorse = submission.status === "compliance_review";

  detailEl.innerHTML = `
    <header class="verification-detail__header">
      <p class="verification-detail__eyebrow">Institutional endorsement</p>
      <h2 class="verification-detail__title">${escapeHtml(submission.title)}</h2>
      <p class="verification-detail__abstract">${escapeHtml(submission.abstract ?? "")}</p>
    </header>
    <div class="verification-detail__body">
      <p class="text-body-soft mb-md">Student: ${escapeHtml(student?.display_name ?? "—")}. Endorsement sends this record to the DOST screening pipeline.</p>
      ${
        canEndorse
          ? `<button type="button" class="button-primary" data-endorse-submit ${busy ? "disabled" : ""}>Endorse to DOST</button>`
          : `<p class="text-body-soft">This record is <strong>${escapeHtml(statusLabel(submission.status))}</strong> — only compliance-review submissions can be endorsed.</p>`
      }
    </div>`;
}

/**
 * Switch sidebar to endorsement module (compliance CTA).
 * @param {HTMLElement} root
 */
export function openEndorsementModule(root) {
  const navItem = root.querySelector('.sidebar-nav-item[data-module="endorsement"]');
  navItem?.click();
}

/**
 * @param {MouseEvent} e
 */
async function handleClick(e) {
  const root = document.getElementById("portal-root");
  if (!root) return;

  const selectBtn = e.target.closest("[data-endorse-select]");
  if (selectBtn) {
    selectedQueueId = selectBtn.dataset.endorseSelect;
    selectedSubmissionId = selectBtn.dataset.submissionId || null;
    root.querySelectorAll("[data-endorse-select]").forEach((btn) => {
      btn.classList.toggle("queue-row--selected", btn === selectBtn);
      btn.setAttribute("aria-pressed", String(btn === selectBtn));
    });
    await renderDetail(root);
    return;
  }

  if (busy || !e.target.closest("[data-endorse-submit]")) return;
  if (!selectedQueueId || !selectedSubmissionId) return;

  busy = true;
  try {
    const { status } = await endorseToDost({ queueId: selectedQueueId, submissionId: selectedSubmissionId });
    showToast(`Endorsed to DOST — ${statusLabel(status)}.`);
    await refreshEndorsementQueue(root);
  } catch (err) {
    showToast(err.message || "Could not endorse.");
  } finally {
    busy = false;
  }
}
