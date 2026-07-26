/**
 * Simulated eGov co-author verification: preview → consent → face verify → auto-sign.
 */
import {
  getCoAuthorInviteDetail,
  getSubmissionDetail,
  truncateText,
  visibilityLabel,
} from "../../shared/js/submission-service.js";

const STEPS = ["preview", "consent", "face", "autosign"];
const STEP_LABELS = ["Review", "Consent", "Identity", "Signature"];

/** @type {HTMLElement | null} */
let root = null;

/** @type {(() => void) | null} */
let activeClose = null;

/** Close any open verification overlay (submitter or co-author). */
export function closeActiveVerifyFlow() {
  activeClose?.();
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

function progressHtml(active) {
  const pct = ((active + 1) / STEPS.length) * 100;
  return `
    <div class="submission-wizard__progress-wrap">
      <div class="submission-wizard__progress-track" role="progressbar"
        aria-valuenow="${active + 1}" aria-valuemin="1" aria-valuemax="${STEPS.length}">
        <div class="submission-wizard__progress-fill" style="width:${pct}%"></div>
      </div>
      <ol class="coauthor-verify__steps" aria-label="Verification steps">
        ${STEP_LABELS.map(
          (label, i) => `
          <li class="coauthor-verify__step${i < active ? " coauthor-verify__step--done" : ""}${i === active ? " coauthor-verify__step--active" : ""}">
            <span class="coauthor-verify__step-num">${i < active ? "✓" : i + 1}</span>
            <span>${label}</span>
          </li>`
        ).join("")}
      </ol>
    </div>`;
}

/**
 * @param {Object | null} detail
 * @param {string} fallbackTitle
 */
function submissionTitle(detail, fallbackTitle) {
  return detail?.submission?.title ?? fallbackTitle;
}

/** @typedef {'co_author' | 'submitter'} VerifyMode */

/**
 * @param {VerifyMode} mode
 * @param {string} entityId
 * @returns {Promise<object | null>}
 */
async function loadVerifyDetail(mode, entityId) {
  if (mode === "submitter") {
    const detail = await getSubmissionDetail(entityId);
    if (!detail) return null;
    const latestWithPaper = (detail.versions ?? []).find((v) => v.paper_file_path || v.document_hash);
    return {
      submission: detail.submission,
      versions: detail.versions ?? [],
      coAuthors: detail.coAuthors ?? [],
      hasPaper: Boolean(latestWithPaper),
      paperVersion: latestWithPaper?.version_number ?? detail.versions?.[0]?.version_number ?? null,
    };
  }
  return getCoAuthorInviteDetail(entityId);
}

/**
 * @param {{ mode: VerifyMode, entityId: string, submissionTitle?: string, onComplete: (metadata: object) => Promise<void> | void, onCancel?: () => void }} options
 */
function openVerifyFlow(options) {
  const {
    mode,
    entityId,
    submissionTitle: fallbackTitle = "Research submission",
    onComplete,
    onCancel,
  } = options;
  if (!entityId) return;

  const isSubmitter = mode === "submitter";
  const rootId = isSubmitter ? "submitter-verify" : "coauthor-verify";

  /** @type {{ step: number, faceState: 'idle' | 'loading' | 'success', busy: boolean, loading: boolean, detail: object | null, error: string | null }} */
  const state = { step: 0, faceState: "idle", busy: false, loading: true, detail: null, error: null };
  let closed = false;

  if (!root) {
    root = document.createElement("div");
    root.id = rootId;
    root.className = "coauthor-verify";
    root.hidden = true;
    root.setAttribute("aria-hidden", "true");
    const frame = document.querySelector(".mobile-frame");
    (frame || document.body).appendChild(root);
  } else {
    root.id = rootId;
  }

  const close = () => {
    closed = true;
    state.busy = false;
    root.classList.remove("coauthor-verify--open");
    root.hidden = true;
    root.setAttribute("aria-hidden", "true");
    if (activeClose === close) activeClose = null;
  };
  activeClose = close;

  const render = () => {
    if (closed) return;
    const stepId = STEPS[state.step];
    const title = submissionTitle(state.detail, fallbackTitle);
    const titles = isSubmitter
      ? {
          preview: "Submission review",
          consent: "Submitter attestation",
          face: "Verify your identity",
          autosign: "Electronic signature",
        }
      : {
          preview: "Research preview",
          consent: "Co-author participation",
          face: "Verify your identity",
          autosign: "Electronic signature",
        };
    const subtitles = isSubmitter
      ? {
          preview: "Review your submission before sending it for verification.",
          consent: "Attest that your submission is accurate before submitting.",
          face: "Simulated eGovPH identity check — no camera is used.",
          autosign: "Your submission will be signed via eGov PH auto-sign.",
        }
      : {
          preview: "Review this research before confirming your participation.",
          consent: "Review and accept before confirming authorship.",
          face: "Simulated eGovPH identity check — no camera is used.",
          autosign: "Your confirmation will be applied via eGov PH auto-sign.",
        };

    root.innerHTML = `
      <header class="submission-wizard__header">
        <div class="submission-wizard__topbar">
          <div class="submission-wizard__heading">
            <p class="submission-wizard__step-meta">Verification <span>${state.step + 1}</span> of ${STEPS.length}</p>
            <h1 class="submission-wizard__title">${titles[stepId]}</h1>
            <p class="submission-wizard__subtitle">${subtitles[stepId]}</p>
          </div>
          <button type="button" class="submission-wizard__close" aria-label="Close" data-verify-close>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>
        ${progressHtml(state.step)}
      </header>
      <div class="coauthor-verify__body" data-verify-panel></div>
      <footer class="submission-wizard__footer coauthor-verify__footer" data-verify-footer></footer>
    `;

    root.querySelector("[data-verify-close]")?.addEventListener("click", () => {
      close();
      onCancel?.();
    });

    const panel = root.querySelector("[data-verify-panel]");
    const footer = root.querySelector("[data-verify-footer]");
    if (!panel || !footer) return;

    if (state.loading) {
      panel.innerHTML = `
        <div class="coauthor-verify__card coauthor-verify__card--center">
          <span class="coauthor-verify__spinner" aria-hidden="true"></span>
          <p class="coauthor-verify__status">Loading research details…</p>
        </div>`;
      footer.innerHTML = "";
      return;
    }

    if (state.error && stepId === "preview") {
      panel.innerHTML = `
        <div class="coauthor-verify__card">
          <p class="coauthor-verify__preview-callout coauthor-verify__preview-callout--warn">
            ${escapeHtml(state.error)}
          </p>
          <p class="coauthor-verify__project-title">${escapeHtml(fallbackTitle)}</p>
          <p class="coauthor-verify__status">You can still continue, but full research details could not be loaded.</p>
        </div>`;
      footer.innerHTML = `
        <button type="button" class="submission-wizard__btn submission-wizard__btn--ghost" data-verify-decline>Cancel</button>
        <button type="button" class="submission-wizard__btn submission-wizard__btn--primary" data-verify-next>Continue anyway</button>`;
      root.querySelector("[data-verify-decline]")?.addEventListener("click", () => {
        close();
        onCancel?.();
      });
      root.querySelector("[data-verify-next]")?.addEventListener("click", () => {
        state.step += 1;
        render();
      });
      return;
    }

    if (stepId === "preview") {
      if (isSubmitter) renderSubmitterPreview(panel, state.detail, fallbackTitle);
      else renderPreview(panel, state.detail, fallbackTitle);
    } else if (stepId === "consent") renderConsent(panel, title, mode);
    else if (stepId === "face") renderFace(panel, state);
    else renderAutosign(panel, title, mode);

    const finishLabel = isSubmitter ? "Submit for verification" : "Complete confirmation";
    const finishBusyLabel = isSubmitter ? "Submitting…" : "Confirming…";

    footer.innerHTML =
      stepId === "preview"
        ? `<button type="button" class="submission-wizard__btn submission-wizard__btn--ghost" data-verify-decline>${isSubmitter ? "Back" : "Cancel"}</button>
           <button type="button" class="submission-wizard__btn submission-wizard__btn--primary" data-verify-next>${isSubmitter ? "Continue to attestation" : "Continue to consent"}</button>`
        : stepId === "consent"
          ? `<button type="button" class="submission-wizard__btn submission-wizard__btn--ghost" data-verify-decline>${isSubmitter ? "Back" : "Decline"}</button>
             <button type="button" class="submission-wizard__btn submission-wizard__btn--primary" data-verify-next disabled>${isSubmitter ? "I attest — continue" : "I agree — continue"}</button>`
          : stepId === "face"
            ? state.faceState === "success"
              ? `<button type="button" class="submission-wizard__btn submission-wizard__btn--primary submission-wizard__btn--block" data-verify-next>Continue</button>`
              : `<button type="button" class="submission-wizard__btn submission-wizard__btn--primary submission-wizard__btn--block" data-verify-face ${state.faceState === "loading" ? "disabled" : ""}>
                  ${state.faceState === "loading" ? "Verifying…" : "Verify identity"}
                 </button>`
            : `<button type="button" class="submission-wizard__btn submission-wizard__btn--primary submission-wizard__btn--block" data-verify-finish ${state.busy ? "disabled" : ""}>
                ${state.busy ? finishBusyLabel : finishLabel}
               </button>`;

    if (stepId === "consent") bindConsentGate(panel, root);

    root.querySelector("[data-verify-decline]")?.addEventListener("click", () => {
      close();
      onCancel?.();
    });

    root.querySelector("[data-verify-next]")?.addEventListener("click", () => {
      if (state.step < STEPS.length - 1) {
        state.step += 1;
        render();
      }
    });

    root.querySelector("[data-verify-face]")?.addEventListener("click", () => {
      if (state.faceState !== "idle") return;
      state.faceState = "loading";
      render();
      setTimeout(() => {
        state.faceState = "success";
        render();
      }, 1800);
    });

    root.querySelector("[data-verify-finish]")?.addEventListener("click", async () => {
      if (state.busy || closed) return;
      state.busy = true;
      render();
      const verifiedAt = new Date().toISOString();
      const metadata = {
        verified_at: verifiedAt,
        signature_method: "egov_autosign_sim",
        verification_flow: isSubmitter ? "submitter_egov_sim_v1" : "co_author_egov_sim_v1",
      };
      try {
        await onComplete(metadata);
      } catch {
        if (!closed) {
          state.busy = false;
          render();
        }
        return;
      }
      close();
    });
  };

  root.hidden = false;
  root.setAttribute("aria-hidden", "false");
  requestAnimationFrame(() => {
    root.classList.add("coauthor-verify--open");
    render();
  });

  loadVerifyDetail(mode, entityId)
    .then((detail) => {
      if (closed) return;
      state.loading = false;
      state.detail = detail;
      state.error = detail ? null : "Could not load research details.";
      render();
    })
    .catch((err) => {
      if (closed) return;
      state.loading = false;
      state.error = err?.message ?? "Could not load research details.";
      render();
    });
}

/**
 * @param {{ inviteId: string, submissionTitle?: string, onComplete: (metadata: object) => Promise<void> | void, onCancel?: () => void }} options
 */
export function openCoAuthorVerifyFlow(options) {
  openVerifyFlow({
    mode: "co_author",
    entityId: options.inviteId,
    submissionTitle: options.submissionTitle,
    onComplete: options.onComplete,
    onCancel: options.onCancel,
  });
}

/**
 * @param {{ submissionId: string, submissionTitle?: string, onComplete: (metadata: object) => Promise<void> | void, onCancel?: () => void }} options
 */
export function openSubmitterVerifyFlow(options) {
  openVerifyFlow({
    mode: "submitter",
    entityId: options.submissionId,
    submissionTitle: options.submissionTitle,
    onComplete: options.onComplete,
    onCancel: options.onCancel,
  });
}

/**
 * @param {HTMLElement} panel
 * @param {Object | null} detail
 * @param {string} fallbackTitle
 */
function renderPreview(panel, detail, fallbackTitle) {
  const sub = detail?.submission;
  const invite = detail?.invite;
  const title = sub?.title ?? fallbackTitle;
  const field = sub?.field_of_study?.trim() || "Not specified";
  const abstract = truncateText(sub?.abstract, 280);
  const submitter = detail?.studentName;
  const visibility = visibilityLabel(sub?.visibility);
  const roleLabel = invite?.display_name
    ? `Co-author — ${invite.display_name} (pending confirmation)`
    : "Co-author (pending confirmation)";
  const paperLabel = detail?.hasPaper
    ? `Research paper uploaded (v${detail.paperVersion ?? "?"})`
    : "No research paper uploaded yet";

  panel.innerHTML = `
    <div class="coauthor-verify__card coauthor-verify__preview">
      <p class="coauthor-verify__preview-callout">
        Review this research before confirming your participation.
      </p>
      <p class="coauthor-verify__project-label">Research project</p>
      <h2 class="coauthor-verify__project-title">${escapeHtml(title)}</h2>
      <dl class="coauthor-verify__meta-grid">
        <div class="coauthor-verify__meta-row">
          <dt>Field of study</dt>
          <dd>${escapeHtml(field)}</dd>
        </div>
        ${
          submitter
            ? `<div class="coauthor-verify__meta-row">
                <dt>Submitted by</dt>
                <dd>${escapeHtml(submitter)}</dd>
              </div>`
            : ""
        }
        <div class="coauthor-verify__meta-row">
          <dt>Visibility</dt>
          <dd><span class="coauthor-verify__badge">${escapeHtml(visibility)}</span></dd>
        </div>
        <div class="coauthor-verify__meta-row">
          <dt>Your role</dt>
          <dd><span class="coauthor-verify__badge coauthor-verify__badge--role">${escapeHtml(roleLabel)}</span></dd>
        </div>
        <div class="coauthor-verify__meta-row">
          <dt>Paper</dt>
          <dd class="${detail?.hasPaper ? "coauthor-verify__paper--yes" : "coauthor-verify__paper--no"}">${escapeHtml(paperLabel)}</dd>
        </div>
      </dl>
      ${
        abstract
          ? `<div class="coauthor-verify__abstract">
              <h3>Abstract</h3>
              <p>${escapeHtml(abstract)}</p>
            </div>`
          : `<p class="coauthor-verify__abstract-empty">No abstract provided yet.</p>`
      }
      <p class="coauthor-verify__preview-note">This is a read-only preview. You will confirm participation and complete simulated eGov verification on the next steps.</p>
    </div>`;
}

/**
 * @param {HTMLElement} panel
 * @param {Object | null} detail
 * @param {string} fallbackTitle
 */
function renderSubmitterPreview(panel, detail, fallbackTitle) {
  const sub = detail?.submission;
  const title = sub?.title ?? fallbackTitle;
  const field = sub?.field_of_study?.trim() || "Not specified";
  const abstract = truncateText(sub?.abstract, 280);
  const visibility = visibilityLabel(sub?.visibility);
  const coAuthors = detail?.coAuthors ?? [];
  const pending = coAuthors.filter((c) => c.status === "pending").length;
  const paperLabel = detail?.hasPaper
    ? `Research paper uploaded (v${detail.paperVersion ?? "?"})`
    : "No research paper uploaded yet";

  panel.innerHTML = `
    <div class="coauthor-verify__card coauthor-verify__preview">
      <p class="coauthor-verify__preview-callout">
        Review your submission before completing identity verification.
      </p>
      <p class="coauthor-verify__project-label">Research project</p>
      <h2 class="coauthor-verify__project-title">${escapeHtml(title)}</h2>
      <dl class="coauthor-verify__meta-grid">
        <div class="coauthor-verify__meta-row">
          <dt>Field of study</dt>
          <dd>${escapeHtml(field)}</dd>
        </div>
        <div class="coauthor-verify__meta-row">
          <dt>Visibility</dt>
          <dd><span class="coauthor-verify__badge">${escapeHtml(visibility)}</span></dd>
        </div>
        <div class="coauthor-verify__meta-row">
          <dt>Your role</dt>
          <dd><span class="coauthor-verify__badge coauthor-verify__badge--role">Primary submitter</span></dd>
        </div>
        <div class="coauthor-verify__meta-row">
          <dt>Co-authors</dt>
          <dd>${coAuthors.length} (${pending} pending confirmation)</dd>
        </div>
        <div class="coauthor-verify__meta-row">
          <dt>Paper</dt>
          <dd class="${detail?.hasPaper ? "coauthor-verify__paper--yes" : "coauthor-verify__paper--no"}">${escapeHtml(paperLabel)}</dd>
        </div>
      </dl>
      ${
        abstract
          ? `<div class="coauthor-verify__abstract">
              <h3>Abstract</h3>
              <p>${escapeHtml(abstract)}</p>
            </div>`
          : `<p class="coauthor-verify__abstract-empty">No abstract provided yet.</p>`
      }
      <p class="coauthor-verify__preview-note">This is a read-only preview. You will attest, verify your identity, and sign on the next steps before submitting.</p>
    </div>`;
}

/**
 * @param {HTMLElement} panel
 * @param {string} title
 * @param {VerifyMode} [mode]
 */
function renderConsent(panel, title, mode = "co_author") {
  const isSubmitter = mode === "submitter";
  const heading = isSubmitter ? "Submitter attestation" : "Co-author consent";
  const checkboxLabel = isSubmitter
    ? "I attest that this submission is accurate and agree to the verification steps."
    : "I consent to participate as a co-author and agree to the verification steps.";
  const items = isSubmitter
    ? `
        <li>You are the primary submitter and author of this research.</li>
        <li>All information, files, and co-author listings are accurate to the best of your knowledge.</li>
        <li>You agree to institutional review and any required co-author confirmations.</li>
        <li>You will complete identity verification and electronic signature (simulated eGov PH workflow).</li>
        <li>You understand this is a prototype — not an official government system.</li>`
    : `
        <li>You are a genuine co-author of this research and your participation is accurately represented.</li>
        <li>You agree to be listed with the displayed author order and visibility settings.</li>
        <li>You will complete identity verification and electronic signature (simulated eGov PH workflow).</li>
        <li>You understand this is a prototype — not an official government system.</li>`;
  const intro = isSubmitter ? "By submitting, you attest that:" : "By confirming, you attest that:";

  panel.innerHTML = `
    <div class="coauthor-verify__card coauthor-verify__consent" data-consent-section>
      <p class="coauthor-verify__project-label">Research project</p>
      <h2 class="coauthor-verify__project-title">${escapeHtml(title)}</h2>
      <div class="coauthor-verify__consent-header">
        <h3 class="coauthor-verify__consent-heading">${heading}</h3>
        <p class="coauthor-verify__scroll-hint" data-consent-hint>Scroll to read</p>
      </div>
      <div class="coauthor-verify__terms-scroll" data-consent-scroll>
        <p>${intro}</p>
        <ul>${items}</ul>
        <p class="coauthor-verify__egov-badge">
          <span class="coauthor-verify__egov-logo" aria-hidden="true">eGov</span>
          Identity &amp; signature simulation only
        </p>
        <div class="coauthor-verify__terms-end" data-consent-end aria-hidden="true"></div>
      </div>
      <label class="submission-terms__accept coauthor-verify__accept">
        <input type="checkbox" data-consent-check disabled>
        <span>${checkboxLabel}</span>
      </label>
    </div>`;
}

/**
 * @param {HTMLElement} scrollEl
 * @param {HTMLElement | null} termsEnd
 * @param {HTMLInputElement | null} acceptCheck
 * @param {HTMLElement | null} consentSection
 * @param {HTMLElement | null} hintEl
 * @param {HTMLButtonElement | null} nextBtn
 */
function bindConsentScrollGate(scrollEl, termsEnd, acceptCheck, consentSection, hintEl, nextBtn) {
  if (!scrollEl || !acceptCheck) return;

  const sync = () => {
    const fits = scrollEl.scrollHeight <= scrollEl.clientHeight + 2;
    let atEnd = fits;
    if (!fits && termsEnd) {
      const scrollRect = scrollEl.getBoundingClientRect();
      const endRect = termsEnd.getBoundingClientRect();
      atEnd = endRect.bottom <= scrollRect.bottom + 16;
    }

    const canAccept = atEnd;
    acceptCheck.disabled = !canAccept;
    consentSection?.classList.toggle("coauthor-verify__consent--ready", canAccept);
    if (hintEl) {
      hintEl.textContent = canAccept ? "Read complete" : "Scroll to read";
      hintEl.classList.toggle("coauthor-verify__scroll-hint--done", canAccept);
    }

    if (!canAccept && acceptCheck.checked) {
      acceptCheck.checked = false;
      if (nextBtn) nextBtn.disabled = true;
    } else if (nextBtn) {
      nextBtn.disabled = !acceptCheck.checked;
    }
  };

  scrollEl.addEventListener("scroll", sync, { passive: true });
  const ro = new ResizeObserver(sync);
  ro.observe(scrollEl);
  if (termsEnd) ro.observe(termsEnd);
  sync();
}

/**
 * @param {HTMLElement} panel
 * @param {HTMLElement} rootEl
 */
function bindConsentGate(panel, rootEl) {
  const scrollEl = panel.querySelector("[data-consent-scroll]");
  const termsEnd = panel.querySelector("[data-consent-end]");
  const consentSection = panel.querySelector("[data-consent-section]");
  const hintEl = panel.querySelector("[data-consent-hint]");
  const acceptCheck = panel.querySelector("[data-consent-check]");
  const nextBtn = rootEl.querySelector("[data-verify-next]");

  acceptCheck?.addEventListener("change", () => {
    if (nextBtn) nextBtn.disabled = !acceptCheck.checked;
  });

  bindConsentScrollGate(scrollEl, termsEnd, acceptCheck, consentSection, hintEl, nextBtn);
}

/**
 * @param {HTMLElement} panel
 * @param {{ faceState: string }} state
 */
function renderFace(panel, state) {
  const loading = state.faceState === "loading";
  const success = state.faceState === "success";

  panel.innerHTML = `
    <div class="coauthor-verify__card coauthor-verify__card--center">
      <div class="coauthor-verify__egov-header">
        <span class="coauthor-verify__egov-logo coauthor-verify__egov-logo--lg">eGovPH</span>
        <span class="coauthor-verify__egov-sub">Simulated identity verification</span>
      </div>
      <div class="coauthor-verify__camera${success ? " coauthor-verify__camera--success" : ""}${loading ? " coauthor-verify__camera--loading" : ""}" aria-hidden="true">
        ${success ? '<span class="coauthor-verify__check">✓</span>' : loading ? '<span class="coauthor-verify__spinner"></span>' : `
          <svg class="coauthor-verify__face-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <circle cx="12" cy="8" r="4"/><path d="M5 20c0-4 3.5-7 7-7s7 3 7 7"/>
          </svg>
          <span class="coauthor-verify__camera-hint">Position face in frame</span>`}
      </div>
      ${
        success
          ? `<p class="coauthor-verify__status coauthor-verify__status--success">Identity verified successfully</p>`
          : loading
            ? `<p class="coauthor-verify__status">Matching facial biometrics…</p>`
            : `<p class="coauthor-verify__status">Tap <strong>Verify identity</strong> to simulate eGovPH face match.</p>`
      }
    </div>`;
}

/**
 * @param {HTMLElement} panel
 * @param {string} title
 * @param {VerifyMode} [mode]
 */
function renderAutosign(panel, title, mode = "co_author") {
  const isSubmitter = mode === "submitter";
  const signMeta = isSubmitter
    ? "Research submission for verification"
    : "Co-author participation confirmation";
  const signNote = isSubmitter
    ? "Your electronic signature will be recorded with the submission. Tap <strong>Submit for verification</strong> to finalize."
    : "Your electronic signature will be recorded with the confirmation. Tap <strong>Complete confirmation</strong> to finalize.";
  const signedAt = new Date().toLocaleString("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  panel.innerHTML = `
    <div class="coauthor-verify__card">
      <div class="coauthor-verify__egov-header">
        <span class="coauthor-verify__egov-logo coauthor-verify__egov-logo--lg">eGovPH</span>
        <span class="coauthor-verify__egov-sub">Auto-sign simulation</span>
      </div>
      <div class="coauthor-verify__sign-preview">
        <div class="coauthor-verify__sign-stamp" aria-hidden="true">
          <span class="coauthor-verify__sign-check">✓</span>
          <span>Signed</span>
        </div>
        <p class="coauthor-verify__sign-doc">${escapeHtml(title)}</p>
        <p class="coauthor-verify__sign-meta">${signMeta}</p>
        <p class="coauthor-verify__sign-method">Method: <strong>eGov PH Auto-Sign</strong> (simulation)</p>
        <p class="coauthor-verify__sign-time">${escapeHtml(signedAt)}</p>
      </div>
      <p class="coauthor-verify__sign-note">${signNote}</p>
    </div>`;
}
