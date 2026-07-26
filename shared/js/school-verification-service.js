/**
 * School verification writes — Phase 06 MVP + review deadlines / escalation.
 */
import { getProfile } from "./auth.js";
import { getClient, isConfigured } from "./supabase-client.js";
import { Role } from "./permissions.js";
import { listQueue } from "./data-service.js";
import {
  nextSubmissionStatus,
  validateCorrectionComment,
} from "./school-verification-logic.js";
import {
  ESCALATION_PERIOD_DAYS,
  addCalendarDays,
  buildSchoolReviewTracking,
  calendarDaysBetween,
  computeReviewDeadline,
  getRemindersDue,
  getSchoolReviewTracking,
  shouldAllowIndependent,
  shouldEscalate,
} from "./school-review-deadline-logic.js";
import { getNow, toDateOnlyIso } from "./sim-clock.js";
import {
  formatRecordDate,
  statusBadgeClass,
  statusLabel,
  visibilityLabel,
} from "./submission-service.js";

const SCHOOL_PORTAL = "/school-portal/";

export { nextSubmissionStatus, validateCorrectionComment };

/** @returns {Promise<import("@supabase/supabase-js").SupabaseClient>} */
function schoolClient() {
  return getClient(SCHOOL_PORTAL);
}

/** @param {unknown} row */
function normalizeEmbedded(row) {
  if (!row) return null;
  return Array.isArray(row) ? row[0] ?? null : row;
}

/** @param {{ message?: string }} error */
function formatDbError(error) {
  const msg = error?.message ?? "Database error";
  if (msg.includes("row-level security")) {
    return "Permission denied — run supabase db push (migration 010) and sign in as adviser or research office.";
  }
  return msg;
}

/**
 * @returns {Promise<boolean>}
 */
export async function canUseLiveSchoolVerification() {
  if (!(await isConfigured())) return false;
  const client = await schoolClient();
  const { data } = await client.auth.getSession();
  return Boolean(data.session);
}

/**
 * @returns {Promise<import("./data-service.js").QueueRecord[]>}
 */
export async function listSchoolVerificationQueue() {
  const items = await listQueue("school_verification");
  const client = await schoolClient();
  const { data: sessionData } = await client.auth.getSession();
  const userId = sessionData.session?.user?.id;
  if (!userId) return items;

  const profile = await getProfile(userId, SCHOOL_PORTAL);
  if (profile?.role === Role.RESEARCH_OFFICE) return items;

  return items.filter((item) => item.assigned_to === userId);
}

/**
 * @returns {Promise<import("./data-service.js").QueueRecord[]>}
 */
export async function listSchoolEscalationQueue() {
  return listQueue("school_escalation");
}

/**
 * Merge school review tracking into submission metadata on enter school_review.
 * @param {Object} submission
 * @param {string} [startDate] YYYY-MM-DD
 * @returns {Object}
 */
export function withSchoolReviewTracking(submission, startDate) {
  const startedAt = startDate ?? submission.submitted_at?.slice(0, 10) ?? toDateOnlyIso(getNow());
  const tracking = buildSchoolReviewTracking({
    startDate: startedAt,
    adviserId: submission.adviser_id ?? null,
    adviserRole: "adviser",
  });
  return {
    ...(submission.metadata ?? {}),
    adviser_status: submission.metadata?.adviser_status ?? "not_acknowledged",
    school_review: tracking,
  };
}

/**
 * @param {string} submissionId
 * @returns {Promise<Object | null>}
 */
