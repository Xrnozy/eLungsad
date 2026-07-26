/**
 * Student mobile app — Phase 05 live research + submission wizard.
 */
import {
  listMyResearch,
  getSubmissionDetail,
  assertCanEditSubmission,
  statusBadgeClass,
  statusLabel,
  submissionProgress,
  canUseLiveSubmissions,
  listMyNotifications,
  listCoAuthorInvites,
  respondToCoAuthorInvite,
  startIndependentReview,
  truncateText,
  visibilityLabel,
} from "../../shared/js/submission-service.js";
import {
  getSchoolReviewTracking,
  reviewDeadlineSummary,
} from "../../shared/js/school-review-deadline-logic.js";
import { toDateOnlyIso, getNow } from "../../shared/js/sim-clock.js";
import { showToast, switchMobileView } from "../../shared/js/ui.js";
import { openCoAuthorVerifyFlow, closeActiveVerifyFlow } from "./co-author-verify.js";
import { openSecureRecord, openSubmissionDetail, openSubmissionWizard, openVersionHistory } from "./submission-wizard.js";
import {
  acceptMatch,
  canUseLiveOpportunities,
  listStudentOpportunities,
} from "../../shared/js/opportunities-service.js";
import {
  canUseStudentCommercialization,
  commercializationStatusLabel,
  listStudentCommercializationCases,
  verifyStudentRights,
} from "../../shared/js/commercialization-service.js";
import { pilotStatusLabel } from "../../shared/js/pilot-service.js";

/** @type {string | null} */
let activeSubmissionId = null;

/** @type {string} */
let opportunitiesFilter = "all";

/** @type {{ root: HTMLElement, guard: { demo: boolean } } | null} */
let studentAppCtx = null;

/** Re-render home, research, and notifications after submission data changes. */
export function emitSubmissionChanged() {
  if (studentAppCtx) {
    void refreshResearchData(studentAppCtx.root, studentAppCtx.guard);
  }
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text ?? "";
  return div.innerHTML;
}

/**
 * @param {string} label
 * @param {string | null | undefined} value
 * @returns {string}
 */
function inviteMetaRow(label, value) {
  const trimmed = value?.trim();
  if (!trimmed) return "";
  return `
    <div class="notifications-item__meta-row">
      <dt>${escapeHtml(label)}</dt>
      <dd>${escapeHtml(trimmed)}</dd>
    </div>`;
}

/**
 * @param {Object} inv
 * @returns {string}
 */
function renderCoAuthorInviteCard(inv) {
  const sub = inv.submission;
  const title = sub?.title?.trim() || "Research submission";
  const field = sub?.field_of_study?.trim() || null;
  const submitter = inv.submitterName?.trim() || null;
  const visibility = sub?.visibility ? visibilityLabel(sub.visibility) : null;
  const abstract = truncateText(sub?.abstract, 120);
  const paperNote = inv.hasPaper ? `Paper uploaded (v${inv.paperVersion ?? "?"})` : null;

  const metaRows = [
    inviteMetaRow("Field", field),
    inviteMetaRow("Submitted by", submitter),
    inviteMetaRow("Visibility", visibility),
    paperNote ? inviteMetaRow("Paper", paperNote) : "",
  ].join("");

  return `
    <article class="notifications-item notifications-item--invite notifications-item--unread notifications-item--warning">
      <span class="notifications-item__icon" data-icon="authors" aria-hidden="true"></span>
      <div class="notifications-item__body">
        <div class="notifications-item__title-row">
          <p class="notifications-item__eyebrow">Co-author invitation</p>
          <span class="notifications-item__unread" aria-label="Unread"></span>
        </div>
        <h3 class="notifications-item__project">${escapeHtml(title)}</h3>
        ${metaRows ? `<dl class="notifications-item__meta-grid">${metaRows}</dl>` : ""}
        ${
          abstract
            ? `<div class="notifications-item__abstract">
                <p class="notifications-item__abstract-label">Abstract</p>
                <p class="notifications-item__abstract-text">${escapeHtml(abstract)}</p>
              </div>`
            : ""
        }
        <p class="notifications-item__hint">Review research details before confirming.</p>
        <div class="submission-invite-actions">
          <button type="button" class="submission-wizard__btn submission-wizard__btn--primary" data-action="accept-coauthor" data-invite-id="${inv.id}" data-invite-title="${escapeHtml(title)}">Review &amp; confirm</button>
          <button type="button" class="submission-wizard__btn submission-wizard__btn--ghost" data-action="decline-coauthor" data-invite-id="${inv.id}">Decline</button>
        </div>
      </div>
    </article>`;
}

