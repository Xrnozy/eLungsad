/**
 * Pilot creation, milestones, feedback, and adoption — Phase 09.
 */
import { getClient, isConfigured } from "./supabase-client.js";
import {
  allMilestonesDone,
  clearancesComplete,
  defaultPilotMilestones,
  pilotStatusLabel,
  validatePilotFeedback,
  validatePilotProposal,
} from "./pilot-logic.js";

const GOVERNMENT_PORTAL = "/government-portal/";

/** @returns {Promise<import("@supabase/supabase-js").SupabaseClient>} */
function governmentClient() {
  return getClient(GOVERNMENT_PORTAL);
}

/** @param {{ message?: string }} error */
function formatDbError(error) {
  const msg = error?.message ?? "Database error";
  if (msg.includes("row-level security")) {
    return "Permission denied — sign in as government, express interest on a matched need, then retry.";
  }
  return msg;
}

/**
 * @returns {Promise<boolean>}
 */
export async function canUseLivePilots() {
  if (!(await isConfigured())) return false;
  const client = await governmentClient();
  const { data } = await client.auth.getSession();
  return Boolean(data.session);
}

/**
 * @returns {Promise<{ organizationId: string } | null>}
 */
async function getGovernmentMembership() {
  const client = await governmentClient();
  const { data: sessionData } = await client.auth.getSession();
  const userId = sessionData.session?.user?.id;
  if (!userId) return null;

  const { data, error } = await client
    .from("organization_memberships")
    .select("organization_id")
    .eq("user_id", userId)
    .eq("membership_role", "government")
    .limit(1)
    .maybeSingle();

  if (error || !data?.organization_id) return null;
  return { organizationId: data.organization_id };
}

/**
 * @param {import("@supabase/supabase-js").SupabaseClient} client
 * @param {Object} submission
 * @param {Object} notification
 */
async function notifyStudent(client, submission, notification) {
  if (!submission.student_id) return;
  const { error } = await client.from("notifications").insert({
    user_id: submission.student_id,
    type: notification.type ?? "pilot",
    title: notification.title,
    body: notification.body,
    link_path: "/mobile/",
    metadata: {
      submission_id: submission.id,
      ...(notification.extra ?? {}),
    },
  });
  if (error) console.warn("[pilot-service] notifyStudent:", error.message);
}

/**
 * @param {Object} params
 * @param {string} params.needId
 * @param {string} params.pilotLocation
 * @param {number} params.durationWeeks
 * @param {string} params.successCriteria
 */
export async function createPilotProposal({ needId, pilotLocation, durationWeeks, successCriteria }) {
  if (!(await canUseLivePilots())) throw new Error("Sign in to the government portal.");

  const validationError = validatePilotProposal({ pilotLocation, durationWeeks, successCriteria });
  if (validationError) throw new Error(validationError);

  const membership = await getGovernmentMembership();
  if (!membership) throw new Error("No government organization membership found.");

  const client = await governmentClient();
  const { data: sessionData } = await client.auth.getSession();
  const actorId = sessionData.session?.user?.id;
  if (!actorId) throw new Error("Sign in required.");

  const { data: need, error: needError } = await client
    .from("government_needs")
    .select("id, title, status, metadata, organization_id")
    .eq("id", needId)
    .maybeSingle();

  if (needError || !need) throw new Error("Government need not found.");
  if (need.status !== "matched") throw new Error("Pilot proposals require a matched need.");
  if (!need.metadata?.government_interest?.expressed_at) {
    throw new Error("Express interest before creating a pilot proposal.");
  }

  const submissionId = need.metadata?.matched_submission_id;
  if (!submissionId) throw new Error("No matched research linked to this need.");

  const { data: submission, error: subError } = await client
    .from("research_submissions")
    .select("id, title, student_id")
    .eq("id", submissionId)
    .maybeSingle();

  if (subError || !submission) throw new Error("Matched research not found.");

  if (need.organization_id !== membership.organizationId) {
    throw new Error("Your account is not linked to the agency that owns this need.");
  }

  const { data: pilotId, error: pilotError } = await client.rpc("create_pilot_proposal", {
    p_need_id: needId,
    p_submission_id: submissionId,
    p_pilot_location: pilotLocation.trim(),
    p_duration_weeks: durationWeeks,
    p_success_criteria: successCriteria.trim(),
    p_milestones: defaultPilotMilestones(),
  });

  if (pilotError) throw new Error(formatDbError(pilotError));
  const pilot = { id: pilotId, status: "proposed" };

  await notifyStudent(client, submission, {
    type: "pilot",
    title: "Pilot proposal received",
    body: `A government agency proposed a pilot for "${submission.title}" at ${pilotLocation.trim()}.`,
    extra: { pilot_id: pilot.id, government_need_id: needId, action: "pilot_proposed" },
  });

  await client.from("activity_log").insert({
    actor_id: actorId,
    action: "pilot_proposed",
    entity_type: "pilot_project",
    entity_id: pilot.id,
    details: { need_id: needId, submission_id: submissionId },
  });

  return { pilotId: pilot.id, status: pilot.status };
}