export async function getSchoolSubmissionDetail(submissionId) {
  if (!submissionId || !(await canUseLiveSchoolVerification())) return null;

  const client = await schoolClient();
  const { data: submission, error } = await client
    .from("research_submissions")
    .select(
      "id, title, abstract, field_of_study, status, visibility, student_id, organization_id, adviser_id, metadata, submitted_at, created_at, updated_at"
    )
    .eq("id", submissionId)
    .maybeSingle();

  if (error || !submission) {
    console.warn("[school-verification] getSchoolSubmissionDetail:", error?.message);
    return null;
  }

  const [{ data: versions }, { data: coAuthors }, { data: student }, { data: adviser }, { data: activity }] =
    await Promise.all([
      client
        .from("research_versions")
        .select("id, version_number, document_hash, paper_file_path, prototype_url, created_at")
        .eq("submission_id", submissionId)
        .order("version_number", { ascending: false }),
      client
        .from("co_authors")
        .select("id, email, display_name, status, invited_at, responded_at")
        .eq("submission_id", submissionId)
        .order("invited_at", { ascending: true }),
      submission.student_id
        ? client.from("profiles").select("id, display_name, email").eq("id", submission.student_id).maybeSingle()
        : Promise.resolve({ data: null }),
      submission.adviser_id
        ? client.from("profiles").select("id, display_name, email").eq("id", submission.adviser_id).maybeSingle()
        : Promise.resolve({ data: null }),
      client
        .from("activity_log")
        .select("id, action, details, created_at, actor_id")
        .eq("entity_type", "research_submission")
        .eq("entity_id", submissionId)
        .order("created_at", { ascending: false })
        .limit(12),
    ]);

  return {
    submission,
    versions: versions ?? [],
    coAuthors: coAuthors ?? [],
    student: normalizeProfile(student),
    adviser: normalizeProfile(adviser),
    activity: activity ?? [],
  };
}

/**
 * @param {{ display_name?: string | null, email?: string | null } | null | undefined} profile
 * @returns {{ display_name?: string | null, email?: string | null } | null}
 */
function normalizeProfile(profile) {
  if (!profile) return null;
  const displayName = profile.display_name?.trim();
  if (displayName) return { ...profile, display_name: displayName };
  const email = profile.email?.trim();
  if (email) return { ...profile, display_name: email.split("@")[0] };
  return profile;
}

/**
 * @param {Object} params
 * @param {string} params.queueId
 * @param {string} params.submissionId
 * @param {string} [params.comment]
 * @returns {Promise<{ status: string }>}
 */
export async function affirmSubmission({ queueId, submissionId, comment = "" }) {
  return applyVerificationAction({
    action: "affirm",
    queueId,
    submissionId,
    comment,
  });
}

/**
 * @param {Object} params
 * @param {string} params.queueId
 * @param {string} params.submissionId
 * @param {string} params.comment
 * @returns {Promise<{ status: string }>}
 */
export async function returnForCorrection({ queueId, submissionId, comment }) {
  const validationError = validateCorrectionComment(comment);
  if (validationError) throw new Error(validationError);
  return applyVerificationAction({
    action: "return",
    queueId,
    submissionId,
    comment: comment.trim(),
  });
}

/**
 * @param {Object} params
 * @param {VerificationAction} params.action
 * @param {string} params.queueId
 * @param {string} params.submissionId
 * @param {string} [params.comment]
 */
