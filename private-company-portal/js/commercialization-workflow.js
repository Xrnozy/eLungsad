/**
 * Private company portal — live commercialization workflow (Phase 10).
 */
import {
  commercializationBadgeClass,
  commercializationStatusLabel,
  interestTypeLabel,
  requiresNda,
} from "../../shared/js/commercialization-logic.js";
import {
  canUseLiveCommercialization,
  getCompanyDashboardStats,
  listCaseMessages,
  listCompanyCases,
  listDiscoverableResearch,
  postNegotiationMessage,
  proposeAgreement,
  submitExpressionOfInterest,
  submitNdaRequest,
} from "../../shared/js/commercialization-service.js";
import { showToast } from "../../shared/js/ui.js";

/** @type {boolean} */
let busy = false;

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

function visibilityBadge(visibility) {
  if (visibility === "protected_access") {
    return `<span class="status-badge status-badge--review">Protected access</span>`;
  }
  return `<span class="status-badge status-badge--success">Public summary</span>`;
}

function initInterestTypeSelect(root) {
  const select = root.querySelector("[data-modern-select]");
  const trigger = select?.querySelector("[data-modern-select-trigger]");
  const menu = select?.querySelector("[data-modern-select-menu]");
  const input = root.querySelector("#eoi-type");
  const value = select?.querySelector("[data-modern-select-value]");
  if (!select || !trigger || !menu || !input || !value || select.dataset.initialized) return;
  select.dataset.initialized = "true";

  const options = [...select.querySelectorAll("[data-modern-select-option]")];
  const close = () => {
    select.classList.remove("modern-select--open");
    trigger.setAttribute("aria-expanded", "false");
  };
  const open = () => {
    select.classList.add("modern-select--open");
    trigger.setAttribute("aria-expanded", "true");
  };
  const choose = (option) => {
    input.value = option.dataset.modernSelectOption;
    value.textContent = option.textContent.trim();
    options.forEach((item) => {
      const selected = item === option;
      item.classList.toggle("modern-select__option--selected", selected);
      item.setAttribute("aria-selected", String(selected));
    });
    close();
    trigger.focus();
  };

  trigger.addEventListener("click", () => {
    if (select.classList.contains("modern-select--open")) close();
    else open();
  });
  options.forEach((option) => option.addEventListener("click", () => choose(option)));
  select.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      close();
      trigger.focus();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      open();
      const current = Math.max(0, options.findIndex((option) => option.getAttribute("aria-selected") === "true"));
      const step = event.key === "ArrowDown" ? 1 : -1;
      options[(current + step + options.length) % options.length].focus();
    } else if (event.key === "Enter" && event.target.matches("[data-modern-select-option]")) {
      event.preventDefault();
      choose(event.target);
    }
  });
  document.addEventListener("click", (event) => {
    if (!select.contains(event.target)) close();
  });
}

/**
 * @param {HTMLElement} root
 */
export async function refreshCompanyDashboard(root) {
  const stats = await getCompanyDashboardStats();
  const map = {
    discoverable: stats.discoverable,
    "nda-pending": stats.ndaPending,
    eoi: stats.eoiCount,
    negotiations: stats.activeNegotiations,
  };

  root.querySelectorAll("[data-company-stat]").forEach((el) => {
    const key = el.dataset.companyStat;
    if (key && map[key] != null) el.textContent = String(map[key]);
  });

  const recMount = root.querySelector("[data-company-recommended]");
  if (!recMount) return;

  const items = (await listDiscoverableResearch()).slice(0, 2);
  if (!items.length) {
    recMount.innerHTML = `<p class="text-body-soft">No discoverable research yet. DOST must mark submissions eligible with permitted visibility.</p>`;
    return;
  }

  recMount.innerHTML = items
    .map(
      (r) => `
    <div class="discovery-card${requiresNda(r.visibility) ? " discovery-card--protected" : ""}">
      <div class="discovery-card__icon" data-icon="${requiresNda(r.visibility) ? "visibility" : "research"}"></div>
      <div>
        <p class="queue-row__title">${escapeHtml(r.title)}</p>
        <p class="queue-row__meta">${escapeHtml(r.organizations?.name ?? "—")} · ${escapeHtml(r.field_of_study ?? "Research")}</p>
        <div class="queue-row__tags mt-md">${visibilityBadge(r.visibility)}</div>
      </div>
      <button type="button" class="button-soft" data-module-jump="discovery">Browse</button>
    </div>`
    )
    .join("");

  const pendingMount = root.querySelector("[data-company-pending-case]");
  if (pendingMount) {
    const cases = await listCompanyCases();
    const pending = cases.find((c) => ["nda_pending", "rights_verification", "negotiation"].includes(c.status));
    if (!pending) {
      pendingMount.innerHTML = `<p class="text-body-soft">No active commercialization requests.</p>`;
    } else {
      const sub = pending.research_submissions;
      pendingMount.innerHTML = `
        <p class="queue-row__title">${escapeHtml(sub?.title ?? "Research")}</p>
        <p class="queue-row__meta mb-md">${escapeHtml(commercializationStatusLabel(pending.status))}</p>
        <span class="status-badge ${commercializationBadgeClass(pending.status)}">${escapeHtml(commercializationStatusLabel(pending.status))}</span>`;
    }
  }
}

