/**
 * Multi-step research submission wizard — Phase 05.
 */
import { showToast } from "../../shared/js/ui.js";
import { loadTermsMarkdown, markdownToHtml } from "../../shared/js/terms-loader.js";
import { openSubmitterVerifyFlow, closeActiveVerifyFlow } from "./submitter-verify.js";
import {
  addCoAuthor,
  createDraft,
  formatDocumentHash,
  formatRecordDate,
  getOrganizationName,
  getPaperDownloadUrl,
  getSubmissionDetail,
  removeCoAuthor,
  statusBadgeClass,
  statusLabel,
  submitForVerification,
  truncateId,
  updateSubmission,
  uploadPaperVersion,
  versionLabel,
  visibilityLabel,
} from "../../shared/js/submission-service.js";

const STEPS = ["details", "files", "authors", "visibility", "review", "submit"];
const STEP_LABELS = ["Details", "Files", "Authors", "Visibility", "Review", "Submit"];
const STEP_HINTS = [
  "Tell us about your research project.",
  "Upload your manuscript and optional prototype link.",
  "Invite co-authors to confirm their participation.",
  "Choose who can see your work during review.",
  "Review everything before you send it.",
  "Submit for institutional verification.",
];

/** @type {{ submissionId: string | null, step: number, onChange: (() => void) | null, termsAccepted: boolean, fileRequiredError: string | null }} */
const state = {
  submissionId: null,
  step: 0,
  onChange: null,
  termsAccepted: false,
  fileRequiredError: null,
};

function notifyViewsChanged() {
  state.onChange?.();
}

/** @type {HTMLElement | null} */
let root = null;

/**
 * @param {{ submissionId?: string, onChange?: () => void }} [options]
 */
export function openSubmissionWizard(options = {}) {
  state.submissionId = options.submissionId ?? null;
  state.step = 0;
  state.onChange = options.onChange ?? null;
  state.termsAccepted = false;
  state.fileRequiredError = null;

  if (!root) {
    root = document.getElementById("submission-wizard");
  }
  if (!root) return;

  root.hidden = false;
  root.classList.add("submission-wizard--open");
  render();
}

