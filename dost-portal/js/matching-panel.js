/**
 * DOST portal — matching and shortlist (Phase 07).
 */
import {
  canUseLiveDostEvaluation,
  listMatchCandidates,
  listOpenGovernmentNeeds,
  matchToGovernmentNeed,
  shortlistResearch,
  statusBadgeClass,
  statusLabel,
} from "../../shared/js/dost-evaluation-service.js";
import { showToast } from "../../shared/js/ui.js";

/** @type {string | null} */
let selectedSubmissionId = null;
/** @type {string | null} */
let selectedNeedId = null;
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
export async function initMatchingPanel(root, guard) {
  if (guard.demo || !(await canUseLiveDostEvaluation())) return;

  root.addEventListener("click", handleClick);
  root.addEventListener("change", async (e) => {
    if (e.target.matches("[data-match-need]")) {
      selectedNeedId = e.target.value;
      await refreshMatchingPanel(root);
    }
  });
  await refreshMatchingPanel(root);
  await refreshShortlistPanel(root);
}

/**
 * @param {HTMLElement} root
 */
export async function refreshMatchingPanel(root) {
  const mount = root.querySelector("[data-matching-live]");
  if (!mount) return;

  const [candidates, needs] = await Promise.all([listMatchCandidates(), listOpenGovernmentNeeds()]);

  if (!candidates.length) {
    selectedSubmissionId = null;
    mount.innerHTML = `
      <div class="empty-state verification-empty">
        <p class="empty-state__title">No eligible research</p>
        <p class="empty-state__text">Mark submissions eligible after technical review to enable matching.</p>
      </div>`;
    return;
  }

  if (!selectedSubmissionId || !candidates.some((c) => c.id === selectedSubmissionId)) {
    selectedSubmissionId = candidates[0].id;
  }

  if (!selectedNeedId || !needs.some((n) => n.id === selectedNeedId)) {
    selectedNeedId = needs[0]?.id ?? null;
  }

  const selected = candidates.find((c) => c.id === selectedSubmissionId);
  const selectedNeed = needs.find((n) => n.id === selectedNeedId);
  const relevance = selected?.metadata?.dost_scorecard?.average
    ? Math.min(99, Math.round(Number(selected.metadata.dost_scorecard.average) * 20))
    : 75;

  mount.innerHTML = `
    <div class="portal-workspace portal-workspace--split verification-workspace">
      <section class="verification-queue-panel">
        <header class="verification-queue-panel__header">
          <h2 class="verification-queue-panel__title">Eligible research</h2>
        </header>
        <div class="verification-queue-list">
          ${candidates
            .map(
              (c) => `
            <button type="button" class="queue-row queue-row--selectable verification-queue-item${c.id === selectedSubmissionId ? " queue-row--selected" : ""}"
              data-match-select="${c.id}" aria-pressed="${c.id === selectedSubmissionId}">
              <div class="verification-queue-item__body">
                <div class="verification-queue-item__top">
                  <p class="verification-queue-item__title">${escapeHtml(c.title)}</p>
                  <span class="status-badge ${statusBadgeClass(c.status)}">${escapeHtml(statusLabel(c.status))}</span>
                </div>
                <p class="verification-queue-item__meta">${escapeHtml(c.field_of_study ?? "—")}</p>
              </div>
            </button>`
            )
            .join("")}
        </div>
      </section>
      <aside class="research-panel research-panel--detail verification-detail" data-matching-detail aria-live="polite">
        <div class="research-panel__header">
          <p class="research-panel__title">Problem matching</p>
          <p class="research-panel__abstract">${escapeHtml(selected?.title ?? "")}</p>
        </div>
        <div class="research-panel__body">
          ${
            needs.length
              ? `<label class="verification-return-dialog__label" for="match-need-select">Government need</label>
                 <select id="match-need-select" class="verification-return-dialog__textarea" data-match-need style="min-height:auto;padding:0.5rem;">
                   ${needs.map((n) => `<option value="${n.id}" ${n.id === selectedNeedId ? "selected" : ""}>${escapeHtml(n.title)} — ${escapeHtml(n.location ?? "")}</option>`).join("")}
                 </select>
                 <div class="match-card mt-lg">
                   <div class="match-card__header">
                     <div>
                       <p class="match-card__title">${escapeHtml(selected?.title ?? "")}</p>
                       <p class="queue-row__meta">Matched to: ${escapeHtml(selectedNeed?.title ?? "—")}</p>
                     </div>
                     <div class="match-card__score">
                       <p class="match-card__score-value">${relevance}</p>
                       <p class="match-card__score-label">Relevance</p>
                     </div>
                   </div>
                 </div>
                 <button type="button" class="button-primary mt-lg" data-match-submit ${busy ? "disabled" : ""}>Create documented match</button>`
              : `<p class="text-body-soft">No open government needs. Seed includes one open need for demo matching.</p>`
          }
        </div>
      </aside>
    </div>`;
}