/**
 * @param {string} pilotId
 * @param {Record<string, boolean>} clearances
 */
export async function approvePilot(pilotId, clearances) {
  if (!(await canUseLivePilots())) throw new Error("Sign in to the government portal.");
  if (!clearancesComplete(clearances)) {
    throw new Error("Complete all clearance checklist items before approving.");
  }

  const client = await governmentClient();
  const { data: sessionData } = await client.auth.getSession();
  const actorId = sessionData.session?.user?.id;
  if (!actorId) throw new Error("Sign in required.");

  const { data: pilot, error: fetchError } = await client
    .from("pilot_projects")
    .select("id, status, submission_id, government_need_id, milestones")
    .eq("id", pilotId)
    .maybeSingle();

  if (fetchError || !pilot) throw new Error("Pilot not found.");
  if (pilot.status !== "proposed") throw new Error("Only proposed pilots can be approved.");

  const now = new Date().toISOString();

  const { error: updateError } = await client
    .from("pilot_projects")
    .update({
      status: "active",
      clearances,
      metadata: { approved_at: now, approved_by: actorId },
    })
    .eq("id", pilotId);

  if (updateError) throw new Error(formatDbError(updateError));

  const { error: needError } = await client
    .from("government_needs")
    .update({ status: "in_pilot" })
    .eq("id", pilot.government_need_id);

  if (needError) throw new Error(formatDbError(needError));

  const { error: subError } = await client
    .from("research_submissions")
    .update({ status: "pilot" })
    .eq("id", pilot.submission_id);

  if (subError) throw new Error(formatDbError(subError));

  const { data: submission } = await client
    .from("research_submissions")
    .select("id, title, student_id")
    .eq("id", pilot.submission_id)
    .maybeSingle();

  if (submission) {
    await notifyStudent(client, submission, {
      type: "pilot",
      title: "Pilot approved",
      body: `Your research "${submission.title}" is now in an approved government pilot.`,
      extra: { pilot_id: pilotId, action: "pilot_approved" },
    });
  }

  await client.from("activity_log").insert({
    actor_id: actorId,
    action: "pilot_approved",
    entity_type: "pilot_project",
    entity_id: pilotId,
    details: { submission_id: pilot.submission_id },
  });

  return { status: "active" };
}

/**
 * @returns {Promise<Object[]>}
 */
export async function listOrgPilots() {
  if (!(await canUseLivePilots())) return [];

  const client = await governmentClient();
  const { data, error } = await client
    .from("pilot_projects")
    .select(
      "id, status, pilot_location, duration_weeks, success_criteria, clearances, milestones, feedback, metadata, created_at, updated_at, government_need_id, submission_id, research_submissions ( title, field_of_study ), government_needs ( title )"
    )
    .order("created_at", { ascending: false });

  if (error) {
    console.warn("[pilot-service] listOrgPilots:", error.message);
    return [];
  }
  return data ?? [];
}

/**
 * @param {string} pilotId
 * @param {string} milestoneId
 * @param {boolean} done
 */
export async function updatePilotMilestone(pilotId, milestoneId, done) {
  if (!(await canUseLivePilots())) throw new Error("Sign in to the government portal.");

  const client = await governmentClient();
  const { data: pilot, error: fetchError } = await client
    .from("pilot_projects")
    .select("id, milestones, status")
    .eq("id", pilotId)
    .maybeSingle();

  if (fetchError || !pilot) throw new Error("Pilot not found.");

  const milestones = (pilot.milestones ?? []).map((m) =>
    m.id === milestoneId ? { ...m, done: Boolean(done) } : m
  );

  const { error } = await client.from("pilot_projects").update({ milestones }).eq("id", pilotId);

  if (error) throw new Error(formatDbError(error));
  return { milestones, allDone: allMilestonesDone(milestones) };
}

/**
 * @param {string} pilotId
 * @param {string} feedback
 */
export async function submitPilotFeedback(pilotId, feedback) {
  if (!(await canUseLivePilots())) throw new Error("Sign in to the government portal.");

  const validationError = validatePilotFeedback(feedback);
  if (validationError) throw new Error(validationError);

  const client = await governmentClient();
  const { data: sessionData } = await client.auth.getSession();
  const actorId = sessionData.session?.user?.id;

  const { error } = await client
    .from("pilot_projects")
    .update({
      status: "feedback_submitted",
      feedback: feedback.trim(),
      metadata: { feedback_at: new Date().toISOString(), feedback_by: actorId },
    })
    .eq("id", pilotId);

  if (error) throw new Error(formatDbError(error));

  await client.from("activity_log").insert({
    actor_id: actorId,
    action: "pilot_feedback_submitted",
    entity_type: "pilot_project",
    entity_id: pilotId,
    details: {},
  });

  return { status: "feedback_submitted" };
}

