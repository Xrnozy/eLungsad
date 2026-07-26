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

async function openAgreementDialog(root, caseId) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay modal-overlay--open agreement-dialog";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-labelledby", "agreement-dialog-title");
  overlay.innerHTML = `
    <div class="agreement-dialog__panel">
      <div class="agreement-dialog__header">
        <div class="agreement-dialog__icon" data-icon="research" aria-hidden="true"></div>
        <div>
          <p class="agreement-dialog__eyebrow">Facilitated negotiation</p>
          <h2 id="agreement-dialog-title" class="agreement-dialog__title">Record final agreement</h2>
        </div>
        <button type="button" class="agreement-dialog__close" data-agreement-cancel aria-label="Close agreement dialog">&times;</button>
      </div>
      <p class="agreement-dialog__intro">Summarize the terms accepted by the parties. This records the outcome and does not replace the signed legal agreement.</p>
      <div class="agreement-dialog__guidance" aria-label="Include in the summary">
        <span>Obligations</span><span>Revenue share</span><span>Agreement term</span>
      </div>
      <label class="agreement-dialog__label" for="agreement-summary">Agreement summary</label>
      <textarea id="agreement-summary" class="agreement-dialog__textarea" rows="6" maxlength="2000" placeholder="Example: Company will fund pilot production and field testing. Net licensing revenue will be shared according to the signed schedule. Initial term is three years, subject to annual review."></textarea>
      <div class="agreement-dialog__field-meta">
        <p class="agreement-dialog__error hidden" data-agreement-error role="alert"></p>
        <span data-agreement-count>0 / 2000</span>
      </div>
      <div class="agreement-dialog__notice">Only record an agreement after student, rights-holder, company, and DOST requirements are complete.</div>
      <div class="agreement-dialog__actions">
        <button type="button" class="button-secondary" data-agreement-cancel>Cancel</button>
        <button type="button" class="button-primary" data-agreement-submit>Record agreement</button>
      </div>
    </div>`;

  const textarea = overlay.querySelector("#agreement-summary");
  const errorEl = overlay.querySelector("[data-agreement-error]");
  const submitBtn = overlay.querySelector("[data-agreement-submit]");
  const countEl = overlay.querySelector("[data-agreement-count]");
  const close = () => overlay.remove();
  const showError = (message) => {
    if (!errorEl) return;
    errorEl.textContent = message;
    errorEl.classList.remove("hidden");
    textarea?.focus();
  };

  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) close();
  });
  overlay.querySelectorAll("[data-agreement-cancel]").forEach((button) => button.addEventListener("click", close));
  overlay.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close();
  });
  textarea?.addEventListener("input", () => {
    if (countEl) countEl.textContent = `${textarea.value.length} / 2000`;
    errorEl?.classList.add("hidden");
  });
  submitBtn?.addEventListener("click", async () => {
    const summary = textarea?.value.trim() ?? "";
    if (summary.length < 20) {
      showError("Add at least 20 characters describing the agreed terms.");
      return;
    }
    busy = true;
    submitBtn.disabled = true;
    submitBtn.textContent = "Recording…";
    try {
      await finalizeAgreement(caseId, summary);
      close();
      showToast("Agreement recorded.");
      await refreshCommercializationPanel(root);
    } catch (err) {
      showError(err.message || "Could not record agreement.");
      submitBtn.disabled = false;
      submitBtn.textContent = "Record agreement";
    } finally {
      busy = false;
    }
  });

  document.body.appendChild(overlay);
  const { applyIcons } = await import("../../shared/js/icons.js");
  applyIcons(overlay);
  textarea?.focus();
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
      void openAgreementDialog(root, finalizeBtn.dataset.finalizeAgreement);
    }
  });

  await refreshCommercializationPanel(root);
}