/**
 * @param {HTMLElement} root
 */
export async function refreshDiscovery(root) {
  const mount = root.querySelector("[data-discovery-live]");
  if (!mount) return;

  const items = await listDiscoverableResearch();
  if (!items.length) {
    mount.innerHTML = `
      <div class="empty-state">
        <p class="empty-state__title">No discoverable research</p>
        <p class="empty-state__text">Eligible research with public or protected visibility appears here after DOST evaluation.</p>
      </div>`;
    return;
  }

  mount.innerHTML = items
    .map(
      (r) => `
    <div class="discovery-card${requiresNda(r.visibility) ? " discovery-card--protected" : ""}">
      <div class="discovery-card__icon" data-icon="research"></div>
      <div>
        <p class="queue-row__title">${escapeHtml(r.title)}</p>
        <p class="queue-row__meta">${escapeHtml(r.abstract?.slice(0, 120) ?? "—")}</p>
        <div class="queue-row__tags mt-md">${visibilityBadge(r.visibility)}</div>
      </div>
      ${
        requiresNda(r.visibility)
          ? `<button type="button" class="button-primary" data-request-nda="${r.id}">Request access</button>`
          : `<button type="button" class="button-soft" data-express-interest="${r.id}">Express interest</button>`
      }
    </div>`
    )
    .join("");
}

/**
 * @param {HTMLElement} root
 */
export async function refreshAccessForm(root) {
  const select = root.querySelector("#nda-research");
  if (!select) return;

  const items = (await listDiscoverableResearch()).filter((r) => requiresNda(r.visibility));
  select.innerHTML =
    items.map((r) => `<option value="${r.id}">${escapeHtml(r.title)}</option>`).join("") ||
    `<option value="">No protected research available</option>`;
}

/**
 * @param {HTMLElement} root
 */
export async function refreshInterestPanel(root) {
  const mount = root.querySelector("[data-interest-live]");
  if (!mount) return;

  const cases = await listCompanyCases();
  const approved = cases.filter((c) => ["nda_approved", "rights_verification", "negotiation", "agreement_signed"].includes(c.status));

  if (!approved.length) {
    mount.innerHTML = `<p class="text-body-soft">Complete protected access approval or browse public summaries in Discovery.</p>`;
    return;
  }

  mount.innerHTML = approved
    .map(
      (c) => `
    <div class="queue-row mb-md">
      <div>
        <p class="queue-row__title">${escapeHtml(c.research_submissions?.title ?? "Research")}</p>
        <p class="queue-row__meta">${escapeHtml(commercializationStatusLabel(c.status))}</p>
      </div>
      ${
        c.status === "nda_approved"
          ? `<button type="button" class="button-primary" data-eoi-case="${c.id}">Submit EOI</button>`
          : `<span class="status-badge ${commercializationBadgeClass(c.status)}">${escapeHtml(commercializationStatusLabel(c.status))}</span>`
      }
    </div>`
    )
    .join("");
}

/**
 * @param {HTMLElement} root
 */
export async function refreshAgreements(root) {
  const mount = root.querySelector("[data-agreements-live]");
  if (!mount) return;

  const cases = await listCompanyCases();
  const active = cases.filter((c) => ["negotiation", "agreement_signed"].includes(c.status));

  if (!active.length) {
    mount.innerHTML = `
      <div class="empty-state">
        <div class="empty-state__icon" data-icon="empty"></div>
        <p class="empty-state__title">No agreements in progress</p>
        <p class="empty-state__text">Negotiations and recorded agreements appear here after rights verification.</p>
      </div>`;
    return;
  }

  const parts = await Promise.all(
    active.map(async (c) => {
      const messages = c.status === "negotiation" ? await listCaseMessages(c.id) : [];
      return `
      <article class="information-card mb-lg" data-case-panel="${c.id}">
        <p class="queue-row__title">${escapeHtml(c.research_submissions?.title ?? "Research")}</p>
        <p class="queue-row__meta mb-md">${escapeHtml(commercializationStatusLabel(c.status))}${c.interest_type ? ` · ${escapeHtml(interestTypeLabel(c.interest_type))}` : ""}</p>
        ${
          c.agreement_summary
            ? `<p class="text-body-soft mb-md"><strong>Agreement:</strong> ${escapeHtml(c.agreement_summary)}</p>`
            : ""
        }
        ${
          c.status === "negotiation"
            ? `<div class="activity-timeline mb-md">
                ${messages.map((m) => `<p class="activity-timeline__title">${escapeHtml(m.profiles?.display_name ?? "Participant")}: ${escapeHtml(m.body)}</p>`).join("")}
              </div>
              <div class="form-field">
                <label for="nego-${c.id}">Negotiation message</label>
                <textarea id="nego-${c.id}" class="text-input" rows="2" data-nego-input="${c.id}" style="min-height:60px;padding-top:12px"></textarea>
              </div>
              <button type="button" class="button-soft mr-sm" data-post-nego="${c.id}">Post message</button>
              <button type="button" class="button-primary" data-propose-agreement="${c.id}">Propose agreement terms</button>`
            : `<span class="status-badge status-badge--success">Agreement recorded</span>`
        }
      </article>`;
    })
  );

  mount.innerHTML = parts.join("");
}

