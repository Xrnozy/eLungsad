/**
 * Private-sector commercialization API — Phase 10.
 */
import { getClient, isConfigured } from "./supabase-client.js";
import {
  canAdvanceToNegotiation,
  canApproveNda,
  canRecordAgreement,
  canSubmitEoi,
  commercializationStatusLabel,
  initialCaseStatus,
  interestTypeLabel,
  requiresNda,
  rightsVerificationComplete,
  validateAgreementSummary,
  validateInterestType,
  validateNdaPurpose,
  validateNegotiationMessage,
} from "./commercialization-logic.js";

const COMPANY_PORTAL = "/private-company-portal/";
const DOST_PORTAL = "/dost-portal/";
const MOBILE_PORTAL = "/mobile/";

/** @param {{ message?: string }} error */
function formatDbError(error) {
  const msg = error?.message ?? "Database error";
  if (msg.includes("row-level security")) {
    return "Permission denied — sign in as a company user; research must be eligible for discovery.";
  }
  return msg;
}

/**
 * @param {string} portal
 * @returns {Promise<import("@supabase/supabase-js").SupabaseClient>}
 */
async function clientFor(portal) {
  return getClient(portal);
}

/**
 * @returns {Promise<boolean>}
 */
export async function canUseLiveCommercialization() {
  if (!(await isConfigured())) return false;
  const client = await clientFor(COMPANY_PORTAL);
  const { data } = await client.auth.getSession();
  return Boolean(data.session);
}

/**
 * @param {import("@supabase/supabase-js").SupabaseClient} client
 * @param {string} portal
 * @returns {Promise<{ organizationId: string } | null>}
 */
async function getCompanyMembership(client, portal = COMPANY_PORTAL) {
  const c = client ?? (await clientFor(portal));
  const { data: sessionData } = await c.auth.getSession();
  const userId = sessionData.session?.user?.id;
  if (!userId) return null;

  const { data, error } = await c
    .from("organization_memberships")
    .select("organization_id")
    .eq("user_id", userId)
    .eq("membership_role", "private_company")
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
    type: notification.type ?? "commercialization",
    title: notification.title,
    body: notification.body,
    link_path: "/mobile/",
    metadata: {
      submission_id: submission.id,
      ...(notification.extra ?? {}),
    },
  });
  if (error) console.warn("[commercialization-service] notifyStudent:", error.message);
}

/**
 * @returns {Promise<Object[]>}
 */
export async function listDiscoverableResearch() {
  if (!(await canUseLiveCommercialization())) return [];

  const client = await clientFor(COMPANY_PORTAL);
  const { data, error } = await client
    .from("research_submissions")
    .select("id, title, abstract, field_of_study, status, visibility, metadata, organizations ( name )")
    .in("status", ["eligible", "shortlisted", "matched", "pilot", "adopted"])
    .in("visibility", ["public_summary", "full_public", "protected_access"])
    .order("updated_at", { ascending: false });

  if (error) {
    console.warn("[commercialization-service] listDiscoverableResearch:", error.message);
    return [];
  }
  return data ?? [];
}

/**
 * @returns {Promise<Object[]>}
 */
export async function listCompanyCases() {
  if (!(await canUseLiveCommercialization())) return [];

  const client = await clientFor(COMPANY_PORTAL);
  const membership = await getCompanyMembership(client);
  if (!membership) return [];

  const { data, error } = await client
    .from("commercialization_cases")
    .select(
      `
      id, status, interest_type, nda_purpose, rights_verification, negotiation_notes,
      agreement_summary, referred_by_dost, created_at, updated_at,
      research_submissions ( id, title, visibility, field_of_study, status )
    `
    )
    .eq("company_org_id", membership.organizationId)
    .order("updated_at", { ascending: false });

  if (error) {
    console.warn("[commercialization-service] listCompanyCases:", error.message);
    return [];
  }
  return data ?? [];
}

/**
 * @returns {Promise<{ discoverable: number, ndaPending: number, eoiCount: number, activeNegotiations: number }>}
 */