export function closeSubmissionWizard() {
  const onChange = state.onChange;
  root?.classList.remove("submission-wizard--open");
  root?.classList.remove("submission-wizard--submit");
  if (root) root.hidden = true;
  state.submissionId = null;
  state.step = 0;
  state.termsAccepted = false;
  state.fileRequiredError = null;
  onChange?.();
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

/**
 * @param {string} label
 * @param {string} valueHtml
 * @returns {string}
 */
function sheetMetaRow(label, valueHtml) {
  return `
    <div class="sheet-meta-row">
      <dt>${escapeHtml(label)}</dt>
      <dd>${valueHtml}</dd>
    </div>`;
}

const FILE_REQUIRED_MESSAGE =
  "A research paper (PDF) is required before you can proceed with submission.";

/**
 * @param {Awaited<ReturnType<typeof getSubmissionDetail>>} detail
 * @returns {boolean}
 */
function hasPaperUploaded(detail) {
  return Boolean(detail?.versions?.some((v) => v.paper_file_path || v.document_hash));
}

/**
 * @param {string} [message]
 */
function redirectToFilesStep(message = FILE_REQUIRED_MESSAGE) {
  closeActiveVerifyFlow();
  state.fileRequiredError = message;
  state.step = STEPS.indexOf("files");
  render();
}

function progressHtml(active) {
  const pct = ((active + 1) / STEPS.length) * 100;
  return `
    <div class="submission-wizard__progress-wrap">
      <div
        class="submission-wizard__progress-track"
        role="progressbar"
        aria-valuenow="${active + 1}"
        aria-valuemin="1"
        aria-valuemax="${STEPS.length}"
        aria-label="Submission progress, step ${active + 1} of ${STEPS.length}"
      >
        <div class="submission-wizard__progress-fill" style="width:${pct}%"></div>
      </div>
    </div>`;
}

async function render() {
  if (!root) return;
  const stepId = STEPS[state.step];
  const stepLabel = STEP_LABELS[state.step];
  const title = state.submissionId && state.step === 0 ? "Continue submission" : stepLabel;

  root.classList.toggle("submission-wizard--submit", state.step === STEPS.length - 1);

  root.innerHTML = `
    <header class="submission-wizard__header">
      <div class="submission-wizard__topbar">
        <div class="submission-wizard__heading">
          <p class="submission-wizard__step-meta">Step <span>${state.step + 1}</span> of ${STEPS.length}</p>
          <h1 class="submission-wizard__title">${escapeHtml(title)}</h1>
          <p class="submission-wizard__subtitle">${escapeHtml(STEP_HINTS[state.step])}</p>
        </div>
        <button type="button" class="submission-wizard__close" aria-label="Close" data-wizard-close>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12"/>
          </svg>
        </button>
      </div>
      ${progressHtml(state.step)}
    </header>
    <div class="submission-wizard__body" data-wizard-panel>
      <p class="submission-wizard__loading">Loading…</p>
    </div>
    <footer class="submission-wizard__footer">
      <button type="button" class="submission-wizard__btn submission-wizard__btn--ghost" data-wizard-back ${state.step === 0 ? "disabled" : ""}>Back</button>
      <button type="button" class="submission-wizard__btn submission-wizard__btn--primary" data-wizard-next
        ${state.step === STEPS.length - 1 && !state.termsAccepted ? "disabled" : ""}>
        ${state.step === STEPS.length - 1 ? "Submit for verification" : "Continue"}
      </button>
    </footer>
  `;

  root.querySelector("[data-wizard-close]")?.addEventListener("click", closeSubmissionWizard);
  root.querySelector("[data-wizard-back]")?.addEventListener("click", () => {
    if (state.step > 0) {
      if (STEPS[state.step] === "files") state.fileRequiredError = null;
      state.step -= 1;
      render();
    }
  });
  root.querySelector("[data-wizard-next]")?.addEventListener("click", () => handleNext());

  const panel = root.querySelector("[data-wizard-panel]");
  if (!panel) return;

  if (stepId === "details") await renderDetails(panel);
  else if (stepId === "files") await renderFiles(panel);
  else if (stepId === "authors") await renderAuthors(panel);
  else if (stepId === "visibility") await renderVisibility(panel);
  else if (stepId === "review") await renderReview(panel);
  else if (stepId === "submit") await renderSubmit(panel);
}

async function ensureSubmissionId(form) {
  if (state.submissionId) return state.submissionId;
  const title = form.querySelector('[name="title"]')?.value;
  const abstract = form.querySelector('[name="abstract"]')?.value;
  const field = form.querySelector('[name="field_of_study"]')?.value;
  const { id } = await createDraft({ title, abstract, field_of_study: field });
  state.submissionId = id;
  return id;
}

async function renderDetails(panel) {
  const detail = state.submissionId ? await getSubmissionDetail(state.submissionId) : null;
  const s = detail?.submission;

  panel.innerHTML = `
    <form class="submission-form" data-step-form="details">
      <div class="submission-form__card">
        <div class="form-field">
          <label for="sub-title">Research title</label>
          <input id="sub-title" name="title" class="submission-input" required maxlength="200"
            value="${escapeHtml(s?.title ?? "")}" placeholder="Smart Irrigation for Smallholder Farms">
        </div>
        <div class="form-field">
          <label for="sub-field">Field of study</label>
          <input id="sub-field" name="field_of_study" class="submission-input"
            value="${escapeHtml(s?.field_of_study ?? "")}" placeholder="Agricultural Engineering">
        </div>
        <div class="form-field">
          <label for="sub-abstract">Abstract</label>
          <textarea id="sub-abstract" name="abstract" class="submission-input submission-input--textarea" rows="5"
            placeholder="Brief summary of your research problem, method, and expected impact.">${escapeHtml(s?.abstract ?? "")}</textarea>
        </div>
      </div>
    </form>`;
}

async function renderFiles(panel) {
  const detail = state.submissionId ? await getSubmissionDetail(state.submissionId) : null;
  const latest = detail?.versions?.[0];
  const fileError = state.fileRequiredError;

  panel.innerHTML = `
    <form class="submission-form" data-step-form="files">
      <div class="submission-form__card">
        <div class="form-field">
          <label for="sub-paper">Research paper (PDF)</label>
          <label class="submission-file-drop${fileError ? " submission-file-drop--error" : ""}" for="sub-paper">
            <span class="submission-file-drop__icon" aria-hidden="true">↑</span>
            <span class="submission-file-drop__title">Tap to upload PDF</span>
            <span class="submission-file-drop__hint">Required before final submit</span>
            <input id="sub-paper" name="paper" type="file" accept="application/pdf,.pdf" class="submission-file-drop__input">
          </label>
          ${
            fileError
              ? `<p class="submission-file-required-error" role="alert">${escapeHtml(fileError)}</p>`
              : ""
          }
        </div>
        ${
          latest
            ? `<div class="submission-file-card">
                <p class="submission-file-card__label">Current version</p>
                <p class="submission-file-card__title">Version ${latest.version_number} on file</p>
                <p class="submission-file-card__hash text-mono-truncate" title="${escapeHtml(latest.document_hash ?? "")}">${escapeHtml(formatDocumentHash(latest.document_hash) ?? "Hash pending")}</p>
              </div>`
            : ""
        }
        <div class="form-field">
          <label for="sub-prototype">Prototype or demo URL <span class="submission-optional">(optional)</span></label>
          <input id="sub-prototype" name="prototype_url" class="submission-input" type="url"
            value="${escapeHtml(latest?.prototype_url ?? "")}" placeholder="https://demo.example.com">
        </div>
      </div>
    </form>`;
}

async function renderAuthors(panel) {
  const detail = state.submissionId ? await getSubmissionDetail(state.submissionId) : null;
  const authors = detail?.coAuthors ?? [];

  panel.innerHTML = `
    <div class="submission-form" data-step-form="authors">
      <ul class="submission-coauthor-list">
        ${
          authors.length
            ? authors
                .map(
                  (a) => `
            <li class="submission-coauthor-item">
              <div class="submission-coauthor-item__avatar" aria-hidden="true">${escapeHtml(a.display_name.charAt(0))}</div>
              <div class="submission-coauthor-item__body">
                <p class="submission-coauthor-item__name">${escapeHtml(a.display_name)}</p>
                <p class="submission-coauthor-item__email">${escapeHtml(a.email)}</p>
              </div>
              <span class="submission-coauthor-item__status">${escapeHtml(a.status)}</span>
              <button type="button" class="submission-coauthor-item__remove" data-remove-coauthor="${a.id}" aria-label="Remove">×</button>
            </li>`
                )
                .join("")
            : `<li class="submission-empty-hint">No co-authors yet — add collaborators below.</li>`
        }
      </ul>
      <div class="submission-form__card">
        <div class="form-field">
          <label for="co-name">Co-author name</label>
          <input id="co-name" class="submission-input" name="co_name" placeholder="Juan Dela Cruz">
        </div>
        <div class="form-field">
          <label for="co-email">Co-author email</label>
          <input id="co-email" class="submission-input" name="co_email" type="email" placeholder="juan.delacruz@umak.edu.ph">
        </div>
        <button type="button" class="submission-wizard__btn submission-wizard__btn--secondary submission-wizard__btn--block" data-add-coauthor>Add co-author</button>
      </div>
    </div>`;

  panel.querySelector("[data-add-coauthor]")?.addEventListener("click", async () => {
    if (!state.submissionId) {
      showToast("Save details first — go back to step 1.");
      return;
    }
    const name = panel.querySelector('[name="co_name"]')?.value;
    const email = panel.querySelector('[name="co_email"]')?.value;
    try {
      const result = await addCoAuthor(state.submissionId, { display_name: name, email });
      showToast(
        result?.linked
          ? `Invitation sent to ${email}.`
          : `Invite saved for ${email} — they'll be notified when they register with that email.`
      );
      await renderAuthors(panel);
      notifyViewsChanged();
    } catch (err) {
      showToast(err.message || "Could not add co-author.");
    }
  });

  panel.querySelectorAll("[data-remove-coauthor]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!state.submissionId) return;
      try {
        await removeCoAuthor(state.submissionId, btn.dataset.removeCoauthor);
        await renderAuthors(panel);
        notifyViewsChanged();
      } catch (err) {
        showToast(err.message || "Could not remove co-author.");
      }
    });
  });
}