/**
 * @param {HTMLElement} root
 */
export async function refreshAllCompanyModules(root) {
  await Promise.all([
    refreshCompanyDashboard(root),
    refreshDiscovery(root),
    refreshAccessForm(root),
    refreshInterestPanel(root),
    refreshAgreements(root),
  ]);
  const { applyIcons } = await import("../../shared/js/icons.js");
  applyIcons(root);
}

/**
 * @param {HTMLElement} root
 * @param {{ demo: boolean }} guard
 */
export async function initCommercializationWorkflow(root, guard) {
  initInterestTypeSelect(root);
  if (guard.demo || !(await canUseLiveCommercialization())) return;

  root.addEventListener("click", (e) => handleClick(e, root));
  await refreshAllCompanyModules(root);
}

/**
 * @param {MouseEvent} e
 * @param {HTMLElement} root
 */
async function handleClick(e, root) {
  if (busy) return;

  const ndaBtn = e.target.closest("[data-request-nda]");
  if (ndaBtn) {
    root.querySelector('.sidebar-nav-item[data-module="access"]')?.click();
    const select = root.querySelector("#nda-research");
    if (select) select.value = ndaBtn.dataset.requestNda;
    return;
  }

  const expressBtn = e.target.closest("[data-express-interest]");
  if (expressBtn) {
    busy = true;
    try {
      await submitExpressionOfInterest({ submissionId: expressBtn.dataset.expressInterest, interestType: "licensing" });
      showToast("Expression of interest submitted — rights holders notified.");
      await refreshAllCompanyModules(root);
    } catch (err) {
      showToast(err.message || "Could not submit interest.");
    } finally {
      busy = false;
    }
    return;
  }

  if (e.target.closest("[data-submit-nda]")) {
    const select = root.querySelector("#nda-research");
    const purpose = root.querySelector("#nda-purpose")?.value ?? "";
    if (!select?.value) {
      showToast("Select a research record.");
      return;
    }
    busy = true;
    try {
      await submitNdaRequest({ submissionId: select.value, purpose });
      showToast("NDA request submitted — awaiting DOST and rights-holder review.");
      await refreshAllCompanyModules(root);
    } catch (err) {
      showToast(err.message || "Could not submit NDA request.");
    } finally {
      busy = false;
    }
    return;
  }

  const eoiBtn = e.target.closest("[data-eoi-case]");
  if (eoiBtn) {
    const interestType = root.querySelector("#eoi-type")?.value ?? "licensing";
    const caseRow = (await listCompanyCases()).find((c) => c.id === eoiBtn.dataset.eoiCase);
    if (!caseRow?.research_submissions?.id) return;
    busy = true;
    try {
      await submitExpressionOfInterest({
        submissionId: caseRow.research_submissions.id,
        interestType,
      });
      showToast("Expression of interest submitted.");
      await refreshAllCompanyModules(root);
    } catch (err) {
      showToast(err.message || "Could not submit EOI.");
    } finally {
      busy = false;
    }
    return;
  }

  const postNego = e.target.closest("[data-post-nego]");
  if (postNego) {
    const body = root.querySelector(`[data-nego-input="${postNego.dataset.postNego}"]`)?.value ?? "";
    busy = true;
    try {
      await postNegotiationMessage({ caseId: postNego.dataset.postNego, body });
      showToast("Message posted.");
      await refreshAllCompanyModules(root);
    } catch (err) {
      showToast(err.message || "Could not post message.");
    } finally {
      busy = false;
    }
    return;
  }

  const proposeBtn = e.target.closest("[data-propose-agreement]");
  if (proposeBtn) {
    const summary = window.prompt("Proposed agreement terms (licensing scope, revenue share, obligations):");
    if (!summary) return;
    busy = true;
    try {
      await proposeAgreement({ caseId: proposeBtn.dataset.proposeAgreement, summary });
      showToast("Agreement terms proposed — awaiting DOST facilitation.");
      await refreshAllCompanyModules(root);
    } catch (err) {
      showToast(err.message || "Could not propose agreement.");
    } finally {
      busy = false;
    }
  }
}
