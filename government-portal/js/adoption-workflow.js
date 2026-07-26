/**
 * Government portal — adoption workflow (Phase 09).
 */
import { canUseLivePilots, finalizeAdoption, listOrgPilots, pilotStatusLabel } from "../../shared/js/pilot-service.js";
import { canFinalizeAdoption } from "../../shared/js/pilot-logic.js";
import { showToast } from "../../shared/js/ui.js";
import { applyIcons } from "../../shared/js/icons.js";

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
export async function initAdoptionWorkflow(root, guard) {
  if (guard.demo) return;
  root.addEventListener("click", handleClick);
  root.addEventListener("government-needs-changed", () => refreshAdoptionWorkflow(root));
  await refreshAdoptionWorkflow(root);
}

/**
 * @param {HTMLElement} root
 */
export async function refreshAdoptionWorkflow(root) {
  const mount = root.querySelector("[data-adoption-live]");
  if (!mount) return;

  if (!(await canUseLivePilots())) {
    mount.innerHTML = `
      <div class="alert-banner alert-banner--info">
        <div class="alert-banner__content">Sign in to recommend adoption.</div>
      </div>`;
    return;
  }

  mount.innerHTML = `<p class="text-body-soft">Loading adoption candidates…</p>`;
  const pilots = (await listOrgPilots()).filter((p) =>
    ["ready_for_adoption", "adopted", "feedback_submitted"].includes(p.status)
  );

  if (!pilots.length) {
    mount.innerHTML = `
      <div class="empty-state">
        <div class="empty-state__icon" data-icon="check"></div>
        <p class="empty-state__title">No pilots ready for adoption</p>
        <p class="empty-state__text">Complete pilot milestones and submit feedback before recommending wider implementation.</p>
        <button type="button" class="button-soft mt-md" data-module-jump="pilots">Open pilot dashboard</button>
      </div>`;
    applyIcons(mount);
    return;
  }

  mount.innerHTML = pilots
    .map((p) => {
      const submission = p.research_submissions;
      const need = p.government_needs;
      const canFinalize = canFinalizeAdoption(p.status);
      return `
      <article class="information-card mb-md">
        <div class="match-card__header">
          <div>
            <p class="match-card__title">${escapeHtml(submission?.title ?? "Research")}</p>
            <p class="queue-row__meta">Need: ${escapeHtml(need?.title ?? "—")}</p>
          </div>
          <span class="status-badge">${escapeHtml(pilotStatusLabel(p.status))}</span>
        </div>
        ${p.feedback ? `<p class="text-body-soft mt-sm">${escapeHtml(p.feedback)}</p>` : ""}
        ${
          canFinalize
            ? `
          <div class="form-field mt-md">
            <label for="adoption-note-${p.id}">Adoption note (optional)</label>
            <input type="text" id="adoption-note-${p.id}" class="text-input" data-adoption-note="${p.id}" placeholder="Replication scope or next steps">
          </div>
          <button type="button" class="button-primary mt-md" data-finalize-adoption="${p.id}">Finalize adoption</button>`
            : p.status === "adopted"
              ? `<p class="text-body-soft mt-md">Adoption complete — research status updated to Adopted.</p>`
              : `<p class="text-body-soft mt-md">Submit pilot feedback and mark ready for adoption from the Pilot dashboard.</p>`
        }
      </article>`;
    })
    .join("");

  applyIcons(mount);
}

/**
 * @param {MouseEvent} e
 */
async function handleClick(e) {
  if (busy) return;
  const target = /** @type {HTMLElement} */ (e.target);
  const btn = target.closest("[data-finalize-adoption]");
  if (!btn) return;

  const pilotId = btn.getAttribute("data-finalize-adoption");
  if (!pilotId) return;

  const root = /** @type {HTMLElement} */ (btn.closest("#portal-root"));
  const noteInput = root.querySelector(`[data-adoption-note="${pilotId}"]`);
  const note = noteInput ? /** @type {HTMLInputElement} */ (noteInput).value : "";

  busy = true;
  try {
    await finalizeAdoption(pilotId, note);
    showToast("Adoption finalized — research marked as Adopted.");
    root.dispatchEvent(new CustomEvent("government-needs-changed"));
    await refreshAdoptionWorkflow(root);
  } catch (err) {
    showToast(err instanceof Error ? err.message : "Could not finalize adoption.");
  } finally {
    busy = false;
  }
}