async function renderVisibility(panel) {
  const detail = state.submissionId ? await getSubmissionDetail(state.submissionId) : null;
  const current = detail?.submission?.visibility ?? "confidential_review";

  const options = [
    { value: "public_summary", label: "Public summary", desc: "Title and abstract only for discovery." },
    { value: "protected_access", label: "Protected access", desc: "Full text after approval request." },
    { value: "confidential_review", label: "Confidential review", desc: "Visible only to reviewers and your institution." },
    { value: "full_public", label: "Full public", desc: "Open access after endorsement." },
  ];

  panel.innerHTML = `
    <form class="submission-form" data-step-form="visibility">
      <fieldset class="submission-visibility-options">
        <legend class="sr-only">Visibility level</legend>
        ${options
          .map(
            (o) => `
          <label class="submission-visibility-option${current === o.value ? " submission-visibility-option--selected" : ""}">
            <input type="radio" name="visibility" value="${o.value}" ${current === o.value ? "checked" : ""}>
            <span class="submission-visibility-option__content">
              <strong class="submission-visibility-option__title">${o.label}</strong>
              <span class="submission-visibility-option__desc">${o.desc}</span>
            </span>
            <span class="submission-visibility-option__check" aria-hidden="true"></span>
          </label>`
          )
          .join("")}
      </fieldset>
    </form>`;

  panel.querySelectorAll('[name="visibility"]').forEach((input) => {
    input.addEventListener("change", () => {
      panel.querySelectorAll(".submission-visibility-option").forEach((opt) => {
        opt.classList.toggle(
          "submission-visibility-option--selected",
          opt.querySelector("input")?.checked
        );
      });
    });
  });
}

