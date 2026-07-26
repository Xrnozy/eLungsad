/**
 * DOST evaluation writes — Phase 07 MVP (screening, evaluation, shortlist, match).
 */
import { getProfile } from "./auth.js";
import { getClient, isConfigured } from "./supabase-client.js";
import { Role } from "./permissions.js";
import { listQueue, listGovernmentNeeds } from "./data-service.js";
import {
  averageScore,
  nextStatusAfterEvaluation,
  nextStatusAfterMatch,
  nextStatusAfterScreening,
  nextStatusAfterShortlist,
  validateRevisionComment,
  validateScorecard,
  SCORECARD_CRITERIA,
} from "./dost-evaluation-logic.js";
import {
  formatRecordDate,
  statusBadgeClass,
  statusLabel,
  visibilityLabel,
} from "./submission-service.js";

const DOST_PORTAL = "/dost-portal/";
const DOST_ORG_ID = "b0000000-0000-4000-8000-000000000002";

export {
  nextStatusAfterScreening,
  nextStatusAfterEvaluation,
  validateRevisionComment,
  validateScorecard,
  averageScore,
  SCORECARD_CRITERIA,
};

/** @returns {Promise<import("@supabase/supabase-js").SupabaseClient>} */
function dostClient() {
  return getClient(DOST_PORTAL);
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
    return "Permission denied — run supabase db push (migration 012) and sign in as DOST staff.";
  }
  return msg;
}

/**
 * @returns {Promise<boolean>}
 */
export async function canUseLiveDostEvaluation() {
  if (!(await isConfigured())) return false;
  const client = await dostClient();
  const { data } = await client.auth.getSession();
  return Boolean(data.session);
}

/**
 * @returns {Promise<boolean>}
 */
async function viewerIsDostAdmin() {
  const client = await dostClient();
  const { data: sessionData } = await client.auth.getSession();
  const userId = sessionData.session?.user?.id;
  if (!userId) return false;
  const profile = await getProfile(userId, DOST_PORTAL);
  return profile?.role === Role.DOST_ADMIN;
}

/**
 * @returns {Promise<import("./data-service.js").QueueRecord[]>}
 */
export async function listDostScreeningQueue() {
  return listQueue("dost_screening");
}

/**
 * @returns {Promise<import("./data-service.js").QueueRecord[]>}
 */
export async function listDostEvaluationQueue() {
  const items = await listQueue("dost_evaluation");
  if (await viewerIsDostAdmin()) return items;

  const client = await dostClient();
  const { data: sessionData } = await client.auth.getSession();
  const userId = sessionData.session?.user?.id;
  if (!userId) return items;

  return items.filter((item) => !item.assigned_to || item.assigned_to === userId);
}

/**
 * @returns {Promise<{ screening: number, evaluation: number, eligible: number, matched: number }>}
 */
export async function getDostDashboardStats() {
  const empty = { screening: 0, evaluation: 0, eligible: 0, matched: 0 };
  if (!(await canUseLiveDostEvaluation())) return empty;

  const client = await dostClient();
  const [screening, evaluation, eligibleRows] = await Promise.all([
    listDostScreeningQueue(),
    listDostEvaluationQueue(),
    client
      .from("research_submissions")
      .select("id, status")
      .in("status", ["eligible", "shortlisted", "matched"]),
  ]);

  const subs = eligibleRows.data ?? [];
  return {
    screening: screening.length,
    evaluation: evaluation.length,
    eligible: subs.filter((s) => s.status === "eligible" || s.status === "shortlisted").length,
    matched: subs.filter((s) => s.status === "matched").length,
  };
}

/**
 * @param {string} submissionId
 * @returns {Promise<Object | null>}
 */
