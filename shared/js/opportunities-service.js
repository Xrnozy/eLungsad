/**
 * Student Opportunities tab — matched needs and pilot interest — Phase 09.
 */
import { getClient, isConfigured } from "./supabase-client.js";
import { listMyResearch } from "./submission-service.js";

const MOBILE_PORTAL = "/mobile/";

/** @returns {Promise<import("@supabase/supabase-js").SupabaseClient>} */
function mobileClient() {
  return getClient(MOBILE_PORTAL);
}

/** @param {{ message?: string }} error */
function formatDbError(error) {
  const msg = error?.message ?? "Database error";
  if (msg.includes("row-level security")) {
    return "Permission denied — only the submitter can accept while the need is matched.";
  }
  return msg;
}

/**
 * @returns {Promise<boolean>}
 */
export async function canUseLiveOpportunities() {
  if (!(await isConfigured())) return false;
  const client = await mobileClient();
  const { data } = await client.auth.getSession();
  return Boolean(data.session);
}

/**
 * @typedef {Object} StudentOpportunity
 * @property {Object} need
 * @property {Object} submission
 * @property {number | null} relevance
 * @property {boolean} governmentInterested
 * @property {boolean} studentAccepted
 * @property {Object | null} pilot
 */

/**
 * @returns {Promise<StudentOpportunity[]>}
 */
export async function listStudentOpportunities() {
  if (!(await canUseLiveOpportunities())) return [];

  const submissions = (await listMyResearch()).filter((s) => s.ownership !== "co_author");
  const submissionIds = submissions.map((s) => s.id);
  if (!submissionIds.length) return [];

  const client = await mobileClient();
  const { data: needs, error } = await client
    .from("government_needs")
    .select("id, title, description, location, urgency, status, metadata, created_at, organizations ( name )")
    .in("status", ["matched", "in_pilot"])
    .order("created_at", { ascending: false });

  if (error) {
    console.warn("[opportunities-service] listStudentOpportunities:", error.message);
    return [];
  }

  const bySubmission = new Map(submissions.map((s) => [s.id, s]));
  const matched = (needs ?? []).filter((n) => {
    const sid = n.metadata?.matched_submission_id;
    return sid && bySubmission.has(sid);
  });

  if (!matched.length) return [];

  const needIds = matched.map((n) => n.id);
  const { data: pilots } = await client
    .from("pilot_projects")
    .select("id, status, government_need_id, submission_id, pilot_location, duration_weeks")
    .in("government_need_id", needIds);

  const pilotByNeed = new Map((pilots ?? []).map((p) => [p.government_need_id, p]));

  return matched.map((need) => {
    const submissionId = need.metadata.matched_submission_id;
    const submission = bySubmission.get(submissionId);
    const relevance =
      submission?.metadata?.dost_match?.relevance_score ?? need.metadata?.relevance_score ?? null;
    return {
      need,
      submission,
      relevance,
      governmentInterested: Boolean(need.metadata?.government_interest?.expressed_at),
      studentAccepted: Boolean(need.metadata?.student_match?.accepted_at),
      pilot: pilotByNeed.get(need.id) ?? null,
    };
  });
}

/**
 * @param {Object} params
 * @param {string} params.submissionId
 * @param {string} params.needId
 */
export async function acceptMatch({ submissionId, needId }) {
  if (!(await canUseLiveOpportunities())) throw new Error("Sign in to the student app.");

  const client = await mobileClient();
  const { data: sessionData } = await client.auth.getSession();
  const actorId = sessionData.session?.user?.id;
  if (!actorId) throw new Error("Sign in required.");

  const { data: submission, error: subError } = await client
    .from("research_submissions")
    .select("id, title, status, student_id, metadata")
    .eq("id", submissionId)
    .maybeSingle();

  if (subError || !submission) throw new Error("Research not found.");
  if (submission.student_id !== actorId) throw new Error("Only the submitter can accept a match.");
  if (!["matched", "shortlisted", "pilot"].includes(submission.status)) {
    throw new Error("This research is not in a matchable status.");
  }

  const { data: need, error: needError } = await client
    .from("government_needs")
    .select("id, title, status, metadata, organization_id, created_by")
    .eq("id", needId)
    .maybeSingle();

  if (needError || !need) throw new Error("Government need not found.");
  if (need.metadata?.matched_submission_id !== submissionId) {
    throw new Error("This need is not matched to your research.");
  }

  const now = new Date().toISOString();
  const needMetadata = {
    ...(need.metadata ?? {}),
    student_match: {
      accepted_at: now,
      accepted_by: actorId,
      submission_id: submissionId,
    },
  };

  const { data: updated, error: updateError } = await client
    .from("government_needs")
    .update({ metadata: needMetadata })
    .eq("id", needId)
    .eq("status", "matched")
    .select("id, metadata")
    .maybeSingle();

  if (updateError) throw new Error(formatDbError(updateError));
  if (!updated?.metadata?.student_match?.accepted_at) {
    throw new Error("Match acceptance did not save — the need may no longer be matched to your research.");
  }

  const notifyUserId = need.created_by;
  if (notifyUserId) {
    const { error: notifyError } = await client.from("notifications").insert({
      user_id: notifyUserId,
      type: "match",
      title: "Student accepted match",
      body: `The student team accepted the match for "${need.title}" (${submission.title}).`,
      link_path: "/government-portal/",
      metadata: {
        government_need_id: needId,
        submission_id: submissionId,
        action: "student_accept_match",
      },
    });
    if (notifyError) console.warn("[opportunities-service] acceptMatch notify:", notifyError.message);
  }

  await client.from("activity_log").insert({
    actor_id: actorId,
    action: "student_accept_match",
    entity_type: "research_submission",
    entity_id: submissionId,
    details: { government_need_id: needId },
  });

  return { submissionId, needId };
}

/**
 * @param {string} pilotId
 * @param {string} body
 */
export async function postStudentPilotMessage(pilotId, body) {
  if (!(await canUseLiveOpportunities())) throw new Error("Sign in to the student app.");

  const trimmed = body?.trim() ?? "";
  if (!trimmed) throw new Error("Message cannot be empty.");

  const client = await mobileClient();
  const { data: sessionData } = await client.auth.getSession();
  const actorId = sessionData.session?.user?.id;
  if (!actorId) throw new Error("Sign in required.");

  const { error } = await client.from("pilot_discussion_messages").insert({
    pilot_id: pilotId,
    author_id: actorId,
    body: trimmed,
  });

  if (error) throw new Error(formatDbError(error));
  return { ok: true };
}

/**
 * @param {string} pilotId
 * @returns {Promise<Object[]>}
 */
export async function listStudentPilotDiscussion(pilotId) {
  if (!(await canUseLiveOpportunities())) return [];

  const client = await mobileClient();
  const { data, error } = await client
    .from("pilot_discussion_messages")
    .select("id, body, created_at, profiles ( display_name )")
    .eq("pilot_id", pilotId)
    .order("created_at", { ascending: true });

  if (error) {
    console.warn("[opportunities-service] listStudentPilotDiscussion:", error.message);
    return [];
  }
  return data ?? [];
}