async function renderReview(panel) {
  const detail = state.submissionId ? await getSubmissionDetail(state.submissionId) : null;
  if (!detail) {
    panel.innerHTML = `<p class="text-body-soft">Complete the earlier steps first.</p>`;
    return;
  }
  const { submission, versions, coAuthors } = detail;
  const pending = coAuthors.filter((c) => c.status === "pending").length;

  panel.innerHTML = `
    <div class="submission-review">
      <div class="submission-review__hero">
        <p class="submission-review__label">Research title</p>
        <h2 class="submission-review__title">${escapeHtml(submission.title)}</h2>
        <p class="submission-review__field">${escapeHtml(submission.field_of_study || "Field not set")}</p>
      </div>
      <div class="submission-review__card">
        <p class="submission-review__abstract">${escapeHtml(submission.abstract || "No abstract yet.")}</p>
      </div>
      <ul class="submission-review__stats">
        <li><span>Paper</span><strong>${versions.length ? `v${versions[0].version_number} uploaded` : "Not uploaded"}</strong></li>
        <li><span>Co-authors</span><strong>${coAuthors.length} (${pending} pending)</strong></li>
        <li><span>Visibility</span><strong>${escapeHtml(submission.visibility?.replace(/_/g, " ") ?? "—")}</strong></li>
      </ul>
    </div>`;
}

function bindTermsScrollGate(scrollEl, termsEnd, acceptCheck, termsSection, hintEl, submitBtn) {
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
    termsSection?.classList.toggle("submission-terms--ready", canAccept);
    if (hintEl) {
      hintEl.textContent = canAccept ? "Read complete" : "Scroll to read";
      hintEl.classList.toggle("submission-terms__scroll-hint--done", canAccept);
    }

    if (!canAccept && acceptCheck.checked) {
      acceptCheck.checked = false;
      state.termsAccepted = false;
      if (submitBtn) submitBtn.disabled = true;
    }
  };

  scrollEl.addEventListener("scroll", sync, { passive: true });
  const ro = new ResizeObserver(sync);
  ro.observe(scrollEl);
  if (termsEnd) ro.observe(termsEnd);
  sync();
}