/**
 * @param {HTMLElement} root
 */
export async function refreshShortlistPanel(root) {
  const mount = root.querySelector("[data-shortlist-live]");
  if (!mount) return;

  const candidates = await listMatchCandidates();
  const eligible = candidates.filter((c) => c.status === "eligible");
  const shortlisted = candidates.filter((c) => c.status === "shortlisted");

  mount.innerHTML = `
    <div class="review-queue">
      <div class="review-queue__header"><h2 class="review-queue__title">Shortlisted research</h2></div>
      ${
        shortlisted.length
          ? shortlisted
              .map(
                (c) => `
          <div class="queue-row">
            <div>
              <p class="queue-row__title">${escapeHtml(c.title)}</p>
              <p class="queue-row__meta">Shortlisted for pilot consideration</p>
            </div>
            <span class="status-badge status-badge--success">Shortlisted</span>
          </div>`
              )
              .join("")
          : `<p class="text-body-soft p-md">No shortlisted items yet.</p>`
      }
    </div>
    ${
      eligible.length
        ? `<div class="review-queue mt-lg">
            <div class="review-queue__header"><h2 class="review-queue__title">Eligible — shortlist</h2></div>
            ${eligible
              .map(
                (c) => `
              <div class="queue-row">
                <div>
                  <p class="queue-row__title">${escapeHtml(c.title)}</p>
                  <p class="queue-row__meta">Avg score ${c.metadata?.dost_scorecard?.average ?? "—"}</p>
                </div>
                <button type="button" class="button-soft" data-shortlist-id="${c.id}">Shortlist</button>
              </div>`
              )
              .join("")}
          </div>`
        : ""
    }`;
}

/**
 * @param {MouseEvent} e
 */
async function handleClick(e) {
  const root = document.getElementById("portal-root");
  if (!root || busy) return;

  const selectBtn = e.target.closest("[data-match-select]");
  if (selectBtn) {
    selectedSubmissionId = selectBtn.dataset.matchSelect;
    await refreshMatchingPanel(root);
    return;
  }

  const needSelect = e.target.closest("[data-match-need]");
  if (needSelect) return;

  if (e.target.closest("[data-match-submit]")) {
    if (!selectedSubmissionId || !selectedNeedId) {
      showToast("Select research and a government need.");
      return;
    }
    busy = true;
    try {
      const { status, relevance } = await matchToGovernmentNeed({
        submissionId: selectedSubmissionId,
        needId: selectedNeedId,
      });
      showToast(`Matched — ${statusLabel(status)} (relevance ${relevance}).`);
      await refreshMatchingPanel(root);
      await refreshShortlistPanel(root);
      root.dispatchEvent(new CustomEvent("dost-queues-changed"));
    } catch (err) {
      showToast(err.message || "Could not create match.");
    } finally {
      busy = false;
    }
    return;
  }

  const shortlistBtn = e.target.closest("[data-shortlist-id]");
  if (shortlistBtn) {
    busy = true;
    try {
      const { status } = await shortlistResearch(shortlistBtn.dataset.shortlistId);
      showToast(`Shortlisted — ${statusLabel(status)}.`);
      await refreshMatchingPanel(root);
      await refreshShortlistPanel(root);
      root.dispatchEvent(new CustomEvent("dost-queues-changed"));
    } catch (err) {
      showToast(err.message || "Could not shortlist.");
    } finally {
      busy = false;
    }
  }
}