function formatRelative(dateStr) {
  if (!dateStr) return "";
  const diff = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diff / 86400000);
  if (days < 1) return "Updated today";
  if (days === 1) return "Updated yesterday";
  return `Updated ${days} days ago`;
}

function isDraftStatus(status) {
  return status === "draft" || status === "co_author_pending" || status === "returned_for_correction";
}

/** @param {{ ownership?: string }} record */
function isCoAuthorRecord(record) {
  return record.ownership === "co_author";
}

function coAuthorBadgeHtml() {
  return `<span class="research-role-badge research-role-badge--co-author">Co-author</span>`;
}

function draftActionHint(status, progress, pendingCoAuthors = 0) {
  if (status === "returned_for_correction") {
    return "School returned this — revise and resubmit";
  }
  if (pendingCoAuthors) {
    const label = pendingCoAuthors === 1 ? "confirmation" : "confirmations";
    return `${pendingCoAuthors} co-author ${label} pending`;
  }
  if (progress < 100) {
    return `Finish submission · ${progress}% complete`;
  }
  return "Ready to submit for verification";
}

/**
 * @param {Object | null | undefined} metadata
 * @returns {string | null}
 */
function getSchoolReturnFeedback(metadata) {
  if (!metadata || typeof metadata !== "object") return null;
  const comment =
    (typeof metadata.last_school_comment === "string" && metadata.last_school_comment.trim()) ||
    (typeof metadata.return_reason === "string" && metadata.return_reason.trim()) ||
    null;
  return comment;
}

/**
 * @param {Object | null | undefined} metadata
 * @returns {string}
 */
function renderReturnFeedbackHtml(metadata) {
  const comment = getSchoolReturnFeedback(metadata);
  if (!comment) {
    return `
      <div class="research-return-feedback" role="note">
        <p class="research-return-feedback__label">Returned for correction</p>
        <p class="research-return-feedback__text">Your school requested changes. Revise your submission and resubmit for verification.</p>
      </div>`;
  }
  return `
    <div class="research-return-feedback" role="note">
      <p class="research-return-feedback__label">Returned for correction</p>
      <p class="research-return-feedback__reason">
        <span class="research-return-feedback__key">Reason:</span> ${escapeHtml(comment)}
      </p>
      <p class="research-return-feedback__revise">
        <span class="research-return-feedback__key">What to revise:</span> ${escapeHtml(comment)}
      </p>
    </div>`;
}

/**
 * @param {Object | null | undefined} metadata
 * @returns {string}
 */
function schoolReviewDeadlineHint(metadata) {
  const tracking = getSchoolReviewTracking(metadata);
  if (!tracking?.deadline_at) return "";
  const summary = reviewDeadlineSummary(tracking, toDateOnlyIso(getNow()));
  if (summary.daysRemaining === null) return "";
  if (summary.daysRemaining < 0) return "Adviser review overdue — escalation pending";
  if (summary.daysRemaining === 0) return "Adviser review due today";
  return `${summary.daysRemaining} day${summary.daysRemaining === 1 ? "" : "s"} left for adviser review`;
}

/**
 * @param {Object} record
 * @returns {string}
 */
function independentReviewCta(record) {
  const tracking = getSchoolReviewTracking(record.metadata);
  if (record.status !== "school_review" || tracking?.escalation_level !== "independent_eligible") {
    return "";
  }
  return `
    <button type="button" class="research-submitted-card__independent" data-action="start-independent" data-submission-id="${record.id}">
      Start Independent Review
    </button>`;
}

/**
 * @param {HTMLElement} root
 * @param {{ demo: boolean }} guard
 */
