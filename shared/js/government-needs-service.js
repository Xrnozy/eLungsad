/**
 * Government needs and citizen report validation — Phase 08.
 */
import { getClient, isConfigured } from "./supabase-client.js";
import { listGovernmentNeeds } from "./data-service.js";
import {
  canConvertCitizenReport,
  canReviewCitizenReport,
  governmentNeedStatusLabel,
  validateGovernmentNeedInput,
  validateRejectionNote,
} from "./government-needs-logic.js";

const GOVERNMENT_PORTAL = "/government-portal/";

/** @returns {Promise<import("@supabase/supabase-js").SupabaseClient>} */
function governmentClient() {
  return getClient(GOVERNMENT_PORTAL);
}

/** @param {{ message?: string }} error */
function formatDbError(error) {
  const msg = error?.message ?? "Database error";
  if (msg.includes("row-level security")) {
    return "Permission denied — sign in as government and run supabase db push (migration 015).";
  }
  return msg;
}

/**
 * @returns {Promise<boolean>}
 */
export async function canUseLiveGovernmentNeeds() {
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
 * @returns {Promise<Object[]>}
 */
export async function listMyGovernmentNeeds() {
  if (!(await canUseLiveGovernmentNeeds())) return [];
  return listGovernmentNeeds();
}

/**
 * @returns {Promise<{ openNeeds: number, matchedNeeds: number, pendingReports: number, activePilots: number }>}
 */
export async function getGovernmentDashboardStats() {
  const empty = { openNeeds: 0, matchedNeeds: 0, pendingReports: 0, activePilots: 0 };
  if (!(await canUseLiveGovernmentNeeds())) return empty;

  const [needs, reports] = await Promise.all([listMyGovernmentNeeds(), listCitizenReportsForReview()]);

  return {
    openNeeds: needs.filter((n) => n.status === "open").length,
    matchedNeeds: needs.filter((n) => n.status === "matched").length,
    pendingReports: reports.filter((r) => ["submitted", "under_review"].includes(r.status)).length,
    activePilots: needs.filter((n) => n.status === "in_pilot").length,
  };
}

/**
 * @param {Object} params
 * @param {string} params.title
 * @param {string} [params.description]
 * @param {string} [params.location]
 * @param {string} [params.urgency]
 * @param {boolean} [params.publish]
 * @returns {Promise<{ id: string, status: string }>}
 */
export async function createGovernmentNeed({ title, description, location, urgency, publish = true }) {
  if (!(await canUseLiveGovernmentNeeds())) {
    throw new Error("Sign in to the government portal.");
  }

  const validationError = validateGovernmentNeedInput({ title });
  if (validationError) throw new Error(validationError);

  const membership = await getGovernmentMembership();
  if (!membership) throw new Error("No government organization membership found.");

  const client = await governmentClient();
  const { data: sessionData } = await client.auth.getSession();
  const actorId = sessionData.session?.user?.id;
  if (!actorId) throw new Error("Sign in required.");

  const now = new Date().toISOString();
  const status = publish ? "open" : "draft";

  const { data, error } = await client
    .from("government_needs")
    .insert({
      organization_id: membership.organizationId,
      created_by: actorId,
      title: title.trim(),
      description: description?.trim() || null,
      location: location?.trim() || null,
      urgency: urgency?.trim() || "routine",
      status,
      metadata: { source: "government_intake", created_at: now },
    })
    .select("id, status")
    .single();

  if (error) throw new Error(formatDbError(error));

  await client.from("activity_log").insert({
    actor_id: actorId,
    action: "government_need_created",
    entity_type: "government_need",
    entity_id: data.id,
    details: { status, title: title.trim() },
  });

  return { id: data.id, status: data.status };
}

/**
 * @returns {Promise<Object[]>}
 */
export async function listCitizenReportsForReview() {
  if (!(await canUseLiveGovernmentNeeds())) return [];

  const client = await governmentClient();
  const { data, error } = await client
    .from("citizen_reports")
    .select(
      "id, title, description, location, status, reporter_email, reporter_id, converted_need_id, metadata, created_at, updated_at"
    )
    .in("status", ["submitted", "under_review", "validated"])
    .order("created_at", { ascending: true });

  if (error) {
    console.warn("[government-needs] listCitizenReportsForReview:", error.message);
    return [];
  }
  return data ?? [];
}

/**
 * @param {import("@supabase/supabase-js").SupabaseClient} client
 * @param {Object} report
 * @param {Object} notification
 */
async function notifyCitizen(client, report, notification) {
  if (!report.reporter_id) return;
  const { error } = await client.from("notifications").insert({
    user_id: report.reporter_id,
    type: notification.type ?? "general",
    title: notification.title,
    body: notification.body,
    link_path: "/citizen-report-portal/",
    metadata: {
      citizen_report_id: report.id,
      ...(notification.extra ?? {}),
    },
  });
  if (error) console.warn("[government-needs] notifyCitizen:", error.message);
}

/**
 * @param {Object} params
 * @param {string} params.reportId
 * @param {"under_review"|"validate"|"reject"} params.action
 * @param {string} [params.note]
 */
export async function reviewCitizenReport({ reportId, action, note }) {
  if (!(await canUseLiveGovernmentNeeds())) throw new Error("Sign in to the government portal.");

  const client = await governmentClient();
  const { data: sessionData } = await client.auth.getSession();
  const actorId = sessionData.session?.user?.id;
  if (!actorId) throw new Error("Sign in required.");

  const { data: report, error: fetchError } = await client
    .from("citizen_reports")
    .select("id, title, status, reporter_id, metadata")
    .eq("id", reportId)
    .maybeSingle();

  if (fetchError || !report) throw new Error("Citizen report not found.");
  if (!canReviewCitizenReport(report.status)) {
    throw new Error(`Cannot review a report with status ${report.status}.`);
  }

  const now = new Date().toISOString();
  /** @type {Record<string, unknown>} */
  const metadata = { ...(report.metadata ?? {}), last_review_action: action, last_review_at: now, reviewed_by: actorId };

  if (action === "reject") {
    const noteError = validateRejectionNote(note);
    if (noteError) throw new Error(noteError);
    metadata.rejection_note = note?.trim();
  }

  const nextStatus =
    action === "under_review" ? "under_review" : action === "validate" ? "validated" : "rejected";

  const { error: updateError } = await client
    .from("citizen_reports")
    .update({
      status: nextStatus,
      validated_by: action === "validate" ? actorId : undefined,
      metadata,
    })
    .eq("id", reportId);

  if (updateError) throw new Error(formatDbError(updateError));

  if (action === "validate") {
    await notifyCitizen(client, report, {
      type: "general",
      title: "Report validated",
      body: `Your report "${report.title}" was validated by an authorized government user.`,
      extra: { action: "validated" },
    });
  } else if (action === "reject") {
    await notifyCitizen(client, report, {
      type: "action_required",
      title: "Report not accepted",
      body: `Your report "${report.title}" was not accepted. ${note?.trim()}`,
      extra: { action: "rejected" },
    });
  }

  await client.from("activity_log").insert({
    actor_id: actorId,
    action: `citizen_report_${action}`,
    entity_type: "citizen_report",
    entity_id: reportId,
    details: { previous_status: report.status, new_status: nextStatus },
  });

  return { status: nextStatus };
}

/**
 * @param {Object} params
 * @param {string} params.reportId
 * @param {string} [params.title]
 * @param {string} [params.description]
 * @param {string} [params.urgency]
 */
export async function convertCitizenReportToNeed({ reportId, title, description, urgency }) {
  if (!(await canUseLiveGovernmentNeeds())) throw new Error("Sign in to the government portal.");

  const membership = await getGovernmentMembership();
  if (!membership) throw new Error("No government organization membership found.");

  const client = await governmentClient();
  const { data: sessionData } = await client.auth.getSession();
  const actorId = sessionData.session?.user?.id;
  if (!actorId) throw new Error("Sign in required.");

  const { data: report, error: fetchError } = await client
    .from("citizen_reports")
    .select("id, title, description, location, status, reporter_id, metadata")
    .eq("id", reportId)
    .maybeSingle();

  if (fetchError || !report) throw new Error("Citizen report not found.");
  if (!canConvertCitizenReport(report.status)) {
    throw new Error(`Cannot convert a report with status ${report.status}.`);
  }

  const needTitle = (title?.trim() || report.title).trim();
  const needDescription = description?.trim() || report.description;
  const validationError = validateGovernmentNeedInput({ title: needTitle });
  if (validationError) throw new Error(validationError);

  const now = new Date().toISOString();

  const { data: need, error: needError } = await client
    .from("government_needs")
    .insert({
      organization_id: membership.organizationId,
      created_by: actorId,
      title: needTitle,
      description: needDescription,
      location: report.location,
      urgency: urgency?.trim() || "routine",
      status: "open",
      metadata: {
        source: "citizen_report",
        citizen_report_id: report.id,
        converted_at: now,
      },
    })
    .select("id, title")
    .single();

  if (needError) throw new Error(formatDbError(needError));

  const { error: reportError } = await client
    .from("citizen_reports")
    .update({
      status: "converted_to_need",
      validated_by: actorId,
      converted_need_id: need.id,
      metadata: {
        ...(report.metadata ?? {}),
        converted_at: now,
        converted_need_id: need.id,
      },
    })
    .eq("id", reportId);

  if (reportError) throw new Error(formatDbError(reportError));

  await notifyCitizen(client, report, {
    type: "match",
    title: "Report converted to government need",
    body: `Your report was converted into an open government need: "${need.title}".`,
    extra: { action: "converted", government_need_id: need.id },
  });

  await client.from("activity_log").insert({
    actor_id: actorId,
    action: "citizen_report_converted_to_need",
    entity_type: "citizen_report",
    entity_id: reportId,
    details: { government_need_id: need.id, need_title: need.title },
  });

  return { needId: need.id, status: "converted_to_need" };
}

/**
 * @returns {Promise<Array<{ need: Object, submission: Object | null, relevance: number | null }>>}
 */
export async function listMatchedResearchForOrg() {
  if (!(await canUseLiveGovernmentNeeds())) return [];

  const needs = (await listMyGovernmentNeeds()).filter(
    (n) => n.status === "matched" && n.metadata?.matched_submission_id
  );
  if (!needs.length) return [];

  const client = await governmentClient();
  const submissionIds = needs.map((n) => n.metadata.matched_submission_id);

  const { data: submissions, error } = await client
    .from("research_submissions")
    .select("id, title, status, field_of_study, visibility, metadata, student_id")
    .in("id", submissionIds);

  if (error) {
    console.warn("[government-needs] listMatchedResearchForOrg:", error.message);
    return [];
  }

  const byId = new Map((submissions ?? []).map((s) => [s.id, s]));

  const result = needs.map((need) => {
    const submissionId = need.metadata.matched_submission_id;
    const submission = byId.get(submissionId) ?? null;
    const relevance =
      submission?.metadata?.dost_match?.relevance_score ??
      need.metadata?.relevance_score ??
      null;
    return { need, submission, relevance };
  });
  // #region agent log
  fetch('http://127.0.0.1:7393/ingest/a3d94618-6314-4575-a824-1a4f72c924bd',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'64f0d4'},body:JSON.stringify({sessionId:'64f0d4',location:'government-needs-service.js:listMatchedResearchForOrg',message:'matched research hydration',data:{needCount:needs.length,submissionIds,foundCount:submissions?.length??0,missing:needs.filter((n)=>!byId.get(n.metadata.matched_submission_id)).map((n)=>n.id)},timestamp:Date.now(),hypothesisId:'A'})}).catch(()=>{});
  // #endregion
  return result;
}