async function applyVerificationAction({ action, queueId, submissionId, comment = "" }) {
  if (!(await canUseLiveSchoolVerification())) {
    throw new Error("Sign in to the school portal to verify submissions.");
  }

  const client = await schoolClient();
  const { data: sessionData } = await client.auth.getSession();
  const actorId = sessionData.session?.user?.id;
  if (!actorId) throw new Error("Sign in required.");

  const detail = await getSchoolSubmissionDetail(submissionId);
  if (!detail?.submission) throw new Error("Submission not found.");

  const { submission } = detail;
  if (submission.status !== "school_review") {
    throw new Error(`Cannot verify while status is ${statusLabel(submission.status)}.`);
  }

  const nextStatus = nextSubmissionStatus(action, submission.status);
  const now = new Date().toISOString();
  const schoolNote = comment.trim() || null;

  const metadata = {
    ...(submission.metadata ?? {}),
    adviser_status: action === "affirm" ? "affirmed" : "returned",
    last_school_action: action,
    last_school_action_at: now,
    ...(schoolNote ? { last_school_comment: schoolNote } : {}),
  };

  const { error: submissionError } = await client
    .from("research_submissions")
    .update({ status: nextStatus, metadata })
    .eq("id", submissionId);

  if (submissionError) throw new Error(formatDbError(submissionError));

  const queueMeta = {
    completed_by: actorId,
    completed_at: now,
    decision: action,
    ...(schoolNote ? { comment: schoolNote } : {}),
  };

  const { error: queueError } = await client
    .from("review_queues")
    .update({ status: "completed", metadata: queueMeta })
    .eq("id", queueId);

  if (queueError) throw new Error(formatDbError(queueError));

  await completePendingEscalationQueue(client, submissionId, actorId, now, action, schoolNote);

  if (action === "affirm" && submission.organization_id) {
    const { data: existingCompliance } = await client
      .from("review_queues")
      .select("id")
      .eq("submission_id", submissionId)
      .eq("queue_type", "school_compliance")
      .in("status", ["pending", "in_progress"])
      .maybeSingle();

    if (!existingCompliance) {
      const { error: complianceQueueError } = await client.from("review_queues").insert({
        submission_id: submissionId,
        queue_type: "school_compliance",
        organization_id: submission.organization_id,
        status: "pending",
        priority: 1,
        metadata: { source: "school_verification_affirm" },
      });
      if (complianceQueueError) {
        console.warn("[school-verification] compliance queue:", complianceQueueError.message);
      }
    }
  }

  if (submission.student_id) {
    const title =
      action === "affirm"
        ? "Submission affirmed — compliance review next"
        : "Submission returned for correction";
    const body =
      action === "affirm"
        ? `Your research "${submission.title}" was affirmed by the institution. Compliance review is next.`
        : `Your research "${submission.title}" was returned with comments. Open My Research to revise and resubmit.${
            schoolNote ? ` Comment: ${schoolNote}` : ""
          }`;

    const { error: notifyError } = await client.from("notifications").insert({
      user_id: submission.student_id,
      type: "review_comment",
      title,
      body,
      link_path: "/mobile/",
      metadata: {
        submission_id: submissionId,
        action,
        ...(schoolNote ? { comment: schoolNote } : {}),
      },
    });
    if (notifyError) console.warn("[school-verification] notification:", notifyError.message);
  }

  await client.from("activity_log").insert({
    actor_id: actorId,
    action: action === "affirm" ? "school_affirm_submission" : "school_return_submission",
    entity_type: "research_submission",
    entity_id: submissionId,
    details: {
      queue_id: queueId,
      previous_status: submission.status,
      new_status: nextStatus,
      ...(schoolNote ? { comment: schoolNote } : {}),
    },
  });

  return { status: nextStatus };
}

/**
 * @param {import("@supabase/supabase-js").SupabaseClient} client
 */
async function completePendingEscalationQueue(client, submissionId, actorId, now, decision, comment) {
  const { data: escalationQueue } = await client
    .from("review_queues")
    .select("id")
    .eq("submission_id", submissionId)
    .eq("queue_type", "school_escalation")
    .in("status", ["pending", "in_progress"])
    .maybeSingle();

  if (!escalationQueue) return;

  await client
    .from("review_queues")
    .update({
      status: "completed",
      metadata: {
        completed_by: actorId,
        completed_at: now,
        decision,
        ...(comment ? { comment } : {}),
      },
    })
    .eq("id", escalationQueue.id);
}

/**
 * @param {import("@supabase/supabase-js").SupabaseClient} client
 * @param {Object} params
 */