export async function getCompanyDashboardStats() {
  const [discoverable, cases] = await Promise.all([listDiscoverableResearch(), listCompanyCases()]);
  return {
    discoverable: discoverable.length,
    ndaPending: cases.filter((c) => c.status === "nda_pending").length,
    eoiCount: cases.filter((c) =>
      ["eoi_submitted", "rights_verification", "negotiation", "agreement_signed"].includes(c.status)
    ).length,
    activeNegotiations: cases.filter((c) => c.status === "negotiation").length,
  };
}

/**
 * @param {Object} params
 * @param {string} params.submissionId
 * @param {string} params.purpose
 */
export async function submitNdaRequest({ submissionId, purpose }) {
  if (!(await canUseLiveCommercialization())) throw new Error("Sign in to the company portal.");

  const validationError = validateNdaPurpose(purpose);
  if (validationError) throw new Error(validationError);

  const client = await clientFor(COMPANY_PORTAL);
  const membership = await getCompanyMembership(client);
  if (!membership) throw new Error("No company organization membership found.");

  const { data: sessionData } = await client.auth.getSession();
  const actorId = sessionData.session?.user?.id;
  if (!actorId) throw new Error("Sign in required.");

  const { data: submission, error: subError } = await client
    .from("research_submissions")
    .select("id, title, student_id, visibility, status")
    .eq("id", submissionId)
    .maybeSingle();

  if (subError || !submission) throw new Error("Research record not found.");
  if (!requiresNda(submission.visibility)) {
    throw new Error("This research has a public summary — use Expression of interest directly.");
  }

  const { data: existing } = await client
    .from("commercialization_cases")
    .select("id, status")
    .eq("submission_id", submissionId)
    .eq("company_org_id", membership.organizationId)
    .maybeSingle();

  if (existing) {
    if (existing.status !== "nda_pending") {
      throw new Error(`Case already exists (${commercializationStatusLabel(existing.status)}).`);
    }
    const { data: updated, error } = await client
      .from("commercialization_cases")
      .update({ nda_purpose: purpose.trim(), updated_at: new Date().toISOString() })
      .eq("id", existing.id)
      .select()
      .single();
    if (error) throw new Error(formatDbError(error));
    return updated;
  }

  const { data: caseId, error } = await client.rpc("create_commercialization_case", {
    p_submission_id: submissionId,
    p_status: "nda_pending",
    p_nda_purpose: purpose.trim(),
  });

  if (error) throw new Error(formatDbError(error));

  const { data: created, error: fetchError } = await client
    .from("commercialization_cases")
    .select()
    .eq("id", caseId)
    .single();

  if (fetchError || !created) throw new Error(formatDbError(fetchError ?? { message: "Case not found after create." }));

  await notifyStudent(client, submission, {
    title: "Protected access request",
    body: `A company requested NDA review for "${submission.title}".`,
    extra: { case_id: created.id, action: "nda_request" },
  });

  await client.from("activity_log").insert({
    actor_id: actorId,
    action: "commercialization_nda_request",
    entity_type: "commercialization_case",
    entity_id: created.id,
    details: { submission_id: submissionId },
  });

  return created;
}

/**
 * @param {Object} params
 * @param {string} params.submissionId
 * @param {string} params.interestType
 */