/**
 * @param {Object} params
 * @param {string} params.needId
 * @param {string} [params.note]
 */
export async function expressInterestInMatch({ needId, note }) {
  if (!(await canUseLiveGovernmentNeeds())) throw new Error("Sign in to the government portal.");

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
  if (need.status !== "matched") throw new Error("Express interest is only available for matched needs.");

  const submissionId = need.metadata?.matched_submission_id;
  if (!submissionId) throw new Error("No matched research linked to this need.");

  const { data: submission, error: subError } = await client
    .from("research_submissions")
    .select("id, title, student_id, metadata")
    .eq("id", submissionId)
    .maybeSingle();

  if (subError || !submission) throw new Error("Matched research not found.");

  const now = new Date().toISOString();
  const metadata = {
    ...(need.metadata ?? {}),
    government_interest: {
      expressed_at: now,
      expressed_by: actorId,
      note: note?.trim() || null,
    },
  };

  const { error: updateError } = await client
    .from("government_needs")
    .update({ metadata })
    .eq("id", needId);

  if (updateError) throw new Error(formatDbError(updateError));

  if (submission.student_id) {
    const { error: notifyError } = await client.from("notifications").insert({
      user_id: submission.student_id,
      type: "match",
      title: "Government expressed interest",
      body: `An agency expressed interest in your research "${submission.title}" for need "${need.title}".`,
      link_path: "/mobile/",
      metadata: {
        government_need_id: needId,
        submission_id: submissionId,
        action: "government_interest",
      },
    });
    if (notifyError) console.warn("[government-needs] expressInterest notify:", notifyError.message);
  }

  await client.from("activity_log").insert({
    actor_id: actorId,
    action: "government_express_interest",
    entity_type: "government_need",
    entity_id: needId,
    details: { submission_id: submissionId },
  });

  return { needId };
}

export { governmentNeedStatusLabel };