async function insertSchoolNotification(client, { userId, type, title, body, submissionId, extra = {}, linkPath }) {
  if (!userId) return;
  const { error } = await client.from("notifications").insert({
    user_id: userId,
    type,
    title,
    body,
    link_path: linkPath ?? (extra.audience === "reviewer" ? "/school-portal/" : "/mobile/"),
    metadata: { submission_id: submissionId, ...extra },
  });
  if (error) console.warn("[school-verification] notification:", error.message);
}

/**
 * @param {Date} [simDate]
 * @returns {Promise<{ processed: number, reminders: number, escalated: number, independent: number }>}
 */
export async function processReviewDeadlines(simDate = getNow()) {
  const result = { processed: 0, reminders: 0, escalated: 0, independent: 0 };
  if (!(await canUseLiveSchoolVerification())) return result;

  const client = await schoolClient();
  const simIso = toDateOnlyIso(simDate);

  const { data: submissions, error } = await client
    .from("research_submissions")
    .select("id, title, status, student_id, adviser_id, organization_id, metadata, submitted_at")
    .eq("status", "school_review");

  if (error || !submissions?.length) return result;

  for (const submission of submissions) {
    result.processed += 1;
    let tracking = getSchoolReviewTracking(submission.metadata);
    if (!tracking) {
      tracking = buildSchoolReviewTracking({
        startDate: submission.submitted_at?.slice(0, 10) ?? simIso,
        adviserId: submission.adviser_id ?? null,
      });
    }

    const daysElapsed = calendarDaysBetween(tracking.started_at, simIso);
    const remindersDue = getRemindersDue(tracking.reminders_sent, daysElapsed);
    let metadata = { ...(submission.metadata ?? {}), school_review: { ...tracking } };
    let changed = !getSchoolReviewTracking(submission.metadata);

    for (const day of remindersDue) {
      const reviewerId = tracking.assigned_reviewer_id ?? submission.adviser_id;
      const title = `Review reminder — day ${day}`;
      const body = `"${submission.title}" — ${day === 10 ? "deadline today" : `${10 - day} days until deadline`}.`;

      await insertSchoolNotification(client, {
        userId: submission.student_id,
        type: "deadline",
        title: `Adviser review — day ${day}`,
        body: `Your submission is awaiting school review. ${body}`,
        submissionId: submission.id,
        extra: { reminder_day: day, audience: "student" },
      });
      await insertSchoolNotification(client, {
        userId: reviewerId,
        type: "deadline",
        title,
        body: `Institutional verification pending for "${submission.title}". ${body}`,
        submissionId: submission.id,
        extra: { reminder_day: day, audience: "reviewer" },
      });

      metadata.school_review.reminders_sent = [...(metadata.school_review.reminders_sent ?? []), day];
      changed = true;
      result.reminders += 1;
    }

    if (shouldEscalate(daysElapsed, tracking.escalation_level)) {
      const escalatedAt = simIso;
      const escalationDeadline = addCalendarDays(escalatedAt, ESCALATION_PERIOD_DAYS);
      const officeUserId = await resolveResearchOfficeUser(client, submission.organization_id);

      metadata.school_review = {
        ...metadata.school_review,
        escalation_level: "school_head",
        escalated_at: escalatedAt,
        escalation_deadline_at: escalationDeadline,
        assigned_reviewer_id: officeUserId ?? metadata.school_review.assigned_reviewer_id,
        assigned_reviewer_role: "research_office",
      };
      changed = true;
      result.escalated += 1;

      const { data: openVerification } = await client
        .from("review_queues")
        .select("id")
        .eq("submission_id", submission.id)
        .eq("queue_type", "school_verification")
        .in("status", ["pending", "in_progress"]);

      for (const row of openVerification ?? []) {
        await client
          .from("review_queues")
          .update({
            status: "completed",
            metadata: { decision: "auto_escalated", completed_at: new Date().toISOString() },
          })
          .eq("id", row.id);
      }

      const { data: existingEscalation } = await client
        .from("review_queues")
        .select("id")
        .eq("submission_id", submission.id)
        .eq("queue_type", "school_escalation")
        .in("status", ["pending", "in_progress"])
        .maybeSingle();

      if (!existingEscalation && submission.organization_id) {
        await client.from("review_queues").insert({
          submission_id: submission.id,
          queue_type: "school_escalation",
          organization_id: submission.organization_id,
          assigned_to: officeUserId,
          status: "pending",
          priority: 0,
          metadata: { reason: "adviser_non_response", escalated_at: escalatedAt },
        });
      }

      await insertSchoolNotification(client, {
        userId: officeUserId,
        type: "action_required",
        title: "Escalated — adviser non-response",
        body: `"${submission.title}" was escalated after the 10-day review deadline.`,
        submissionId: submission.id,
        extra: { escalation: true },
      });
      await insertSchoolNotification(client, {
        userId: submission.student_id,
        type: "deadline",
        title: "Review escalated to research office",
        body: `Your submission was escalated because the adviser did not respond within 10 days.`,
        submissionId: submission.id,
        extra: { escalation: true },
      });

      await client.from("activity_log").insert({
        action: "school_review_escalated",
        entity_type: "research_submission",
        entity_id: submission.id,
        details: { escalated_at: escalatedAt, days_elapsed: daysElapsed },
      });
    }

    if (
      metadata.school_review.escalation_level === "school_head" &&
      shouldAllowIndependent(metadata.school_review.escalated_at, simIso) &&
      metadata.school_review.escalation_level !== "independent_eligible"
    ) {
      metadata.school_review = {
        ...metadata.school_review,
        escalation_level: "independent_eligible",
        independent_eligible_at: simIso,
      };
      changed = true;
      result.independent += 1;

      await insertSchoolNotification(client, {
        userId: submission.student_id,
        type: "action_required",
        title: "Independent review now available",
        body: `The research office did not respond within ${ESCALATION_PERIOD_DAYS} days. You may continue via Independent Review.`,
        submissionId: submission.id,
        extra: { independent_eligible: true },
      });
    }

    if (changed) {
      await client.from("research_submissions").update({ metadata }).eq("id", submission.id);
    }
  }

  return result;
}