export async function submitExpressionOfInterest({ submissionId, interestType }) {
  if (!(await canUseLiveCommercialization())) throw new Error("Sign in to the company portal.");

  const typeError = validateInterestType(interestType);
  if (typeError) throw new Error(typeError);

  const client = await clientFor(COMPANY_PORTAL);
  const membership = await getCompanyMembership(client);
  if (!membership) throw new Error("No company organization membership found.");

  const { data: sessionData } = await client.auth.getSession();
  const actorId = sessionData.session?.user?.id;
  if (!actorId) throw new Error("Sign in required.");

  const { data: submission, error: subError } = await client
    .from("research_submissions")
    .select("id, title, student_id, visibility, status")
    .eq("id", submissionId)
    .maybeSingle();

  if (subError || !submission) throw new Error("Research record not found.");

  const { data: existing } = await client
    .from("commercialization_cases")
    .select("id, status")
    .eq("submission_id", submissionId)
    .eq("company_org_id", membership.organizationId)
    .maybeSingle();

  if (requiresNda(submission.visibility)) {
    if (!existing || !canSubmitEoi(existing.status)) {
      throw new Error("Protected research requires approved NDA before expression of interest.");
    }
  }

  const nextStatus = "rights_verification";
  let caseRow;

  if (existing) {
    const { data: updated, error } = await client
      .from("commercialization_cases")
      .update({
        interest_type: interestType,
        status: nextStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existing.id)
      .select()
      .single();
    if (error) throw new Error(formatDbError(error));
    caseRow = updated;
  } else {
    const { data: caseId, error } = await client.rpc("create_commercialization_case", {
      p_submission_id: submissionId,
      p_status: initialCaseStatus(submission.visibility),
      p_interest_type: interestType,
    });
    if (error) throw new Error(formatDbError(error));

    const { data: created, error: fetchError } = await client
      .from("commercialization_cases")
      .select()
      .eq("id", caseId)
      .single();
    if (fetchError || !created) throw new Error(formatDbError(fetchError ?? { message: "Case not found after create." }));
    caseRow = created;

    if (caseRow.status !== nextStatus) {
      const { data: advanced, error: advError } = await client
        .from("commercialization_cases")
        .update({ status: nextStatus })
        .eq("id", caseRow.id)
        .select()
        .single();
      if (advError) throw new Error(formatDbError(advError));
      caseRow = advanced;
    }
  }

  await notifyStudent(client, submission, {
    title: "Commercial interest received",
    body: `A company submitted ${interestTypeLabel(interestType)} interest for "${submission.title}". Please verify rights.`,
    extra: { case_id: caseRow.id, action: "eoi_submitted" },
  });

  await client.from("activity_log").insert({
    actor_id: actorId,
    action: "commercialization_eoi",
    entity_type: "commercialization_case",
    entity_id: caseRow.id,
    details: { submission_id: submissionId, interest_type: interestType },
  });

  return caseRow;
}

/**
 * @param {Object} params
 * @param {string} params.caseId
 * @param {string} params.body
 */
export async function postNegotiationMessage({ caseId, body }) {
  const validationError = validateNegotiationMessage(body);
  if (validationError) throw new Error(validationError);

  const client = await clientFor(COMPANY_PORTAL);
  const { data: sessionData } = await client.auth.getSession();
  const actorId = sessionData.session?.user?.id;
  if (!actorId) throw new Error("Sign in required.");

  const { data: caseRow, error: caseError } = await client
    .from("commercialization_cases")
    .select("id, status")
    .eq("id", caseId)
    .maybeSingle();

  if (caseError || !caseRow) throw new Error("Case not found.");
  if (caseRow.status !== "negotiation") {
    throw new Error("Negotiation messages are available after rights verification.");
  }

  const { data: message, error } = await client
    .from("commercialization_messages")
    .insert({ case_id: caseId, author_id: actorId, body: body.trim() })
    .select()
    .single();

  if (error) throw new Error(formatDbError(error));
  return message;
}

/**
 * @param {Object} params
 * @param {string} params.caseId
 * @param {string} params.summary
 */
export async function proposeAgreement({ caseId, summary }) {
  if (!(await canUseLiveCommercialization())) throw new Error("Sign in to the company portal.");

  const validationError = validateAgreementSummary(summary);
  if (validationError) throw new Error(validationError);

  const client = await clientFor(COMPANY_PORTAL);
  const { data: sessionData } = await client.auth.getSession();
  const actorId = sessionData.session?.user?.id;

  const { data: caseRow, error: caseError } = await client
    .from("commercialization_cases")
    .select("id, status")
    .eq("id", caseId)
    .maybeSingle();

  if (caseError || !caseRow) throw new Error("Case not found.");
  if (!canRecordAgreement(caseRow.status)) {
    throw new Error("Agreement proposals require an active negotiation.");
  }

  const { data: updated, error } = await client
    .from("commercialization_cases")
    .update({
      agreement_summary: summary.trim(),
      metadata: { agreement_proposed_at: new Date().toISOString() },
    })
    .eq("id", caseId)
    .select()
    .single();

  if (error) throw new Error(formatDbError(error));

  await client.from("activity_log").insert({
    actor_id: actorId,
    action: "commercialization_agreement_proposed",
    entity_type: "commercialization_case",
    entity_id: caseId,
    details: { summary: summary.trim() },
  });

  return updated;
}

/**
 * @param {string} caseId
 * @returns {Promise<Object[]>}
 */
export async function listCaseMessages(caseId) {
  const client = await clientFor(COMPANY_PORTAL);
  const { data, error } = await client
    .from("commercialization_messages")
    .select("id, body, created_at, profiles ( display_name )")
    .eq("case_id", caseId)
    .order("created_at", { ascending: true });

  if (error) {
    console.warn("[commercialization-service] listCaseMessages:", error.message);
    return [];
  }
  return data ?? [];
}

// ---------------------------------------------------------------------------
// DOST facilitation
// ---------------------------------------------------------------------------

/**
 * @returns {Promise<boolean>}
 */
export async function canUseDostCommercialization() {
  if (!(await isConfigured())) return false;
  const client = await clientFor(DOST_PORTAL);
  const { data } = await client.auth.getSession();
  return Boolean(data.session);
}

/**
 * @returns {Promise<Object[]>}
 */
export async function listDostCommercializationCases() {
  if (!(await canUseDostCommercialization())) return [];

  const client = await clientFor(DOST_PORTAL);
  const { data, error } = await client
    .from("commercialization_cases")
    .select(
      `
      id, status, interest_type, nda_purpose, rights_verification, agreement_summary,
      referred_by_dost, created_at, updated_at,
      research_submissions ( id, title, visibility, student_id ),
      organizations ( name )
    `
    )
    .order("updated_at", { ascending: false });

  if (error) {
    console.warn("[commercialization-service] listDostCommercializationCases:", error.message);
    return [];
  }
  return data ?? [];
}

/**
 * @param {string} submissionId
 */
export async function referToCommercialization(submissionId) {
  if (!(await canUseDostCommercialization())) throw new Error("Sign in to the DOST portal.");

  const client = await clientFor(DOST_PORTAL);
  const { data: sessionData } = await client.auth.getSession();
  const actorId = sessionData.session?.user?.id;

  const { data: submission, error: subError } = await client
    .from("research_submissions")
    .select("id, title, status, student_id, metadata")
    .eq("id", submissionId)
    .maybeSingle();

  if (subError || !submission) throw new Error("Submission not found.");
  if (!["eligible", "shortlisted", "matched", "pilot", "adopted"].includes(submission.status)) {
    throw new Error("Only eligible or later-stage research can be referred for commercialization.");
  }

  const { data: org } = await client
    .from("organization_memberships")
    .select("organization_id")
    .eq("user_id", actorId)
    .limit(1)
    .maybeSingle();

  const orgId = org?.organization_id;
  if (!orgId) throw new Error("DOST organization membership required.");

  const { data: existing } = await client
    .from("review_queues")
    .select("id")
    .eq("submission_id", submissionId)
    .eq("queue_type", "commercialization")
    .eq("status", "pending")
    .maybeSingle();

  if (!existing) {
    const { error: queueError } = await client.from("review_queues").insert({
      submission_id: submissionId,
      queue_type: "commercialization",
      organization_id: orgId,
      status: "pending",
      metadata: { referred_at: new Date().toISOString(), source: "dost_tapi_referral" },
    });
    if (queueError) throw new Error(formatDbError(queueError));
  }

  const { error: updateError } = await client
    .from("research_submissions")
    .update({
      metadata: {
        ...(submission.metadata ?? {}),
        commercialization_referral: {
          referred_at: new Date().toISOString(),
          referred_by: actorId,
        },
      },
    })
    .eq("id", submissionId);

  if (updateError) throw new Error(formatDbError(updateError));

  await notifyStudent(client, submission, {
    title: "Commercialization referral",
    body: `"${submission.title}" was referred to DOST-TAPI for commercialization review.`,
    extra: { action: "dost_referral" },
  });

  await client.from("activity_log").insert({
    actor_id: actorId,
    action: "dost_commercialization_referral",
    entity_type: "research_submission",
    entity_id: submissionId,
    details: {},
  });

  return { submissionId };
}

/**
 * @param {string} caseId
 */
export async function approveNda(caseId) {
  if (!(await canUseDostCommercialization())) throw new Error("Sign in to the DOST portal.");

  const client = await clientFor(DOST_PORTAL);
  const { data: sessionData } = await client.auth.getSession();
  const actorId = sessionData.session?.user?.id;

  const { data: caseRow, error: caseError } = await client
    .from("commercialization_cases")
    .select("id, status, submission_id, research_submissions ( id, title, student_id )")
    .eq("id", caseId)
    .maybeSingle();

  if (caseError || !caseRow) throw new Error("Case not found.");
  if (!canApproveNda(caseRow.status)) throw new Error("NDA is not pending review.");

  const { data: updated, error } = await client
    .from("commercialization_cases")
    .update({ status: "nda_approved" })
    .eq("id", caseId)
    .select()
    .single();

  if (error) throw new Error(formatDbError(error));

  const submission = caseRow.research_submissions;
  if (submission) {
    await notifyStudent(client, submission, {
      title: "NDA approved",
      body: `Protected access was approved for commercial review of "${submission.title}".`,
      extra: { case_id: caseId, action: "nda_approved" },
    });
  }

  await client.from("activity_log").insert({
    actor_id: actorId,
    action: "commercialization_nda_approved",
    entity_type: "commercialization_case",
    entity_id: caseId,
    details: {},
  });

  return updated;
}

/**
 * @param {string} caseId
 */
export async function verifyRightsDost(caseId) {
  if (!(await canUseDostCommercialization())) throw new Error("Sign in to the DOST portal.");

  const client = await clientFor(DOST_PORTAL);
  const { data: sessionData } = await client.auth.getSession();
  const actorId = sessionData.session?.user?.id;

  const { data: caseRow, error: caseError } = await client
    .from("commercialization_cases")
    .select("id, status, rights_verification, submission_id")
    .eq("id", caseId)
    .maybeSingle();

  if (caseError || !caseRow) throw new Error("Case not found.");
  if (caseRow.status !== "rights_verification") {
    throw new Error("Rights verification is not active for this case.");
  }

  const rights = { ...(caseRow.rights_verification ?? {}), dost: true };
  const nextStatus = canAdvanceToNegotiation(caseRow.status, rights) ? "negotiation" : caseRow.status;

  const { data: updated, error } = await client
    .from("commercialization_cases")
    .update({ rights_verification: rights, status: nextStatus })
    .eq("id", caseId)
    .select()
    .single();

  if (error) throw new Error(formatDbError(error));

  await client.from("activity_log").insert({
    actor_id: actorId,
    action: "commercialization_rights_dost",
    entity_type: "commercialization_case",
    entity_id: caseId,
    details: { advanced: nextStatus === "negotiation" },
  });

  return updated;
}

/**
 * @param {string} caseId
 * @param {string} summary
 */
export async function finalizeAgreement(caseId, summary) {
  if (!(await canUseDostCommercialization())) throw new Error("Sign in to the DOST portal.");

  const validationError = validateAgreementSummary(summary);
  if (validationError) throw new Error(validationError);

  const client = await clientFor(DOST_PORTAL);
  const { data: sessionData } = await client.auth.getSession();
  const actorId = sessionData.session?.user?.id;

  const { data: caseRow, error: caseError } = await client
    .from("commercialization_cases")
    .select("id, status, research_submissions ( id, title, student_id )")
    .eq("id", caseId)
    .maybeSingle();

  if (caseError || !caseRow) throw new Error("Case not found.");
  if (!canRecordAgreement(caseRow.status) && caseRow.status !== "negotiation") {
    throw new Error("Agreement can only be recorded during negotiation.");
  }

  const { data: updated, error } = await client
    .from("commercialization_cases")
    .update({
      status: "agreement_signed",
      agreement_summary: summary.trim(),
      metadata: { finalized_at: new Date().toISOString(), finalized_by: "dost" },
    })
    .eq("id", caseId)
    .select()
    .single();

  if (error) throw new Error(formatDbError(error));

  const submission = caseRow.research_submissions;
  if (submission) {
    await notifyStudent(client, submission, {
      title: "Commercialization agreement recorded",
      body: `A facilitated agreement was recorded for "${submission.title}".`,
      extra: { case_id: caseId, action: "agreement_signed" },
    });
  }

  await client.from("activity_log").insert({
    actor_id: actorId,
    action: "commercialization_agreement_signed",
    entity_type: "commercialization_case",
    entity_id: caseId,
    details: {},
  });

  return updated;
}

// ---------------------------------------------------------------------------
// Student rights verification
// ---------------------------------------------------------------------------

/**
 * @returns {Promise<boolean>}
 */
export async function canUseStudentCommercialization() {
  if (!(await isConfigured())) return false;
  const client = await clientFor(MOBILE_PORTAL);
  const { data } = await client.auth.getSession();
  return Boolean(data.session);
}

/**
 * @returns {Promise<Object[]>}
 */
export async function listStudentCommercializationCases() {
  if (!(await canUseStudentCommercialization())) return [];

  const client = await clientFor(MOBILE_PORTAL);
  const { data: sessionData } = await client.auth.getSession();
  const studentId = sessionData.session?.user?.id;
  if (!studentId) return [];

  const { data: owned, error: ownedError } = await client
    .from("research_submissions")
    .select("id")
    .eq("student_id", studentId);
  if (ownedError) {
    console.warn("[commercialization-service] listStudentCommercializationCases owned:", ownedError.message);
    return [];
  }
  const ownedIds = (owned ?? []).map((r) => r.id);
  if (!ownedIds.length) return [];

  const { data, error } = await client
    .from("commercialization_cases")
    .select(
      `
      id, status, interest_type, rights_verification, created_at,
      research_submissions ( id, title ),
      organizations ( name )
    `
    )
    .in("submission_id", ownedIds)
    .in("status", ["nda_pending", "nda_approved", "eoi_submitted", "rights_verification", "negotiation", "agreement_signed"])
    .order("updated_at", { ascending: false });

  if (error) {
    console.warn("[commercialization-service] listStudentCommercializationCases:", error.message);
    return [];
  }
  // #region agent log
  fetch('http://127.0.0.1:7393/ingest/a3d94618-6314-4575-a824-1a4f72c924bd',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'64f0d4'},body:JSON.stringify({sessionId:'64f0d4',location:'commercialization-service.js:listStudentCommercializationCases',message:'student commercial cases',data:{studentId,ownedCount:ownedIds.length,caseCount:(data??[]).length,statuses:(data??[]).map((c)=>c.status)},timestamp:Date.now(),hypothesisId:'C'})}).catch(()=>{});
  // #endregion
  return data ?? [];
}