export async function initStudentApp(root, guard) {
  studentAppCtx = { root, guard };

  root.addEventListener("click", (e) => {
    const el = e.target.closest("[data-action]");
    if (!el) return;
    const action = el.dataset.action;
    const submissionId = el.dataset.submissionId || activeSubmissionId;

    if (action === "new-submission") {
      openSubmissionWizard({ onChange: emitSubmissionChanged });
    } else if (action === "continue-draft") {
      void (async () => {
        const id = submissionId || undefined;
        if (id) {
          try {
            await assertCanEditSubmission(id);
          } catch (err) {
            showToast(err.message || "Cannot open this submission.");
            return;
          }
        }
        openSubmissionWizard({
          submissionId: id,
          onChange: emitSubmissionChanged,
        });
      })();
    } else if (action === "secure-record") {
      if (!submissionId) {
        showToast("Start a submission first.");
        return;
      }
      openSecureRecord(submissionId);
    } else if (action === "version-history") {
      if (!submissionId) {
        showToast("No versions yet.");
        return;
      }
      openVersionHistory(submissionId);
    } else if (action === "accept-coauthor") {
      const inviteId = el.dataset.inviteId;
      if (!inviteId) return;
      const inviteTitle = el.dataset.inviteTitle || "Research submission";
      openCoAuthorVerifyFlow({
        inviteId,
        submissionTitle: inviteTitle,
        onComplete: async (metadata) => {
          try {
            await respondToCoAuthorInvite(inviteId, "confirmed", metadata);
            showToast("Participation confirmed with eGov verification.");
            emitSubmissionChanged();
          } catch (err) {
            showToast(err.message || "Could not confirm.");
            throw err;
          } finally {
            closeActiveVerifyFlow();
          }
        },
      });
    } else if (action === "decline-coauthor") {
      const inviteId = el.dataset.inviteId;
      if (!inviteId) return;
      respondToCoAuthorInvite(inviteId, "declined")
        .then(() => {
          showToast("Invitation declined.");
          emitSubmissionChanged();
        })
        .catch((err) => showToast(err.message || "Could not decline."));
    } else if (action === "start-independent") {
      const id = el.dataset.submissionId;
      if (!id) return;
      startIndependentReview(id)
        .then(({ status }) => {
          showToast(`Independent review started — ${statusLabel(status)}.`);
          emitSubmissionChanged();
        })
        .catch((err) => showToast(err.message || "Could not start independent review."));
    } else if (action === "view-submission") {
      const id = el.dataset.submissionId;
      if (!id) return;
      void openSubmissionDetail(id);
    }
  });

  const frame = root.querySelector(".mobile-frame") || root;
  frame.querySelectorAll(".bottom-nav-item[data-view='notifications']").forEach((btn) => {
    btn.addEventListener("click", () => refreshNotifications(frame, guard));
  });
  frame.querySelectorAll(".bottom-nav-item[data-view='opportunities']").forEach((btn) => {
    btn.addEventListener("click", () => refreshOpportunities(frame, guard));
  });

  frame.addEventListener("click", async (e) => {
    const btn = /** @type {HTMLElement} */ (e.target).closest("[data-accept-match]");
    if (btn && !guard.demo) {
      const submissionId = btn.getAttribute("data-submission-id");
      const needId = btn.getAttribute("data-need-id");
      if (!submissionId || !needId) return;
      try {
        await acceptMatch({ submissionId, needId });
        showToast("Match accepted — government team notified.");
        await refreshOpportunities(frame, guard);
        emitSubmissionChanged();
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Could not accept match.");
      }
      return;
    }

    const verifyBtn = /** @type {HTMLElement} */ (e.target).closest("[data-verify-commercial-rights]");
    if (verifyBtn && !guard.demo) {
      const caseId = verifyBtn.getAttribute("data-case-id");
      if (!caseId) return;
      try {
        const updated = await verifyStudentRights(caseId);
        showToast(updated.status === "negotiation" ? "Rights verified — negotiation opened." : "Your rights verification was recorded.");
        await refreshOpportunities(frame, guard);
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Could not verify rights.");
      }
    }
  });

  await refreshResearchData(root, guard);
  if (!guard.demo) await refreshOpportunities(frame, guard);
}

/**
 * @param {HTMLElement} root
 * @param {{ demo: boolean }} guard
 */
async function refreshResearchData(root, guard) {
  const frame = root.querySelector(".mobile-frame") || root;
  const live = await canUseLiveSubmissions();
  const items = await listMyResearch();
  const ownedItems = items.filter((r) => !isCoAuthorRecord(r));

  const drafts = items.filter(
    (r) => r.status === "draft" || r.status === "co_author_pending" || r.status === "returned_for_correction"
  );
  const submitted = items.filter((r) => r.status !== "draft" && r.status !== "co_author_pending");

  activeSubmissionId =
    ownedItems.find((r) => isDraftStatus(r.status))?.id ?? ownedItems[0]?.id ?? null;

  await renderHomeActivity(frame, ownedItems);
  await renderResearchLists(frame, drafts, submitted);
  if (live && !guard.demo) await refreshNotifications(frame, guard);
}