export async function getDostSubmissionDetail(submissionId) {
  if (!submissionId || !(await canUseLiveDostEvaluation())) return null;

  const client = await dostClient();
  const { data: submission, error } = await client
    .from("research_submissions")
    .select(
      "id, title, abstract, field_of_study, status, visibility, student_id, organization_id, adviser_id, metadata, submitted_at, endorsed_at, track"
    )
    .eq("id", submissionId)
    .maybeSingle();

  if (error || !submission) {
    console.warn("[dost-evaluation] getDostSubmissionDetail:", error?.message);
    return null;
  }

  const [{ data: versions }, { data: coAuthors }, { data: student }, { data: org }, { data: activity }] =
    await Promise.all([
      client
        .from("research_versions")
        .select("id, version_number, document_hash, paper_file_path, prototype_url, created_at")
        .eq("submission_id", submissionId)
        .order("version_number", { ascending: false }),
      client
        .from("co_authors")
        .select("id, email, display_name, status")
        .eq("submission_id", submissionId),
      submission.student_id
        ? client.from("profiles").select("id, display_name, email").eq("id", submission.student_id).maybeSingle()
        : Promise.resolve({ data: null }),
      submission.organization_id
        ? client.from("organizations").select("id, name").eq("id", submission.organization_id).maybeSingle()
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
    organization: normalizeEmbedded(org),
    activity: activity ?? [],
    scorecard: submission.metadata?.dost_scorecard ?? null,
  };
}

/**
 * @param {{ display_name?: string | null, email?: string | null } | null | undefined} profile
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
 */
export async function passScreening({ queueId, submissionId, comment = "" }) {
  return applyScreeningAction({ action: "pass", queueId, submissionId, comment });
}

/**
 * @param {Object} params
 * @param {string} params.queueId
 * @param {string} params.submissionId
 * @param {string} params.comment
 */
export async function returnFromScreening({ queueId, submissionId, comment }) {
  const validationError = validateRevisionComment(comment);
  if (validationError) throw new Error(validationError);
  return applyScreeningAction({ action: "return", queueId, submissionId, comment: comment.trim() });
}

/**
 * @param {Object} params
 * @param {"pass" | "return"} params.action
 * @param {string} params.queueId
 * @param {string} params.submissionId
 * @param {string} [params.comment]
 */
async function applyScreeningAction({ action, queueId, submissionId, comment = "" }) {
  if (!(await canUseLiveDostEvaluation())) throw new Error("Sign in to the DOST portal.");

  const client = await dostClient();
  const { data: sessionData } = await client.auth.getSession();
  const actorId = sessionData.session?.user?.id;
  if (!actorId) throw new Error("Sign in required.");

  const detail = await getDostSubmissionDetail(submissionId);
  if (!detail?.submission) throw new Error("Submission not found.");

  const { submission } = detail;
  if (!["dost_screening", "endorsed", "independent_track"].includes(submission.status)) {
    throw new Error(`Cannot screen while status is ${statusLabel(submission.status)}.`);
  }

  const nextStatus = nextStatusAfterScreening(action, submission.status);
  const now = new Date().toISOString();
  const note = comment.trim() || null;

  const metadata = {
    ...(submission.metadata ?? {}),
    dost_screening: {
      decision: action,
      at: now,
      ...(note ? { comment: note } : {}),
    },
    last_dost_action: action === "pass" ? "screening_pass" : "screening_return",
    last_dost_action_at: now,
  };

  const { error: submissionError } = await client
    .from("research_submissions")
    .update({ status: nextStatus, metadata })
    .eq("id", submissionId);

  if (submissionError) throw new Error(formatDbError(submissionError));

  await client
    .from("review_queues")
    .update({
      status: "completed",
      metadata: {
        decision: action,
        completed_at: now,
        completed_by: actorId,
        ...(note ? { comment: note } : {}),
      },
    })
    .eq("id", queueId);

  if (action === "pass") {
    const { data: existingEval } = await client
      .from("review_queues")
      .select("id")
      .eq("submission_id", submissionId)
      .eq("queue_type", "dost_evaluation")
      .in("status", ["pending", "in_progress"])
      .maybeSingle();

    if (!existingEval) {
      const { error: evalQueueError } = await client.from("review_queues").insert({
        submission_id: submissionId,
        queue_type: "dost_evaluation",
        organization_id: DOST_ORG_ID,
        assigned_to: actorId,
        status: "pending",
        priority: 1,
        metadata: { source: "screening_pass" },
      });
      if (evalQueueError) console.warn("[dost-evaluation] evaluation queue:", evalQueueError.message);
    }
  }

  await notifyStudent(client, submission, {
    type: action === "pass" ? "action_required" : "review_comment",
    title: action === "pass" ? "Passed DOST screening" : "DOST screening — revision needed",
    body:
      action === "pass"
        ? `"${submission.title}" passed completeness screening and entered technical review.`
        : `"${submission.title}" was returned during screening.${note ? ` Note: ${note}` : ""}`,
    extra: { action, ...(note ? { comment: note } : {}) },
  });

  await client.from("activity_log").insert({
    actor_id: actorId,
    action: action === "pass" ? "dost_screening_pass" : "dost_screening_return",
    entity_type: "research_submission",
    entity_id: submissionId,
    details: { queue_id: queueId, new_status: nextStatus, ...(note ? { comment: note } : {}) },
  });

  return { status: nextStatus };
}

/**
 * @param {Object} params
 * @param {string} params.queueId
 * @param {string} params.submissionId
 * @param {Record<string, number>} params.scores
 */
export async function markEligible({ queueId, submissionId, scores }) {
  const validationError = validateScorecard(scores);
  if (validationError) throw new Error(validationError);
  return applyEvaluationAction({
    action: "eligible",
    queueId,
    submissionId,
    scores,
  });
}

/**
 * @param {Object} params
 * @param {string} params.queueId
 * @param {string} params.submissionId
 * @param {string} params.comment
 * @param {Record<string, number>} [params.scores]
 */
export async function requestEvaluationRevision({ queueId, submissionId, comment, scores = {} }) {
  const validationError = validateRevisionComment(comment);
  if (validationError) throw new Error(validationError);
  return applyEvaluationAction({
    action: "revision",
    queueId,
    submissionId,
    comment: comment.trim(),
    scores,
  });
}

/**
 * @param {Object} params
 * @param {"eligible" | "revision"} params.action
 * @param {string} params.queueId
 * @param {string} params.submissionId
 * @param {Record<string, number>} [params.scores]
 * @param {string} [params.comment]
 */
async function applyEvaluationAction({ action, queueId, submissionId, scores = {}, comment = "" }) {
  if (!(await canUseLiveDostEvaluation())) throw new Error("Sign in to the DOST portal.");

  const client = await dostClient();
  const { data: sessionData } = await client.auth.getSession();
  const actorId = sessionData.session?.user?.id;
  if (!actorId) throw new Error("Sign in required.");

  const detail = await getDostSubmissionDetail(submissionId);
  if (!detail?.submission) throw new Error("Submission not found.");

  const { submission } = detail;
  if (submission.status !== "dost_review") {
    throw new Error(`Cannot evaluate while status is ${statusLabel(submission.status)}.`);
  }

  if (action === "eligible") {
    const scoreError = validateScorecard(scores);
    if (scoreError) throw new Error(scoreError);
  }

  const nextStatus = nextStatusAfterEvaluation(action, submission.status);
  const now = new Date().toISOString();
  const avg = averageScore(scores);
  const note = comment.trim() || null;

  const metadata = {
    ...(submission.metadata ?? {}),
    dost_scorecard: {
      scores,
      average: avg,
      evaluated_at: now,
      evaluated_by: actorId,
      decision: action,
      ...(note ? { comment: note } : {}),
    },
    last_dost_action: action === "eligible" ? "mark_eligible" : "request_revision",
    last_dost_action_at: now,
  };

  const { error: submissionError } = await client
    .from("research_submissions")
    .update({ status: nextStatus, metadata })
    .eq("id", submissionId);

  if (submissionError) throw new Error(formatDbError(submissionError));

  await client
    .from("review_queues")
    .update({
      status: "completed",
      metadata: {
        decision: action,
        completed_at: now,
        completed_by: actorId,
        average_score: avg,
        ...(note ? { comment: note } : {}),
      },
    })
    .eq("id", queueId);

  await notifyStudent(client, submission, {
    type: action === "eligible" ? "match" : "review_comment",
    title: action === "eligible" ? "Marked eligible for matching" : "DOST technical revision requested",
    body:
      action === "eligible"
        ? `"${submission.title}" is eligible for government need matching (avg score ${avg}).`
        : `"${submission.title}" needs technical revisions.${note ? ` ${note}` : ""}`,
    extra: { action, average: avg, ...(note ? { comment: note } : {}) },
  });

  await client.from("activity_log").insert({
    actor_id: actorId,
    action: action === "eligible" ? "dost_mark_eligible" : "dost_request_revision",
    entity_type: "research_submission",
    entity_id: submissionId,
    details: { queue_id: queueId, new_status: nextStatus, average: avg, scores },
  });

  return { status: nextStatus };
}

/**
 * @param {string} submissionId
 */
export async function shortlistResearch(submissionId) {
  if (!(await canUseLiveDostEvaluation())) throw new Error("Sign in to the DOST portal.");

  const client = await dostClient();
  const { data: sessionData } = await client.auth.getSession();
  const actorId = sessionData.session?.user?.id;

  const detail = await getDostSubmissionDetail(submissionId);
  if (!detail?.submission) throw new Error("Submission not found.");

  const { submission } = detail;
  if (submission.status !== "eligible") {
    throw new Error(`Shortlist only applies to eligible research (current: ${statusLabel(submission.status)}).`);
  }

  const nextStatus = nextStatusAfterShortlist(submission.status);
  const now = new Date().toISOString();

  const { error } = await client
    .from("research_submissions")
    .update({
      status: nextStatus,
      metadata: {
        ...(submission.metadata ?? {}),
        shortlisted_at: now,
        last_dost_action: "shortlist",
        last_dost_action_at: now,
      },
    })
    .eq("id", submissionId);

  if (error) throw new Error(formatDbError(error));

  await notifyStudent(client, submission, {
    type: "match",
    title: "Research shortlisted",
    body: `"${submission.title}" was shortlisted for pilot consideration.`,
    extra: { action: "shortlist" },
  });

  await client.from("activity_log").insert({
    actor_id: actorId,
    action: "dost_shortlist",
    entity_type: "research_submission",
    entity_id: submissionId,
    details: { new_status: nextStatus },
  });

  return { status: nextStatus };
}

/**
 * @returns {Promise<Object[]>}
 */
export async function listMatchCandidates() {
  if (!(await canUseLiveDostEvaluation())) return [];

  const client = await dostClient();
  const { data, error } = await client
    .from("research_submissions")
    .select("id, title, status, field_of_study, metadata, student_id")
    .in("status", ["eligible", "shortlisted"])
    .order("updated_at", { ascending: false });

  if (error) {
    console.warn("[dost-evaluation] listMatchCandidates:", error.message);
    return [];
  }
  return data ?? [];
}

/**
 * @returns {Promise<Object[]>}
 */
export async function listOpenGovernmentNeeds() {
  const needs = await listGovernmentNeeds();
  return needs.filter((n) => n.status === "open");
}

/**
 * @param {Object} params
 * @param {string} params.submissionId
 * @param {string} params.needId
 */
export async function matchToGovernmentNeed({ submissionId, needId }) {
  if (!(await canUseLiveDostEvaluation())) throw new Error("Sign in to the DOST portal.");
  if (!needId) throw new Error("Select a government need to match.");

  const client = await dostClient();
  const { data: sessionData } = await client.auth.getSession();
  const actorId = sessionData.session?.user?.id;

  const detail = await getDostSubmissionDetail(submissionId);
  if (!detail?.submission) throw new Error("Submission not found.");

  const { submission } = detail;
  if (!["eligible", "shortlisted"].includes(submission.status)) {
    throw new Error(`Cannot match while status is ${statusLabel(submission.status)}.`);
  }

  const { data: need, error: needError } = await client
    .from("government_needs")
    .select("id, title, status, organization_id")
    .eq("id", needId)
    .maybeSingle();

  if (needError || !need) throw new Error("Government need not found.");
  if (need.status !== "open") throw new Error("That government need is no longer open.");

  const nextStatus = nextStatusAfterMatch(submission.status);
  const now = new Date().toISOString();
  const relevance = submission.metadata?.dost_scorecard?.average
    ? Math.min(99, Math.round(Number(submission.metadata.dost_scorecard.average) * 20))
    : 75;

  const metadata = {
    ...(submission.metadata ?? {}),
    dost_match: {
      need_id: needId,
      need_title: need.title,
      relevance_score: relevance,
      matched_at: now,
      matched_by: actorId,
    },
    last_dost_action: "match",
    last_dost_action_at: now,
  };

  const { error: submissionError } = await client
    .from("research_submissions")
    .update({ status: nextStatus, metadata })
    .eq("id", submissionId);

  if (submissionError) throw new Error(formatDbError(submissionError));

  const { error: needUpdateError } = await client
    .from("government_needs")
    .update({
      status: "matched",
      metadata: { matched_submission_id: submissionId, matched_at: now },
    })
    .eq("id", needId);

  if (needUpdateError) throw new Error(formatDbError(needUpdateError));

  const { data: existingMatchQueue } = await client
    .from("review_queues")
    .select("id")
    .eq("submission_id", submissionId)
    .eq("queue_type", "dost_matching")
    .in("status", ["pending", "in_progress"])
    .maybeSingle();

  if (!existingMatchQueue) {
    await client.from("review_queues").insert({
      submission_id: submissionId,
      queue_type: "dost_matching",
      organization_id: DOST_ORG_ID,
      status: "completed",
      priority: 1,
      metadata: { need_id: needId, relevance_score: relevance, completed_at: now },
    });
  } else {
    await client
      .from("review_queues")
      .update({
        status: "completed",
        metadata: { need_id: needId, relevance_score: relevance, completed_at: now },
      })
      .eq("id", existingMatchQueue.id);
  }

  await notifyStudent(client, submission, {
    type: "match",
    title: "Matched to government need",
    body: `"${submission.title}" was matched to "${need.title}" (relevance ${relevance}).`,
    extra: { need_id: needId, relevance_score: relevance },
  });

  await client.from("activity_log").insert({
    actor_id: actorId,
    action: "dost_match_need",
    entity_type: "research_submission",
    entity_id: submissionId,
    details: { need_id: needId, relevance_score: relevance, new_status: nextStatus },
  });

  return { status: nextStatus, relevance };
}

/**
 * @param {string} queueId
 * @param {string} evaluatorId
 */
export async function assignEvaluator({ queueId, evaluatorId }) {
  if (!(await viewerIsDostAdmin())) {
    throw new Error("Only DOST administrators can assign evaluators.");
  }
  if (!evaluatorId) throw new Error("Select an evaluator.");

  const client = await dostClient();
  const { error } = await client
    .from("review_queues")
    .update({
      assigned_to: evaluatorId,
      status: "in_progress",
      metadata: { assigned_at: new Date().toISOString() },
    })
    .eq("id", queueId);

  if (error) throw new Error(formatDbError(error));
  return { assigned_to: evaluatorId };
}

/**
 * @param {import("@supabase/supabase-js").SupabaseClient} client
 */
async function notifyStudent(client, submission, { type, title, body, extra = {} }) {
  if (!submission.student_id) return;
  const { error } = await client.from("notifications").insert({
    user_id: submission.student_id,
    type,
    title,
    body,
    link_path: "/mobile/",
    metadata: { submission_id: submission.id, ...extra },
  });
  if (error) console.warn("[dost-evaluation] notification:", error.message);
}

export { statusLabel, statusBadgeClass, visibilityLabel, formatRecordDate };
