/**
 * DOST portal — commercialization referral and facilitation (Phase 10).
 */
import {
  commercializationBadgeClass,
  commercializationStatusLabel,
  interestTypeLabel,
} from "../../shared/js/commercialization-logic.js";
import {
  approveNda,
  canUseDostCommercialization,
  finalizeAgreement,
  listDostCommercializationCases,
  referToCommercialization,
  verifyRightsDost,
} from "../../shared/js/commercialization-service.js";
import { listMatchCandidates } from "../../shared/js/dost-evaluation-service.js";
import { showToast } from "../../shared/js/ui.js";

/** @type {boolean} */
let busy = false;

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

/**
 * @param {HTMLElement} root
 */
export async function refreshCommercializationReferrals(root) {
  const mount = root.querySelector("[data-commercialization-referrals]");
  if (!mount) return;

  const candidates = (await listMatchCandidates()).filter((c) =>
    ["eligible", "shortlisted"].includes(c.status)
  );

  if (!candidates.length) {
    mount.innerHTML = `<p class="text-body-soft">No eligible research for commercialization referral.</p>`;
    return;
  }

  mount.innerHTML = candidates
    .map(
      (c) => `
    <div class="queue-row">
      <div>
        <p class="queue-row__title">${escapeHtml(c.title)}</p>
        <p class="queue-row__meta">${escapeHtml(c.field_of_study ?? "—")} · ${c.metadata?.commercialization_referral ? "Referred" : "Not referred"}</p>
      </div>
      <button type="button" class="button-soft" data-refer-commercial="${c.id}" ${c.metadata?.commercialization_referral ? "disabled" : ""}>
        Refer to TAPI
      </button>
    </div>`
    )
    .join("");
}

/**
 * @param {HTMLElement} root
 */
export async function refreshCommercializationCases(root) {
  const mount = root.querySelector("[data-commercialization-cases]");
  if (!mount) return;

  const cases = await listDostCommercializationCases();
  if (!cases.length) {
    mount.innerHTML = `<p class="text-body-soft">No company commercialization cases yet.</p>`;
    return;
  }

  mount.innerHTML = cases
    .map((c) => {
      const sub = c.research_submissions;
      const rights = c.rights_verification ?? {};
      return `
    <article class="information-card mb-md">
      <p class="queue-row__title">${escapeHtml(sub?.title ?? "Research")}</p>
      <p class="queue-row__meta">${escapeHtml(c.organizations?.name ?? "Company")} · ${escapeHtml(commercializationStatusLabel(c.status))}${c.interest_type ? ` · ${escapeHtml(interestTypeLabel(c.interest_type))}` : ""}</p>
      <div class="queue-row__tags mt-sm mb-md">
        <span class="status-badge ${commercializationBadgeClass(c.status)}">${escapeHtml(commercializationStatusLabel(c.status))}</span>
        <span class="status-badge">Student ${rights.student ? "✓" : "—"}</span>
        <span class="status-badge">DOST ${rights.dost ? "✓" : "—"}</span>
      </div>
      <div class="button-row">
        ${c.status === "nda_pending" ? `<button type="button" class="button-primary" data-approve-nda="${c.id}">Approve NDA</button>` : ""}
        ${c.status === "rights_verification" && !rights.dost ? `<button type="button" class="button-soft" data-verify-dost="${c.id}">Verify rights (DOST)</button>` : ""}
        ${c.status === "negotiation" ? `<button type="button" class="button-primary" data-finalize-agreement="${c.id}">Record agreement</button>` : ""}
      </div>
    </article>`;
    })
    .join("");
}

/**
 * @param {HTMLElement} root
 */
export async function refreshCommercializationPanel(root) {
  await Promise.all([refreshCommercializationReferrals(root), refreshCommercializationCases(root)]);
}

/**
 * @param {HTMLElement} root
 * @param {{ demo: boolean }} guard
 */
export async function initCommercializationPanel(root, guard) {
  if (guard.demo || !(await canUseDostCommercialization())) return;

  root.addEventListener("click", async (e) => {
    if (busy) return;

    const referBtn = e.target.closest("[data-refer-commercial]");
    if (referBtn) {
      busy = true;
      try {
        await referToCommercialization(referBtn.dataset.referCommercial);
        showToast("Referred to DOST-TAPI commercialization track.");
        await refreshCommercializationPanel(root);
        root.dispatchEvent(new CustomEvent("dost-queues-changed"));
      } catch (err) {
        showToast(err.message || "Could not refer.");
      } finally {
        busy = false;
      }
      return;
    }

    const ndaBtn = e.target.closest("[data-approve-nda]");
    if (ndaBtn) {
      busy = true;
      try {
        await approveNda(ndaBtn.dataset.approveNda);
        showToast("NDA approved — company may submit expression of interest.");
        await refreshCommercializationPanel(root);
      } catch (err) {
        showToast(err.message || "Could not approve NDA.");
      } finally {
        busy = false;
      }
      return;
    }

    const verifyBtn = e.target.closest("[data-verify-dost]");
    if (verifyBtn) {
      busy = true;
      try {
        const updated = await verifyRightsDost(verifyBtn.dataset.verifyDost);
        showToast(updated.status === "negotiation" ? "Rights verified — negotiation opened." : "DOST rights verification recorded.");
        await refreshCommercializationPanel(root);
      } catch (err) {
        showToast(err.message || "Could not verify rights.");
      } finally {
        busy = false;
      }
      return;
    }

    const finalizeBtn = e.target.closest("[data-finalize-agreement]");
    if (finalizeBtn) {
      const summary = window.prompt("Final agreement summary (obligations, revenue share, term):");
      if (!summary) return;
      busy = true;
      try {
        await finalizeAgreement(finalizeBtn.dataset.finalizeAgreement, summary);
        showToast("Agreement recorded.");
        await refreshCommercializationPanel(root);
      } catch (err) {
        showToast(err.message || "Could not record agreement.");
      } finally {
        busy = false;
      }
    }
  });

  await refreshCommercializationPanel(root);
}