async function refreshNotifications(frame, guard) {
  const list = frame.querySelector(".notifications-list");
  if (!list) return;

  const live = await canUseLiveSubmissions();
  if (!live || guard.demo) return;

  const [notifications, invites] = await Promise.all([listMyNotifications(), listCoAuthorInvites()]);

  const inviteIds = new Set(invites.map((i) => String(i.id)));
  const otherNotes = notifications.filter(
    (n) => n.type !== "co_author" || !inviteIds.has(String(n.metadata?.co_author_id))
  );

  const parts = [];

  if (invites.length) {
    parts.push(invites.map((inv) => renderCoAuthorInviteCard(inv)).join(""));
  }

  if (otherNotes.length) {
    parts.push(
      otherNotes
        .map(
          (n) => `
    <article class="notifications-item ${n.read_at ? "" : "notifications-item--unread"}${n.type === "deadline" ? " notifications-item--warning" : ""}">
      <div class="notifications-item__body">
        <p class="notifications-item__title">${escapeHtml(n.title)}</p>
        <p class="notifications-item__meta">${escapeHtml(n.body ?? "")}</p>
        ${
          n.type === "deadline" && n.metadata?.reminder_day
            ? `<span class="notifications-deadline-chip">Day ${escapeHtml(String(n.metadata.reminder_day))} reminder</span>`
            : ""
        }
      </div>
    </article>`
        )
        .join("")
    );
  }

  if (!parts.length) {
    list.innerHTML = `
      <div class="empty-state">
        <p class="empty-state__title">No notifications</p>
        <p class="empty-state__text">Co-author invites and updates will appear here.</p>
      </div>`;
  } else {
    list.innerHTML = parts.join("");
  }

  const { applyIcons } = await import("../../shared/js/icons.js");
  applyIcons(frame);
}

async function renderHomeActivity(frame, items) {
  const section = frame.querySelector("[data-home-recent]");
  if (!section) return;

  if (!items.length) {
    section.innerHTML = `
      <div class="information-card">
        <p class="text-body-soft">No research yet. Tap <strong>Submit research</strong> to start.</p>
      </div>`;
    return;
  }

  const cards = await Promise.all(
    items.slice(0, 3).map(async (r) => {
      let hint = "";
      if (isDraftStatus(r.status)) {
        const detail = await getSubmissionDetail(r.id);
        const progress = submissionProgress(detail?.submission ?? r, detail?.versions ?? [], detail?.coAuthors ?? []);
        const pending = detail?.coAuthors?.filter((c) => c.status === "pending").length ?? 0;
        hint = draftActionHint(r.status, progress, pending);
      } else if (r.status === "school_review") {
        hint = schoolReviewDeadlineHint(r.metadata);
      }

      const draftCard = isDraftStatus(r.status);
      const actionAttrs = draftCard
        ? `data-action="continue-draft" data-submission-id="${r.id}" role="button" tabindex="0"`
        : `data-action="view-submission" data-submission-id="${r.id}" role="button" tabindex="0"`;
      const returnFeedback =
        r.status === "returned_for_correction" ? renderReturnFeedbackHtml(r.metadata) : "";

      return `
      <article
        class="home-recent-card${draftCard ? "" : " home-recent-card--readonly"}${returnFeedback ? " home-recent-card--has-feedback" : ""}"
        ${actionAttrs}
      >
        <span class="home-recent-card__icon" data-icon="research" aria-hidden="true"></span>
        <div class="home-recent-card__main">
          <h3 class="home-recent-card__title" title="${escapeHtml(r.title)}">${escapeHtml(r.title)}</h3>
          <div class="home-recent-card__details">
            <p class="home-recent-card__meta">${formatRelative(r.updated_at)} · ${escapeHtml(statusLabel(r.status))}</p>
            ${hint ? `<p class="draft-action-hint">${escapeHtml(hint)}</p>` : ""}
          </div>
        </div>
        <span class="research-status-badge status-badge ${statusBadgeClass(r.status)}">${escapeHtml(statusLabel(r.status))}</span>
        ${returnFeedback}
      </article>`;
    })
  );

  section.innerHTML = `<div class="home-recent-list">${cards.join("")}</div>`;
}

