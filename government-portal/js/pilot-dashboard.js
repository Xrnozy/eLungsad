/**
 * Government portal — pilot dashboard, milestones, discussion (Phase 09).
 */
import {
  approvePilot,
  canUseLivePilots,
  listOrgPilots,
  listPilotDiscussion,
  markPilotReadyForAdoption,
  pilotStatusLabel,
  postPilotDiscussionMessage,
  requestPilotImprovement,
  submitPilotFeedback,
  updatePilotMilestone,
} from "../../shared/js/pilot-service.js";
import {
  canApprovePilot,
  canRecommendAdoption,
  canSubmitFeedback,
  clearancesComplete,
} from "../../shared/js/pilot-logic.js";
import { showToast } from "../../shared/js/ui.js";
import { applyIcons } from "../../shared/js/icons.js";

/** @type {boolean} */
let busy = false;

/** @type {string | null} */
let expandedPilotId = null;

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

/** @param {unknown} raw */
function normalizeMilestones(raw) {
  if (!raw) return [];
  let arr = raw;
  if (typeof raw === "string") {
    try {
      arr = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(arr)) return [];
  return arr.map((m) => ({
    ...m,
    done: m.done === true || m.done === "true" || m.completed === true,
  }));
}

/**
 * @param {HTMLElement} root
 * @param {{ demo: boolean }} guard
 */
export async function initPilotDashboard(root, guard) {
  if (guard.demo) return;
  root.addEventListener("click", handleClick);
  root.addEventListener("change", handleChange);
  root.addEventListener("government-needs-changed", () => refreshPilotDashboard(root));
  await refreshPilotDashboard(root);
}

/**
 * @param {HTMLElement} root
 */
export async function refreshPilotDashboard(root) {
  const mount = root.querySelector("[data-pilot-dashboard-live]");
  if (!mount) return;

  if (!(await canUseLivePilots())) {
    mount.innerHTML = `
      <div class="alert-banner alert-banner--info">
        <div class="alert-banner__content">Sign in to manage pilot projects.</div>
      </div>`;
    return;
  }

  mount.innerHTML = `<p class="text-body-soft">Loading pilots…</p>`;
  const pilots = await listOrgPilots();

  if (!pilots.length) {
    mount.innerHTML = `
      <div class="empty-state verification-empty">
        <p class="empty-state__title">No pilot projects yet</p>
        <p class="empty-state__text">Express interest in matched research, then create a pilot proposal from the Matched research module.</p>
        <button type="button" class="button-soft mt-md" data-module-jump="matches">View matched research</button>
      </div>`;
    applyIcons(mount);
    return;
  }

  mount.innerHTML = pilots.map((p) => renderPilotCard(p)).join("");
  applyIcons(mount);

  if (expandedPilotId) {
    await loadDiscussion(root, expandedPilotId);
  }
}

/**
 * @param {Object} pilot
 */
function renderPilotCard(pilot) {
  const submission = pilot.research_submissions;
  const need = pilot.government_needs;
  const milestones = normalizeMilestones(pilot.milestones);
  const clearances = pilot.clearances ?? {};
  const expanded = expandedPilotId === pilot.id;
  const allDone = milestones.length > 0 && milestones.every((m) => m.done);
  // #region agent log
  fetch('http://127.0.0.1:7393/ingest/a3d94618-6314-4575-a824-1a4f72c924bd',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'64f0d4'},body:JSON.stringify({sessionId:'64f0d4',location:'pilot-dashboard.js:renderPilotCard',message:'pilot feedback gate',data:{pilotId:pilot.id,status:pilot.status,allDone,milestoneDone:milestones.map((m)=>m.done),canFeedback:canSubmitFeedback(pilot.status)&&allDone},timestamp:Date.now(),hypothesisId:'B'})}).catch(()=>{});
  // #endregion

  return `
    <article class="information-card mb-md" data-pilot-card="${pilot.id}">
      <div class="match-card__header">
        <div>
          <p class="match-card__title">${escapeHtml(submission?.title ?? "Research")}</p>
          <p class="queue-row__meta">Need: ${escapeHtml(need?.title ?? "—")} · ${escapeHtml(pilot.pilot_location ?? "")}</p>
        </div>
        <span class="status-badge">${escapeHtml(pilotStatusLabel(pilot.status))}</span>
      </div>

      <p class="text-body-soft mt-sm">${escapeHtml(pilot.success_criteria ?? "")}</p>
      <p class="queue-row__meta mt-sm">${pilot.duration_weeks ?? "—"} weeks</p>

      ${
        canApprovePilot(pilot.status)
          ? `
        <div class="mt-md">
          <p class="portal-section__title" style="font-size:14px">Clearance checklist</p>
          <label class="form-check"><input type="checkbox" data-pilot-clearance="${pilot.id}" data-clearance-key="legal" ${clearances.legal ? "checked" : ""}> Legal review</label>
          <label class="form-check"><input type="checkbox" data-pilot-clearance="${pilot.id}" data-clearance-key="privacy" ${clearances.privacy ? "checked" : ""}> Privacy review</label>
          <label class="form-check"><input type="checkbox" data-pilot-clearance="${pilot.id}" data-clearance-key="cybersecurity" ${clearances.cybersecurity ? "checked" : ""}> Cybersecurity review</label>
          <label class="form-check"><input type="checkbox" data-pilot-clearance="${pilot.id}" data-clearance-key="procurement" ${clearances.procurement ? "checked" : ""}> Procurement / local approval</label>
          <button type="button" class="button-primary mt-md" data-pilot-approve="${pilot.id}" ${clearancesComplete(clearances) ? "" : "disabled"}>Approve pilot</button>
        </div>`
          : ""
      }

      ${
        ["active", "approved", "improvement_requested", "feedback_submitted"].includes(pilot.status)
          ? `
        <div class="milestone-list mt-md">
          ${milestones
            .map(
              (m) => `
            <div class="milestone-item">
              <span class="milestone-item__status ${m.done ? "milestone-item__status--done" : ""}"></span>
              <div style="flex:1">
                <p class="milestone-item__title">${escapeHtml(m.title)}</p>
                ${
                  pilot.status !== "feedback_submitted" && pilot.status !== "ready_for_adoption"
                    ? `<label class="form-check"><input type="checkbox" data-pilot-milestone="${pilot.id}" data-milestone-id="${m.id}" ${m.done ? "checked" : ""}> Mark complete</label>`
                    : m.done
                      ? `<p class="milestone-item__date">Completed</p>`
                      : ""
                }
              </div>
            </div>`
            )
            .join("")}
        </div>
        ${
          canSubmitFeedback(pilot.status) && allDone
            ? `
          <div class="form-field mt-md">
            <label for="pilot-feedback-${pilot.id}">Pilot feedback</label>
            <textarea id="pilot-feedback-${pilot.id}" class="text-input" rows="3" data-pilot-feedback="${pilot.id}" placeholder="Findings from officials, users, and implementers (min 20 chars)"></textarea>
          </div>
          <div class="mt-md" style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="button-primary" data-pilot-submit-feedback="${pilot.id}">Submit feedback</button>
            <button type="button" class="button-secondary" data-pilot-request-improvement="${pilot.id}">Request improvement</button>
          </div>`
            : ""
        }
        ${
          canRecommendAdoption(pilot.status)
            ? `<button type="button" class="button-primary mt-md" data-pilot-ready-adoption="${pilot.id}">Recommend for adoption</button>`
            : ""
        }`
          : ""
      }

      <button type="button" class="button-text mt-md" data-pilot-toggle-discussion="${pilot.id}">
        ${expanded ? "Hide discussion" : "Open discussion"}
      </button>
      <div class="${expanded ? "" : "hidden"}" data-pilot-discussion="${pilot.id}"></div>
    </article>`;
}

