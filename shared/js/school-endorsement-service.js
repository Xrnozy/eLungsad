/**
 * School → DOST endorsement — Phase 07 bridge (research office only).
 */
import { getClient, isConfigured } from "./supabase-client.js";
import { listQueue } from "./data-service.js";
import { statusLabel } from "./submission-service.js";

const SCHOOL_PORTAL = "/school-portal/";
const DOST_ORG_ID = "b0000000-0000-4000-8000-000000000002";

/** @returns {Promise<import("@supabase/supabase-js").SupabaseClient>} */
function schoolClient() {
  return getClient(SCHOOL_PORTAL);
}

/** @param {{ message?: string }} error */
function formatDbError(error) {
  const msg = error?.message ?? "Database error";
  if (msg.includes("row-level security")) {
    return "Permission denied — sign in as research office and run supabase db push (migrations 012–014).";
  }
  return msg;
}

/**
 * @returns {Promise<boolean>}
 */
export async function canUseLiveSchoolEndorsement() {
  if (!(await isConfigured())) return false;
  const client = await schoolClient();
  const { data } = await client.auth.getSession();
  return Boolean(data.session);
}

/**
 * Compliance queue items ready for endorsement.
 * @returns {Promise<import("./data-service.js").QueueRecord[]>}
 */
export async function listEndorsementQueue() {
  return listQueue("school_compliance");
}

/**
 * @param {string} submissionId
 * @returns {Promise<Object | null>}
 */
export async function getEndorsementDetail(submissionId) {
  if (!submissionId || !(await canUseLiveSchoolEndorsement())) return null;

  const client = await schoolClient();
  const { data: submission, error } = await client
    .from("research_submissions")
    .select(
      "id, title, abstract, field_of_study, status, visibility, student_id, organization_id, metadata, submitted_at"
    )
    .eq("id", submissionId)
    .maybeSingle();

  if (error || !submission) return null;

  const { data: student } = submission.student_id
    ? await client.from("profiles").select("id, display_name, email").eq("id", submission.student_id).maybeSingle()
    : { data: null };

  return { submission, student };
}

/**
 * @param {Object} params
 * @param {string} params.queueId
 * @param {string} params.submissionId
 * @returns {Promise<{ status: string }>}
 */
export async function endorseToDost({ queueId, submissionId }) {
  if (!(await canUseLiveSchoolEndorsement())) {
    throw new Error("Sign in to the school portal as research office.");
  }

  const client = await schoolClient();
  const { data: sessionData } = await client.auth.getSession();
  const actorId = sessionData.session?.user?.id;
  if (!actorId) throw new Error("Sign in required.");

  const detail = await getEndorsementDetail(submissionId);
  if (!detail?.submission) throw new Error("Submission not found.");

  const { submission } = detail;
  if (submission.status !== "compliance_review") {
    throw new Error(`Cannot endorse while status is ${statusLabel(submission.status)}.`);
  }

  const now = new Date().toISOString();
  const nextStatus = "dost_screening";
  const metadata = {
    ...(submission.metadata ?? {}),
    endorsed_at: now,
    endorsed_by: actorId,
    last_school_action: "endorse_dost",
    last_school_action_at: now,
  };

  // ponytail: insert dost_screening queue before status update — migration 012 RLS checks compliance_review
  const { data: existingScreening } = await client
    .from("review_queues")
    .select("id")
    .eq("submission_id", submissionId)
    .eq("queue_type", "dost_screening")
    .in("status", ["pending", "in_progress"])
    .maybeSingle();

  if (!existingScreening) {
    const { error: queueError } = await client.from("review_queues").insert({
      submission_id: submissionId,
      queue_type: "dost_screening",
      organization_id: DOST_ORG_ID,
      status: "pending",
      priority: 1,
      metadata: { source: "school_endorsement" },
    });
    if (queueError) throw new Error(formatDbError(queueError));
  }

  const { error: submissionError } = await client
    .from("research_submissions")
    .update({ status: nextStatus, endorsed_at: now, metadata })
    .eq("id", submissionId);

  if (submissionError) throw new Error(formatDbError(submissionError));

  if (queueId) {
    const { error: completeError } = await client
      .from("review_queues")
      .update({
        status: "completed",
        metadata: { decision: "endorsed", completed_at: now, completed_by: actorId },
      })
      .eq("id", queueId);
    if (completeError) throw new Error(formatDbError(completeError));
  }

  if (submission.student_id) {
    const { error: notifyError } = await client.from("notifications").insert({
      user_id: submission.student_id,
      type: "action_required",
      title: "Endorsed to DOST",
      body: `Your research "${submission.title}" was endorsed by your institution and is now in DOST screening.`,
      link_path: "/mobile/",
      metadata: { submission_id: submissionId, action: "endorsed" },
    });
    if (notifyError) console.warn("[school-endorsement] notification:", notifyError.message);
  }

  await client.from("activity_log").insert({
    actor_id: actorId,
    action: "school_endorse_to_dost",
    entity_type: "research_submission",
    entity_id: submissionId,
    details: { queue_id: queueId, previous_status: submission.status, new_status: nextStatus },
  });

  return { status: nextStatus };
}