/**
 * @param {string} caseId
 */
export async function verifyStudentRights(caseId) {
  if (!(await canUseStudentCommercialization())) throw new Error("Sign in to the mobile app.");

  const client = await clientFor(MOBILE_PORTAL);
  const { data: sessionData } = await client.auth.getSession();
  const actorId = sessionData.session?.user?.id;

  const { data: caseRow, error: caseError } = await client
    .from("commercialization_cases")
    .select("id, status, rights_verification, submission_id")
    .eq("id", caseId)
    .maybeSingle();

  if (caseError || !caseRow) throw new Error("Case not found.");
  if (!["rights_verification", "eoi_submitted"].includes(caseRow.status)) {
    throw new Error("Rights verification is not required at this stage.");
  }

  const rights = { ...(caseRow.rights_verification ?? {}), student: true };
  const status = caseRow.status === "eoi_submitted" ? "rights_verification" : caseRow.status;
  const nextStatus = canAdvanceToNegotiation(status, rights) ? "negotiation" : status;

  const { data: updated, error } = await client
    .from("commercialization_cases")
    .update({ rights_verification: rights, status: nextStatus })
    .eq("id", caseId)
    .select()
    .single();

  if (error) throw new Error(formatDbError(error));

  await client.from("activity_log").insert({
    actor_id: actorId,
    action: "commercialization_rights_student",
    entity_type: "commercialization_case",
    entity_id: caseId,
    details: { advanced: nextStatus === "negotiation" },
  });

  return updated;
}

export { commercializationStatusLabel, interestTypeLabel, rightsVerificationComplete };