async function renderResearchLists(frame, drafts, submitted) {
  const draftsEl = frame.querySelector("[data-research-drafts]");
  const submittedEl = frame.querySelector("[data-research-submitted]");

  if (draftsEl) {
    if (!drafts.length) {
      draftsEl.innerHTML = `
        <div class="research-empty-state">
          <div class="research-empty-state__icon-wrap" aria-hidden="true">
            <span class="research-empty-state__icon" data-icon="empty"></span>
          </div>
          <p class="research-empty-state__title">No drafts</p>
          <p class="research-empty-state__text">Start a new submission from Home.</p>
        </div>`;
    } else {
      draftsEl.innerHTML = await Promise.all(
        drafts.map(async (r) => {
          const coAuthor = isCoAuthorRecord(r);
          const detail = await getSubmissionDetail(r.id);
          const progress = submissionProgress(detail?.submission ?? r, detail?.versions ?? [], detail?.coAuthors ?? []);
          const pending = detail?.coAuthors?.filter((c) => c.status === "pending").length ?? 0;
          const hint = coAuthor ? "View only — contact the submitter to make changes." : draftActionHint(r.status, progress, pending);
          const returnFeedback =
            r.status === "returned_for_correction" ? renderReturnFeedbackHtml(r.metadata) : "";

          if (coAuthor) {
            return `
          <article class="research-draft-card research-draft-card--readonly">
            <div class="research-draft-card__header">
              <span class="research-draft-card__icon" data-icon="research" aria-hidden="true"></span>
              <div class="research-draft-card__content">
                <h3 class="research-draft-card__title" title="${escapeHtml(r.title)}">${escapeHtml(r.title)}</h3>
                <p class="research-draft-card__meta">${escapeHtml(r.field_of_study || "Field not set")}</p>
              </div>
              <span class="research-status-badge status-badge ${statusBadgeClass(r.status)}">${escapeHtml(statusLabel(r.status))}</span>
            </div>
            <div class="research-draft-card__panel">
              <p class="draft-action-hint">${escapeHtml(hint)}</p>
              <div class="research-draft-card__status-row">${coAuthorBadgeHtml()}</div>
            </div>
          </article>`;
          }

          return `
          <article class="research-draft-card">
            <div class="research-draft-card__header">
              <span class="research-draft-card__icon" data-icon="research" aria-hidden="true"></span>
              <div class="research-draft-card__content">
                <h3 class="research-draft-card__title" title="${escapeHtml(r.title)}">${escapeHtml(r.title)}</h3>
                <p class="research-draft-card__meta">${escapeHtml(r.field_of_study || "Field not set")}</p>
              </div>
              <span class="research-status-badge status-badge ${statusBadgeClass(r.status)}">${escapeHtml(statusLabel(r.status))}</span>
            </div>
            <div class="research-draft-card__panel">
              <p class="draft-action-hint">${escapeHtml(hint)}</p>
              ${returnFeedback}
              <div class="research-draft-card__status-row">
                <span class="research-draft-card__progress-label">${progress}% complete</span>
              </div>
              <div class="research-draft-card__progress-track" role="progressbar" aria-valuenow="${progress}" aria-valuemin="0" aria-valuemax="100" aria-label="Draft completion">
                <div class="research-draft-card__progress-fill" style="width: ${progress}%"></div>
              </div>
            </div>
            <button type="button" class="research-draft-card__cta" data-action="continue-draft" data-submission-id="${r.id}">
              <span>Continue draft</span>
              <span class="research-draft-card__cta-chevron" data-icon="chevron" aria-hidden="true"></span>
            </button>
          </article>`;
        })
      ).then((html) => html.join(""));
    }
  }

  if (submittedEl) {
    if (!submitted.length) {
      submittedEl.innerHTML = `
        <div class="research-empty-state">
          <div class="research-empty-state__icon-wrap" aria-hidden="true">
            <span class="research-empty-state__icon" data-icon="empty"></span>
          </div>
          <p class="research-empty-state__title">No submitted studies yet</p>
          <p class="research-empty-state__text">Complete your draft and submit for verification to see studies here.</p>
        </div>`;
    } else {
      submittedEl.innerHTML = submitted
        .map((r) => {
          const deadline =
            r.status === "school_review" ? schoolReviewDeadlineHint(r.metadata) : "";
          const deadlineClass = deadline.includes("overdue") ? " research-submitted-card__alert--warning" : "";
          return `
        <article
          class="research-submitted-card${isCoAuthorRecord(r) ? " research-submitted-card--readonly" : ""}"
          data-action="view-submission"
          data-submission-id="${r.id}"
          role="button"
          tabindex="0"
        >
          <div class="research-submitted-card__header">
            <div class="research-submitted-card__heading">
              <p class="research-submitted-card__eyebrow">${escapeHtml(r.field_of_study || "Research study")}</p>
              <h3 class="research-submitted-card__title" title="${escapeHtml(r.title)}">${escapeHtml(r.title)}</h3>
              <p class="research-submitted-card__meta">${escapeHtml(formatRelative(r.updated_at))}</p>
            </div>
            <div class="research-submitted-card__badges">
              ${isCoAuthorRecord(r) ? coAuthorBadgeHtml() : ""}
              <span class="research-status-badge status-badge ${statusBadgeClass(r.status)}">${escapeHtml(statusLabel(r.status))}</span>
            </div>
          </div>
          ${
            deadline
              ? `<p class="research-submitted-card__alert${deadlineClass}">${escapeHtml(deadline)}</p>`
              : ""
          }
          ${independentReviewCta(r)}
        </article>`;
        })
        .join("");
    }
  }

  const draftsCountEl = frame.querySelector("[data-research-drafts-count]");
  const submittedCountEl = frame.querySelector("[data-research-submitted-count]");
  if (draftsCountEl) draftsCountEl.textContent = String(drafts.length);
  if (submittedCountEl) submittedCountEl.textContent = String(submitted.length);

  const { applyIcons } = await import("../../shared/js/icons.js");
  applyIcons(frame);

  // #region agent log
  fetch("http://127.0.0.1:7393/ingest/a3d94618-6314-4575-a824-1a4f72c924bd", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "64f0d4" },
    body: JSON.stringify({
      sessionId: "64f0d4",
      location: "student-app.js:renderResearchLists",
      message: "research lists rendered",
      data: { draftCount: drafts.length, submittedCount: submitted.length },
      timestamp: Date.now(),
      runId: "research-modern",
      hypothesisId: "RESEARCH-UI",
    }),
  }).catch(() => {});
  // #endregion
}