async function renderSubmit(panel) {
  const detail = state.submissionId ? await getSubmissionDetail(state.submissionId) : null;
  const hash = detail?.versions?.[0]?.document_hash;
  const hashNote = hash
    ? `SHA-256 on file · ${escapeHtml(hash.replace(/^sha256:/, "").slice(0, 12))}…`
    : "SHA-256 hash recorded when you upload your PDF";

  panel.innerHTML = `
    <div class="submission-step-submit">
      <div class="submission-submit-banner" role="status">
        <span class="submission-submit-banner__icon" aria-hidden="true">✓</span>
        <div class="submission-submit-banner__text">
          <p class="submission-submit-banner__title">Ready to submit</p>
          <p class="submission-submit-banner__hint">Accept the terms below to start institutional verification.</p>
          <p class="submission-submit-banner__hash-note">${hashNote}</p>
        </div>
      </div>
      <section class="submission-terms" aria-labelledby="submission-terms-heading" data-terms-section>
        <div class="submission-terms__header">
          <h3 class="submission-terms__heading" id="submission-terms-heading">Terms and conditions</h3>
          <p class="submission-terms__scroll-hint" data-terms-hint>Scroll to read</p>
        </div>
        <div class="submission-terms__body" data-terms-body>
          <p class="submission-terms__loading">Loading terms…</p>
        </div>
        <div class="submission-terms__end" data-terms-end aria-hidden="true"></div>
        <label class="submission-terms__accept">
          <input type="checkbox" data-terms-accept disabled ${state.termsAccepted ? "checked" : ""}>
          <span>I have read and agree to the terms and conditions</span>
        </label>
      </section>
    </div>`;

  const termsBody = panel.querySelector("[data-terms-body]");
  const termsEnd = panel.querySelector("[data-terms-end]");
  const termsSection = panel.querySelector("[data-terms-section]");
  const hintEl = panel.querySelector("[data-terms-hint]");
  const acceptCheck = panel.querySelector("[data-terms-accept]");
  const submitBtn = root?.querySelector("[data-wizard-next]");

  acceptCheck?.addEventListener("change", () => {
    state.termsAccepted = acceptCheck.checked;
    if (submitBtn) submitBtn.disabled = !state.termsAccepted;
  });

  try {
    const md = await loadTermsMarkdown();
    if (termsBody) termsBody.innerHTML = markdownToHtml(md);
    bindTermsScrollGate(panel, termsEnd, acceptCheck, termsSection, hintEl, submitBtn);
  } catch {
    if (termsBody) {
      termsBody.innerHTML = `<p class="submission-terms__error">Could not load terms. Please refresh and try again.</p>`;
    }
    if (submitBtn) submitBtn.disabled = true;
  }
}

async function handleNext() {
  const panel = root?.querySelector("[data-wizard-panel]");
  const form = panel?.querySelector("[data-step-form]");

  try {
    const stepId = STEPS[state.step];

    if (stepId === "details" && form) {
      const title = form.querySelector('[name="title"]')?.value?.trim();
      if (!title) {
        showToast("Enter a research title.");
        return;
      }
      const id = await ensureSubmissionId(form);
      await updateSubmission(id, {
        title,
        abstract: form.querySelector('[name="abstract"]')?.value?.trim() || null,
        field_of_study: form.querySelector('[name="field_of_study"]')?.value?.trim() || null,
      });
    }

    if (stepId === "files" && form) {
      if (!state.submissionId) {
        showToast("Complete details first.");
        state.step = 0;
        render();
        return;
      }
      const fileInput = form.querySelector('[name="paper"]');
      const file = fileInput?.files?.[0];
      const prototypeUrl = form.querySelector('[name="prototype_url"]')?.value;
      if (file) {
        await uploadPaperVersion(state.submissionId, file, { prototypeUrl });
        state.fileRequiredError = null;
        showToast("Paper uploaded and hashed.");
      }
    }

    if (stepId === "visibility" && form) {
      if (!state.submissionId) return;
      const visibility = form.querySelector('[name="visibility"]:checked')?.value;
      if (visibility) await updateSubmission(state.submissionId, { visibility });
    }

    if (stepId === "submit") {
      if (!state.submissionId) return;
      if (!state.termsAccepted) {
        showToast("Please read and accept the terms and conditions.");
        return;
      }
      const submissionId = state.submissionId;
      const detail = await getSubmissionDetail(submissionId);
      if (!hasPaperUploaded(detail)) {
        redirectToFilesStep();
        return;
      }
      openSubmitterVerifyFlow({
        submissionId,
        submissionTitle: detail?.submission?.title,
        onComplete: async (metadata) => {
          try {
            const { status } = await submitForVerification(submissionId, metadata);
            closeActiveVerifyFlow();
            closeSubmissionWizard();
            notifyViewsChanged();
            showToast(
              status === "co_author_pending"
                ? "Submitted — waiting for co-author confirmations."
                : "Submitted for school verification."
            );
          } catch (err) {
            closeActiveVerifyFlow();
            const message = err?.message ?? "";
            if (/upload|paper|pdf/i.test(message)) {
              redirectToFilesStep(FILE_REQUIRED_MESSAGE);
              return;
            }
            showToast(message || "Could not submit.");
            throw err;
          }
        },
      });
      return;
    }

    if (state.step < STEPS.length - 1) {
      state.step += 1;
      render();
      if (stepId === "details" || stepId === "files" || stepId === "visibility") {
        notifyViewsChanged();
      }
    }
  } catch (err) {
    showToast(err.message || "Something went wrong.");
  }
}