/**
 * @param {string} pilotId
 */
export async function requestPilotImprovement(pilotId) {
  if (!(await canUseLivePilots())) throw new Error("Sign in to the government portal.");

  const client = await governmentClient();
  const { data: sessionData } = await client.auth.getSession();
  const actorId = sessionData.session?.user?.id;

  const { error } = await client
    .from("pilot_projects")
    .update({ status: "improvement_requested" })
    .eq("id", pilotId);

  if (error) throw new Error(formatDbError(error));

  await client.from("activity_log").insert({
    actor_id: actorId,
    action: "pilot_improvement_requested",
    entity_type: "pilot_project",
    entity_id: pilotId,
    details: {},
  });

  return { status: "improvement_requested" };
}

/**
 * @param {string} pilotId
 */
export async function markPilotReadyForAdoption(pilotId) {
  if (!(await canUseLivePilots())) throw new Error("Sign in to the government portal.");

  const client = await governmentClient();
  const { data: sessionData } = await client.auth.getSession();
  const actorId = sessionData.session?.user?.id;

  const { error } = await client
    .from("pilot_projects")
    .update({
      status: "ready_for_adoption",
      metadata: { ready_at: new Date().toISOString(), ready_by: actorId },
    })
    .eq("id", pilotId);

  if (error) throw new Error(formatDbError(error));

  await client.from("activity_log").insert({
    actor_id: actorId,
    action: "pilot_ready_for_adoption",
    entity_type: "pilot_project",
    entity_id: pilotId,
    details: {},
  });

  return { status: "ready_for_adoption" };
}

/**
 * @param {string} pilotId
 * @param {string} [note]
 */
export async function finalizeAdoption(pilotId, note) {
  if (!(await canUseLivePilots())) throw new Error("Sign in to the government portal.");

  const client = await governmentClient();
  const { data: sessionData } = await client.auth.getSession();
  const actorId = sessionData.session?.user?.id;
  if (!actorId) throw new Error("Sign in required.");

  const { data: pilot, error: fetchError } = await client
    .from("pilot_projects")
    .select("id, status, submission_id, government_need_id")
    .eq("id", pilotId)
    .maybeSingle();

  if (fetchError || !pilot) throw new Error("Pilot not found.");
  if (pilot.status !== "ready_for_adoption") {
    throw new Error("Pilot must be marked ready for adoption first.");
  }

  const now = new Date().toISOString();

  const { error: pilotError } = await client
    .from("pilot_projects")
    .update({
      status: "adopted",
      metadata: { adopted_at: now, adopted_by: actorId, adoption_note: note?.trim() || null },
    })
    .eq("id", pilotId);

  if (pilotError) throw new Error(formatDbError(pilotError));

  await client.from("government_needs").update({ status: "fulfilled" }).eq("id", pilot.government_need_id);
  await client.from("research_submissions").update({ status: "adopted" }).eq("id", pilot.submission_id);

  const { data: submission } = await client
    .from("research_submissions")
    .select("id, title, student_id")
    .eq("id", pilot.submission_id)
    .maybeSingle();

  if (submission) {
    await notifyStudent(client, submission, {
      type: "pilot",
      title: "Research adopted",
      body: `Congratulations — "${submission.title}" was adopted after a successful pilot.`,
      extra: { pilot_id: pilotId, action: "adopted" },
    });
  }

  await client.from("activity_log").insert({
    actor_id: actorId,
    action: "pilot_adopted",
    entity_type: "pilot_project",
    entity_id: pilotId,
    details: { submission_id: pilot.submission_id },
  });

  return { status: "adopted" };
}

/**
 * @param {string} pilotId
 * @returns {Promise<Object[]>}
 */
export async function listPilotDiscussion(pilotId) {
  if (!(await canUseLivePilots())) return [];

  const client = await governmentClient();
  const { data, error } = await client
    .from("pilot_discussion_messages")
    .select("id, body, created_at, author_id, profiles ( display_name )")
    .eq("pilot_id", pilotId)
    .order("created_at", { ascending: true });

  if (error) {
    console.warn("[pilot-service] listPilotDiscussion:", error.message);
    return [];
  }
  return data ?? [];
}

/**
 * @param {string} pilotId
 * @param {string} body
 */
export async function postPilotDiscussionMessage(pilotId, body) {
  if (!(await canUseLivePilots())) throw new Error("Sign in to the government portal.");

  const trimmed = body?.trim() ?? "";
  if (trimmed.length < 1) throw new Error("Message cannot be empty.");

  const client = await governmentClient();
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

export { pilotStatusLabel };