/**
 * @param {import("@supabase/supabase-js").SupabaseClient} client
 * @param {string | null} organizationId
 */
async function resolveResearchOfficeUser(client, organizationId) {
  if (!organizationId) return null;
  const { data } = await client
    .from("organization_memberships")
    .select("user_id")
    .eq("organization_id", organizationId)
    .eq("membership_role", "research_office")
    .limit(1)
    .maybeSingle();
  return data?.user_id ?? null;
}

/**
 * @param {Object} params
 * @param {string} params.queueId
 * @param {string} params.submissionId
 * @param {string} [params.reviewerId]
 */
export async function assignAlternativeReviewer({ queueId, submissionId, reviewerId }) {
  if (!(await canUseLiveSchoolVerification())) throw new Error("Sign in required.");
  const client = await schoolClient();
  const detail = await getSchoolSubmissionDetail(submissionId);
  if (!detail?.submission) throw new Error("Submission not found.");

  const simIso = toDateOnlyIso(getNow());
  const tracking = buildSchoolReviewTracking({
    startDate: simIso,
    adviserId: reviewerId ?? detail.submission.adviser_id,
    adviserRole: "adviser",
  });

  const metadata = {
    ...(detail.submission.metadata ?? {}),
    school_review: tracking,
    last_school_action: "assign_reviewer",
    last_school_action_at: new Date().toISOString(),
  };

  const { error } = await client
    .from("research_submissions")
    .update({ metadata, adviser_id: reviewerId ?? detail.submission.adviser_id })
    .eq("id", submissionId);
  if (error) throw new Error(formatDbError(error));

  if (queueId) {
    await client
      .from("review_queues")
      .update({
        status: "pending",
        assigned_to: reviewerId ?? detail.submission.adviser_id,
        metadata: { reassigned_at: new Date().toISOString() },
      })
      .eq("id", queueId);
  }

  return { status: detail.submission.status };
}