/**
 * @param {Array<{ display_name?: string, email?: string, status?: string }>} coAuthors
 * @returns {string}
 */
function coAuthorListHtml(coAuthors) {
  if (!coAuthors?.length) {
    return `<p class="research-detail__empty text-body-soft">No co-authors listed</p>`;
  }
  return `<ul class="research-detail__coauthor-list">
    ${coAuthors
      .map((c) => {
        const name = c.display_name?.trim() || c.email || "Co-author";
        const status = c.status ?? "pending";
        const statusClass =
          status === "confirmed"
            ? " research-detail__coauthor-status--confirmed"
            : status === "declined"
              ? " research-detail__coauthor-status--declined"
              : "";
        return `<li class="research-detail__coauthor">
          <span class="research-detail__coauthor-name">${escapeHtml(name)}</span>
          <span class="research-detail__coauthor-status${statusClass}">${escapeHtml(status.replace(/_/g, " "))}</span>
        </li>`;
      })
      .join("")}
  </ul>`;
}

/**
 * @param {string | null | undefined} paperPath
 * @param {number | null | undefined} versionNumber
 * @param {string | null} downloadUrl
 * @returns {string}
 */
function paperFileHtml(paperPath, versionNumber, downloadUrl) {
  if (!paperPath) {
    return `<p class="research-detail__empty text-body-soft">No research paper uploaded</p>`;
  }
  const fileName = paperPath.split("/").pop() || paperPath;
  const versionLabelText = versionNumber ? `Version ${versionNumber}` : "Uploaded";
  const openLink = downloadUrl
    ? `<a class="research-detail__file-link" href="${escapeHtml(downloadUrl)}" target="_blank" rel="noopener noreferrer">Open PDF</a>`
    : `<span class="text-body-soft">PDF on file (preview unavailable)</span>`;
  return `
    <div class="research-detail__file">
      <div class="research-detail__file-icon" data-icon="research" aria-hidden="true"></div>
      <div class="research-detail__file-main">
        <p class="research-detail__file-name">${escapeHtml(fileName)}</p>
        <p class="research-detail__file-meta text-body-soft">${escapeHtml(versionLabelText)}</p>
      </div>
      ${openLink}
    </div>`;
}

/**
 * Show read-only submission details in a bottom sheet.
 * @param {string} submissionId
 */
export async function openSubmissionDetail(submissionId) {
  const detail = await getSubmissionDetail(submissionId);
  if (!detail) {
    showToast("Could not load submission details.");
    return;
  }

  const { submission, versions, coAuthors } = detail;
  const latestWithPaper =
    versions.find((v) => v.paper_file_path || v.document_hash) ?? versions[0] ?? null;
  const paperPath = latestWithPaper?.paper_file_path ?? null;
  const downloadUrl = paperPath ? await getPaperDownloadUrl(paperPath) : null;
  const institution = await getOrganizationName(submission.organization_id);
  const abstract = submission.abstract?.trim() || null;
  const field = submission.field_of_study?.trim() || "Not specified";

  const { openSheet } = await import("../../shared/js/ui.js");
  const detailSheet = openSheet({
    title: "Research details",
    content: `
      <div class="research-detail">
        <div class="research-detail__header">
          <p class="research-detail__eyebrow">${escapeHtml(field)}</p>
          <h3 class="research-detail__title">${escapeHtml(submission.title)}</h3>
          <span class="research-status-badge status-badge ${escapeHtml(statusBadgeClass(submission.status))}">${escapeHtml(statusLabel(submission.status))}</span>
        </div>

        <dl class="coauthor-verify__meta-grid research-detail__meta">
          ${sheetMetaRow("Institution", escapeHtml(institution))}
          ${sheetMetaRow("Field of study", escapeHtml(field))}
          ${sheetMetaRow("Visibility", `<span class="coauthor-verify__badge">${escapeHtml(visibilityLabel(submission.visibility))}</span>`)}
          ${sheetMetaRow("Submitted", escapeHtml(formatRecordDate(submission.submitted_at ?? submission.updated_at)))}
        </dl>

        <section class="research-detail__section">
          <h4 class="research-detail__section-title">Co-author(s)</h4>
          ${coAuthorListHtml(coAuthors)}
        </section>

        <section class="research-detail__section">
          <h4 class="research-detail__section-title">Submitted file</h4>
          ${paperFileHtml(paperPath, latestWithPaper?.version_number, downloadUrl)}
        </section>

        <section class="research-detail__section">
          <h4 class="research-detail__section-title">Abstract</h4>
          ${
            abstract
              ? `<div class="coauthor-verify__abstract research-detail__abstract">
                  <p>${escapeHtml(abstract)}</p>
                </div>`
              : `<p class="research-detail__empty text-body-soft">No abstract provided</p>`
          }
        </section>

        <div class="research-detail__actions">
          <button type="button" class="submission-wizard__btn submission-wizard__btn--ghost" data-action="secure-record" data-submission-id="${escapeHtml(submissionId)}">Secure record</button>
          <button type="button" class="submission-wizard__btn submission-wizard__btn--ghost" data-action="version-history" data-submission-id="${escapeHtml(submissionId)}">Version history</button>
        </div>
      </div>`,
  });

  detailSheet.addEventListener("click", (event) => {
    const actionButton = event.target.closest("[data-action]");
    if (!actionButton) return;
    const action = actionButton.dataset.action;
    if (action === "secure-record") {
      void openSecureRecord(submissionId);
    } else if (action === "version-history") {
      void openVersionHistory(submissionId);
    }
  });

  const { applyIcons } = await import("../../shared/js/icons.js");
  const frame = document.querySelector(".mobile-frame");
  if (frame) applyIcons(frame);
}