/**
 * @param {HTMLElement} root
 * @param {string} pilotId
 */
async function loadDiscussion(root, pilotId) {
  const mount = root.querySelector(`[data-pilot-discussion="${pilotId}"]`);
  if (!mount) return;

  const messages = await listPilotDiscussion(pilotId);
  mount.innerHTML = `
    <div class="portal-section mt-md">
      <h3 class="portal-section__title" style="font-size:14px">Discussion</h3>
      <div class="discussion-thread">
        ${
          messages.length
            ? messages
                .map(
                  (m) => `
          <div class="discussion-message">
            <p class="discussion-message__author">${escapeHtml(m.profiles?.display_name ?? "User")}</p>
            <p class="discussion-message__body">${escapeHtml(m.body)}</p>
            <p class="discussion-message__time">${escapeHtml(new Date(m.created_at).toLocaleString())}</p>
          </div>`
                )
                .join("")
            : `<p class="text-body-soft">No messages yet.</p>`
        }
      </div>
      <form class="mt-md" data-pilot-discussion-form="${pilotId}">
        <div class="form-field">
          <label for="discussion-${pilotId}">Add message</label>
          <input type="text" id="discussion-${pilotId}" class="text-input" data-pilot-discussion-input="${pilotId}" placeholder="Coordinate with the student team…" required>
        </div>
        <button type="submit" class="button-soft">Post message</button>
      </form>
    </div>`;
}

/**
 * @param {HTMLElement} root
 * @param {string} pilotId
 */
function readClearances(root, pilotId) {
  /** @type {Record<string, boolean>} */
  const clearances = { legal: false, privacy: false, cybersecurity: false, procurement: false };
  root.querySelectorAll(`[data-pilot-clearance="${pilotId}"]`).forEach((el) => {
    const key = el.getAttribute("data-clearance-key");
    if (key) clearances[key] = /** @type {HTMLInputElement} */ (el).checked;
  });
  return clearances;
}