/**
 * @param {HTMLElement} mount
 * @param {string} filter
 */
function applyOpportunitiesFilter(mount, filter) {
  mount.querySelectorAll(".opp-section").forEach((section) => {
    const sectionKey = section.getAttribute("data-opp-section");
    const cards = section.querySelectorAll("[data-opp-filter]");
    let anyVisible = false;

    cards.forEach((card) => {
      const cardFilter = card.getAttribute("data-opp-filter") ?? "";
      let visible = false;
      if (filter === "all") visible = true;
      else if (filter === "gov") visible = cardFilter.startsWith("gov");
      else if (filter === "pending") visible = cardFilter === "gov-pending";
      else if (filter === "accepted") visible = cardFilter === "gov-accepted";
      else if (filter === "rights") visible = cardFilter === "rights";
      else if (filter === "commercial") visible = cardFilter === "commercial";

      card.hidden = !visible;
      if (visible) anyVisible = true;
    });

    const showSection =
      filter === "all"
        ? cards.length > 0
        : (filter === "gov" && sectionKey === "gov" && anyVisible) ||
          ((filter === "pending" || filter === "accepted") && sectionKey === "gov" && anyVisible) ||
          (filter === "rights" && sectionKey === "rights" && anyVisible) ||
          (filter === "commercial" && sectionKey === "commercial" && anyVisible);

    section.hidden = !showSection;
  });
}

/**
 * @param {HTMLElement} frame
 * @param {{ demo: boolean }} guard
 */