/**
 * Show secure record sheet for a submission.
 * @param {string} submissionId
 */
export async function openSecureRecord(submissionId) {
  const detail = await getSubmissionDetail(submissionId);
  if (!detail) {
    showToast("No secure record found.");
    return;
  }
  const { submission, versions } = detail;
  const latest = versions[0];
  const hashDisplay = latest?.document_hash
    ? `<span class="text-mono-truncate" title="${escapeHtml(latest.document_hash)}">${escapeHtml(formatDocumentHash(latest.document_hash))}</span>`
    : `<span class="text-body-soft">Upload a PDF to generate hash</span>`;
  const recordedAt = latest?.created_at ?? submission.created_at;

  const { openSheet } = await import("../../shared/js/ui.js");
  openSheet({
    title: "Secure record",
    content: `
      <div class="secure-record-card information-card">
        <dl class="sheet-meta-grid">
          ${sheetMetaRow(
            "Research ID",
            `<span class="text-mono-truncate" title="${escapeHtml(submission.id)}">${escapeHtml(truncateId(submission.id))}</span>`
          )}
          ${sheetMetaRow("Version", escapeHtml(versionLabel(versions)))}
          ${sheetMetaRow("Document hash", hashDisplay)}
          ${sheetMetaRow("Recorded", escapeHtml(formatRecordDate(recordedAt)))}
        </dl>
        <p class="secure-record-card__footnote text-body-soft">Immutable version history is preserved for audit.</p>
      </div>`,
  });
}

/**
 * Show version history sheet.
 * @param {string} submissionId
 */
export async function openVersionHistory(submissionId) {
  const detail = await getSubmissionDetail(submissionId);
  if (!detail?.versions?.length) {
    showToast("No versions yet — upload a paper in the submission flow.");
    return;
  }
  const { openSheet } = await import("../../shared/js/ui.js");
  openSheet({
    title: "Version history",
    content: `
      <ul class="submission-version-list">
        ${detail.versions
          .map((v) => {
            const hash = v.document_hash
              ? `<p class="submission-version-item__hash text-mono-truncate" title="${escapeHtml(v.document_hash)}">${escapeHtml(formatDocumentHash(v.document_hash))}</p>`
              : `<p class="submission-version-item__hash text-body-soft">Hash pending</p>`;
            return `
          <li class="submission-version-item information-card">
            <p class="submission-version-item__label">Version ${escapeHtml(String(v.version_number))}</p>
            ${hash}
            <p class="submission-version-item__date text-body-soft">${escapeHtml(formatRecordDate(v.created_at))}</p>
          </li>`;
          })
          .join("")}
      </ul>`,
  });
}