/**
 * @param {Object} params
 * @param {string} params.submissionId
 * @param {string} params.reason
 */
export async function recordSchoolRejection({ submissionId, reason }) {
  const validationError = validateCorrectionComment(reason);
  if (validationError) throw new Error(validationError);
  if (!(await canUseLiveSchoolVerification())) throw new Error("Sign in required.");

  const client = await schoolClient();
  const detail = await getSchoolSubmissionDetail(submissionId);
  if (!detail?.submission) throw new Error("Submission not found.");

  const now = new Date().toISOString();
  const metadata = {
    ...(detail.submission.metadata ?? {}),
    school_rejection: { reason: reason.trim(), at: now },
    last_school_action: "reject",
    last_school_action_at: now,
  };

  const { error } = await client
    .from("research_submissions")
    .update({ status: "withdrawn", metadata })
    .eq("id", submissionId);
  if (error) throw new Error(formatDbError(error));

  await completeOpenSchoolQueues(client, submissionId, "reject", reason.trim());

  if (detail.submission.student_id) {
    await insertSchoolNotification(client, {
      userId: detail.submission.student_id,
      type: "review_comment",
      title: "Submission rejected by institution",
      body: `Your research was rejected: ${reason.trim()}`,
      submissionId,
      extra: { action: "reject" },
    });
  }

  return { status: "withdrawn" };
}

/**
 * @param {Object} params
 * @param {string} params.submissionId
 */
export async function allowIndependentTrack({ submissionId }) {
  if (!(await canUseLiveSchoolVerification())) throw new Error("Sign in required.");

  const client = await schoolClient();
  const detail = await getSchoolSubmissionDetail(submissionId);
  if (!detail?.submission) throw new Error("Submission not found.");

  const now = new Date().toISOString();
  const metadata = {
    ...(detail.submission.metadata ?? {}),
    school_review: {
      ...(getSchoolReviewTracking(detail.submission.metadata) ?? {}),
      escalation_level: "independent_eligible",
      independent_eligible_at: toDateOnlyIso(getNow()),
      independent_allowed_by_school: true,
    },
    last_school_action: "allow_independent",
    last_school_action_at: now,
  };

  const { error } = await client
    .from("research_submissions")
    .update({ status: "independent_track", metadata })
    .eq("id", submissionId);
  if (error) throw new Error(formatDbError(error));

  await completeOpenSchoolQueues(client, submissionId, "allow_independent");

  if (detail.submission.student_id) {
    await insertSchoolNotification(client, {
      userId: detail.submission.student_id,
      type: "action_required",
      title: "Independent track approved",
      body: `You may continue "${detail.submission.title}" on the independent verification track.`,
      submissionId,
      extra: { independent: true },
    });
  }

  return { status: "independent_track" };
}

/**
 * @param {import("@supabase/supabase-js").SupabaseClient} client
 */
async function completeOpenSchoolQueues(client, submissionId, decision, comment = "") {
  const { data: queues } = await client
    .from("review_queues")
    .select("id, queue_type")
    .eq("submission_id", submissionId)
    .in("queue_type", ["school_verification", "school_escalation"])
    .in("status", ["pending", "in_progress"]);

  for (const q of queues ?? []) {
    await client
      .from("review_queues")
      .update({
        status: "completed",
        metadata: {
          decision,
          completed_at: new Date().toISOString(),
          ...(comment ? { comment } : {}),
        },
      })
      .eq("id", q.id);
  }
}

export { statusLabel, statusBadgeClass, visibilityLabel, formatRecordDate };
export {
  getSchoolReviewTracking,
  reviewDeadlineSummary,
  daysUntilDeadline,
  computeReviewDeadline,
} from "./school-review-deadline-logic.js";