async function refreshOpportunities(frame, guard) {
  const mount = frame.querySelector("[data-opportunities-live]");
  if (!mount) return;

  if (guard.demo || !(await canUseLiveOpportunities())) {
    return;
  }

  mount.innerHTML = `<p class="text-body-soft">Loading opportunities…</p>`;
  const [opportunities, commercialCases] = await Promise.all([
    listStudentOpportunities(),
    canUseStudentCommercialization() ? listStudentCommercializationCases() : Promise.resolve([]),
  ]);

  const parts = [];
  const pendingRights = commercialCases.filter(
    (c) => ["rights_verification", "eoi_submitted"].includes(c.status) && !c.rights_verification?.student
  );
  const pendingAccept = opportunities.filter((o) => !o.studentAccepted).length;
  const acceptedCount = opportunities.length - pendingAccept;
  const actionCount = pendingAccept + pendingRights.length;

  const otherCommercial = commercialCases.filter((c) => !pendingRights.includes(c));
  const totalItems = opportunities.length + pendingRights.length + otherCommercial.length;
  const filterOptions = [{ value: "all", label: `All (${totalItems})` }];
  if (opportunities.length) {
    filterOptions.push({ value: "gov", label: `Government matches (${opportunities.length})` });
  }
  if (pendingAccept) {
    filterOptions.push({ value: "pending", label: `To accept (${pendingAccept})` });
  }
  if (acceptedCount) {
    filterOptions.push({ value: "accepted", label: `Accepted (${acceptedCount})` });
  }
  if (pendingRights.length) {
    filterOptions.push({ value: "rights", label: `Rights to verify (${pendingRights.length})` });
  }
  if (otherCommercial.length) {
    filterOptions.push({ value: "commercial", label: `Commercialization (${otherCommercial.length})` });
  }

  if (filterOptions.length > 1) {
    parts.push(`
      <div class="opp-filter">
        <label class="opp-filter__label" for="opp-filter-select">Filter</label>
        <select id="opp-filter-select" class="opp-filter__select select-input" data-opp-filter>
          ${filterOptions
            .map(
              (o) =>
                `<option value="${o.value}"${opportunitiesFilter === o.value ? " selected" : ""}>${escapeHtml(o.label)}</option>`
            )
            .join("")}
        </select>
      </div>`);
  }

  const sortedOpportunities = [...opportunities].sort((a, b) => Number(a.studentAccepted) - Number(b.studentAccepted));

  if (opportunities.length) {
    parts.push(`<div class="opp-section" data-opp-section="gov">`);
    parts.push(`
      <header class="opp-section-head" id="opp-gov-matches">
        <span class="opp-section-head__icon" data-icon="opportunities" aria-hidden="true"></span>
        <div class="opp-section-head__text">
          <h2 class="opp-section-head__title">Government matches</h2>
          <p class="opp-section-head__sub">DOST-aligned needs linked to your research</p>
        </div>
        <span class="opp-section-head__count">${opportunities.length}</span>
      </header>`);
    parts.push(
      `<div class="opportunities-card-list">${sortedOpportunities
        .map(({ need, submission, relevance, governmentInterested, studentAccepted, pilot }) => {
          const agency = need.organizations?.name ?? "Government agency";
          const score = relevance ?? null;
          const scoreClass =
            score === null ? "" : score >= 90 ? " opp-card__score-badge--high" : score >= 75 ? " opp-card__score-badge--mid" : "";
          return `
      <article class="opp-card opp-card--gov${studentAccepted ? " opp-card--accepted" : " opp-card--pending"}" data-opp-filter="${studentAccepted ? "gov-accepted" : "gov-pending"}">
        <div class="opp-card__header">
          <div class="opp-card__heading">
            <p class="opp-card__eyebrow">${escapeHtml(agency)}</p>
            <p class="opp-card__title">${escapeHtml(need.title)}</p>
            <p class="opp-card__meta">
              <span class="opp-card__meta-icon" data-icon="building" aria-hidden="true"></span>
              ${escapeHtml(need.location ?? "Philippines")}
            </p>
          </div>
          <div class="opp-card__score-badge${scoreClass}" aria-label="Match score ${score ?? "unknown"} percent">
            <span class="opp-card__score-value">${score !== null ? `${score}%` : "—"}</span>
            <span class="opp-card__score-label">match</span>
          </div>
        </div>
        <div class="opp-card__research">
          <span class="opp-card__research-kicker">Your research</span>
          <div class="opp-card__research-row">
            <span class="opp-card__research-icon" data-icon="research" aria-hidden="true"></span>
            <p class="opp-card__research-title">${escapeHtml(submission?.title ?? "Your research")}</p>
          </div>
        </div>
        ${
          governmentInterested || pilot
            ? `<div class="opp-card__badges">
          ${governmentInterested ? `<span class="opp-chip opp-chip--info">Agency interested</span>` : ""}
          ${pilot ? `<span class="opp-chip opp-chip--pilot">${escapeHtml(pilotStatusLabel(pilot.status))}</span>` : ""}
        </div>`
            : ""
        }
        <div class="opp-card__footer">
          ${
            studentAccepted
              ? `<div class="opp-card__done">
            <span class="opp-card__done-icon" data-icon="check" aria-hidden="true"></span>
            <span>Match accepted — government can proceed</span>
          </div>`
              : `<button type="button" class="opp-card__cta" data-accept-match data-submission-id="${submission?.id}" data-need-id="${need.id}">
            <span>Accept match</span>
            <span class="opp-card__cta-hint">Confirms you will work with this agency</span>
          </button>`
          }
        </div>
      </article>`;
        })
        .join("")}</div>`);
    parts.push(`</div>`);
  }

  if (pendingRights.length) {
    parts.push(`<div class="opp-section" data-opp-section="rights">`);
    parts.push(`
      <header class="opp-section-head opp-section-head--commercial" id="opp-rights-verify">
        <span class="opp-section-head__icon" data-icon="building" aria-hidden="true"></span>
        <div class="opp-section-head__text">
          <h2 class="opp-section-head__title">Verify your rights</h2>
          <p class="opp-section-head__sub">Required before company negotiations</p>
        </div>
        <span class="opp-section-head__count">${pendingRights.length}</span>
      </header>`);
    parts.push(
      `<div class="opportunities-card-list">${pendingRights
        .map(
          (c) => `
      <article class="opp-card opp-card--commercial" data-opp-filter="rights">
        <div class="opp-card__commercial-top">
          <span class="opp-card__commercial-icon" data-icon="building" aria-hidden="true"></span>
          <div>
            <p class="opp-card__commercial-kicker">${escapeHtml(c.organizations?.name ?? "Company")}</p>
            <p class="opp-card__title">${escapeHtml(c.research_submissions?.title ?? "Your research")}</p>
          </div>
        </div>
        <p class="opp-card__hint">A company expressed commercial interest. Confirm you are a legitimate rights holder before negotiation proceeds.</p>
        <span class="opp-chip opp-chip--commercial">${escapeHtml(commercializationStatusLabel(c.status))}</span>
        <button type="button" class="opp-card__cta opp-card__cta--commercial" data-verify-commercial-rights data-case-id="${c.id}">
          <span>Verify my rights</span>
          <span class="opp-card__cta-hint">Takes under a minute · required by DOST</span>
        </button>
      </article>`
        )
        .join("")}</div>`);
    parts.push(`</div>`);
  }

  if (otherCommercial.length) {
    parts.push(`<div class="opp-section" data-opp-section="commercial">`);
    parts.push(`
      <header class="opp-section-head opp-section-head--commercial" id="opp-commercial-status">
        <span class="opp-section-head__icon" data-icon="research" aria-hidden="true"></span>
        <div class="opp-section-head__text">
          <h2 class="opp-section-head__title">Commercialization status</h2>
          <p class="opp-section-head__sub">Active company interest and negotiations</p>
        </div>
        <span class="opp-section-head__count">${otherCommercial.length}</span>
      </header>`);
    parts.push(
      `<div class="opportunities-card-list">${otherCommercial
        .map(
          (c) => `
      <article class="opp-card opp-card--commercial opp-card--status" data-opp-filter="commercial">
        <div class="opp-card__commercial-top">
          <span class="opp-card__commercial-icon" data-icon="building" aria-hidden="true"></span>
          <div>
            <p class="opp-card__commercial-kicker">${escapeHtml(c.organizations?.name ?? "Company")}</p>
            <p class="opp-card__title">${escapeHtml(c.research_submissions?.title ?? "Research")}</p>
          </div>
        </div>
        <span class="opp-chip opp-chip--commercial">${escapeHtml(commercializationStatusLabel(c.status))}</span>
      </article>`
        )
        .join("")}</div>`);
    parts.push(`</div>`);
  }

  if (!parts.length) {
    mount.innerHTML = `
      <div class="research-empty-state opp-empty">
        <div class="research-empty-state__icon-wrap">
          <span class="research-empty-state__icon" data-icon="opportunities"></span>
        </div>
        <p class="research-empty-state__title">No matches yet</p>
        <p class="research-empty-state__text">After DOST evaluation, government needs that fit your research will appear here with match scores and next steps.</p>
      </div>`;
  } else {
    mount.innerHTML = parts.join("");
  }

  const filterSelect = /** @type {HTMLSelectElement | null} */ (mount.querySelector("[data-opp-filter]"));
  if (filterSelect) {
    const valid = [...filterSelect.options].some((o) => o.value === opportunitiesFilter);
    if (!valid) opportunitiesFilter = "all";
    filterSelect.value = opportunitiesFilter;
    applyOpportunitiesFilter(mount, opportunitiesFilter);
    filterSelect.addEventListener("change", () => {
      opportunitiesFilter = filterSelect.value;
      applyOpportunitiesFilter(mount, opportunitiesFilter);
    });
  }

  const { applyIcons } = await import("../../shared/js/icons.js");
  applyIcons(frame);

  // #region agent log
  fetch("http://127.0.0.1:7393/ingest/a3d94618-6314-4575-a824-1a4f72c924bd", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "64f0d4" },
    body: JSON.stringify({
      sessionId: "64f0d4",
      location: "student-app.js:refreshOpportunities",
      message: "opportunities rendered",
      data: {
        gov: opportunities.length,
        pendingAccept,
        acceptedCount,
        pendingRights: pendingRights.length,
        actionCount,
        otherCommercial: otherCommercial.length,
        scoreDisplay: "percent-badge",
        heroRemoved: true,
        filterMode: "select",
        filterOptionCount: filterOptions.length,
      },
      timestamp: Date.now(),
      runId: "ux-filter-select",
      hypothesisId: "UX-FILTER",
    }),
  }).catch(() => {});
  // #endregion
}

/**
 * Jump to research tab and refresh.
 * @param {HTMLElement} root
 * @param {{ demo: boolean }} guard
 */
export function openResearchTab(root, guard) {
  studentAppCtx = { root, guard };
  const frame = root.querySelector(".mobile-frame") || root;
  switchMobileView("research", frame);
  emitSubmissionChanged();
}