/**
 * @param {Event} e
 */
async function handleChange(e) {
  if (busy) return;
  const target = /** @type {HTMLElement} */ (e.target);
  const root = /** @type {HTMLElement} */ (target.closest("#portal-root"));
  if (!root) return;

  const clearance = target.closest("[data-pilot-clearance]");
  if (clearance) {
    const pilotId = clearance.getAttribute("data-pilot-clearance");
    if (!pilotId) return;
    const clearances = readClearances(root, pilotId);
    const approveBtn = root.querySelector(`[data-pilot-approve="${pilotId}"]`);
    if (approveBtn) {
      /** @type {HTMLButtonElement} */ (approveBtn).disabled = !clearancesComplete(clearances);
    }
    return;
  }

  const milestone = target.closest("[data-pilot-milestone]");
  if (!milestone) return;

  const mid = milestone.getAttribute("data-milestone-id");
  const pid = milestone.getAttribute("data-pilot-milestone");
  if (!mid || !pid) return;
  busy = true;
  try {
    await updatePilotMilestone(pid, mid, /** @type {HTMLInputElement} */ (milestone).checked);
    await refreshPilotDashboard(root);
  } catch (err) {
    showToast(err instanceof Error ? err.message : "Could not update milestone.");
  } finally {
    busy = false;
  }
}

/**
 * @param {MouseEvent} e
 */
async function handleClick(e) {
  if (busy) return;
  const target = /** @type {HTMLElement} */ (e.target);
  const root = /** @type {HTMLElement} */ (target.closest("#portal-root"));
  if (!root) return;

  const toggle = target.closest("[data-pilot-toggle-discussion]");
  if (toggle) {
    const pilotId = toggle.getAttribute("data-pilot-toggle-discussion");
    expandedPilotId = expandedPilotId === pilotId ? null : pilotId;
    await refreshPilotDashboard(root);
    return;
  }

  const approveBtn = target.closest("[data-pilot-approve]");
  if (approveBtn) {
    const pilotId = approveBtn.getAttribute("data-pilot-approve");
    if (!pilotId) return;
    busy = true;
    try {
      await approvePilot(pilotId, readClearances(root, pilotId));
      showToast("Pilot approved — research status updated.");
      root.dispatchEvent(new CustomEvent("government-needs-changed"));
      await refreshPilotDashboard(root);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not approve pilot.");
    } finally {
      busy = false;
    }
    return;
  }

  const feedbackBtn = target.closest("[data-pilot-submit-feedback]");
  if (feedbackBtn) {
    const pilotId = feedbackBtn.getAttribute("data-pilot-submit-feedback");
    const textarea = root.querySelector(`[data-pilot-feedback="${pilotId}"]`);
    if (!pilotId || !textarea) return;
    busy = true;
    try {
      await submitPilotFeedback(pilotId, /** @type {HTMLTextAreaElement} */ (textarea).value);
      showToast("Pilot feedback submitted.");
      await refreshPilotDashboard(root);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not submit feedback.");
    } finally {
      busy = false;
    }
    return;
  }

  const improveBtn = target.closest("[data-pilot-request-improvement]");
  if (improveBtn) {
    const pilotId = improveBtn.getAttribute("data-pilot-request-improvement");
    if (!pilotId) return;
    busy = true;
    try {
      await requestPilotImprovement(pilotId);
      showToast("Improvement requested — student team can revise and retest.");
      await refreshPilotDashboard(root);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not request improvement.");
    } finally {
      busy = false;
    }
    return;
  }

  const readyBtn = target.closest("[data-pilot-ready-adoption]");
  if (readyBtn) {
    const pilotId = readyBtn.getAttribute("data-pilot-ready-adoption");
    if (!pilotId) return;
    busy = true;
    try {
      await markPilotReadyForAdoption(pilotId);
      showToast("Marked ready for adoption.");
      root.dispatchEvent(new CustomEvent("government-needs-changed"));
      await refreshPilotDashboard(root);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not update pilot.");
    } finally {
      busy = false;
    }
    return;
  }

  const form = target.closest("[data-pilot-discussion-form]");
  if (form) {
    e.preventDefault();
    const pilotId = form.getAttribute("data-pilot-discussion-form");
    const input = root.querySelector(`[data-pilot-discussion-input="${pilotId}"]`);
    if (!pilotId || !input) return;
    busy = true;
    try {
      await postPilotDiscussionMessage(pilotId, /** @type {HTMLInputElement} */ (input).value);
      /** @type {HTMLInputElement} */ (input).value = "";
      expandedPilotId = pilotId;
      await loadDiscussion(root, pilotId);
      showToast("Message posted.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not post message.");
    } finally {
      busy = false;
    }
  }
}
