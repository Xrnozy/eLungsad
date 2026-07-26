/**
 * Student submission writes — Phase 05.
 */
import { getClient, isConfigured } from "./supabase-client.js";
import { getResearch } from "./data-service.js";
import { resolveAuthSlot } from "./permissions.js";
import { buildSchoolReviewTracking } from "./school-review-deadline-logic.js";

const DEMO_KEY = "elunsad-demo-submissions";
const MOBILE_PORTAL = "/mobile/";

/** Demo drafts are per auth slot so multi-account tabs do not share one store. */
function demoStorageKey() {
  const slot = resolveAuthSlot();
  return slot ? `${DEMO_KEY}-slot-${slot}` : DEMO_KEY;
}

/** @returns {Promise<import("@supabase/supabase-js").SupabaseClient>} */
function mobileClient() {
  return getClient(MOBILE_PORTAL);
}

/**
 * @param {import("@supabase/supabase-js").SupabaseClient} client
 * @param {{ user: { id: string, email?: string } }} session
 */
async function ensureStudentProfile(client, session) {
  const userId = session.user.id;
  const email = session.user.email ?? "";

  const { data: profile, error: fetchError } = await client
    .from("profiles")
    .select("id, role")
    .eq("id", userId)
    .maybeSingle();
  if (fetchError) throw new Error(fetchError.message);

  if (profile) {
    if (!["student", "co_author"].includes(profile.role)) {
      throw new Error(`Your role (${profile.role}) cannot submit research. Use a student account.`);
    }
    return profile;
  }

  const displayName = email.split("@")[0]?.replace(/\./g, " ") || "Student";
  const { error: insertError } = await client.from("profiles").insert({
    id: userId,
    email,
    display_name: displayName,
    role: "student",
  });
  if (insertError) {
    throw new Error(
      "No student profile for this account. Run supabase db push (migration 005) and seed.sql."
    );
  }
  return { id: userId, role: "student" };
}

/** @param {{ message?: string }} error */
function formatDbError(error) {
  const msg = error?.message ?? "Database error";
  if (msg.includes("row-level security") || msg.includes("Student account required")) {
    return "Permission denied — run supabase/quick-fix-submission.sql in Supabase SQL Editor, then sign in as a student.";
  }
  return msg;
}

/** @typedef {import("./data-service.js").ResearchRecord} ResearchRecord */

/**
 * @param {string} status
 * @returns {string}
 */
export function statusLabel(status) {
  const map = {
    draft: "Draft",
    co_author_pending: "Co-author pending",
    school_review: "School review",
    returned_for_correction: "Returned",
    compliance_review: "Compliance review",
    endorsed: "Endorsed",
    independent_track: "Independent track",
    dost_screening: "DOST screening",
    dost_review: "DOST review",
    revision_requested: "Revision requested",
    eligible: "Eligible",
    shortlisted: "Shortlisted",
    matched: "Matched",
    pilot: "Pilot",
    adopted: "Adopted",
    withdrawn: "Withdrawn",
  };
  return map[status] ?? status;
}

/**
 * @param {string} status
 * @returns {string}
 */
/**
 * @param {string} [visibility]
 * @returns {string}
 */
export function visibilityLabel(visibility) {
  const map = {
    public_summary: "Public summary",
    protected_access: "Protected access",
    confidential_review: "Confidential review",
    full_public: "Full public",
  };
  return map[visibility] ?? visibility?.replace(/_/g, " ") ?? "—";
}

/**
 * @param {string} [text]
 * @param {number} [maxLen]
 * @returns {string | null}
 */
export function truncateText(text, maxLen = 220) {
  if (!text?.trim()) return null;
  const t = text.trim();
  if (t.length <= maxLen) return t;
  return `${t.slice(0, maxLen).trimEnd()}…`;
}

/**
 * @param {string} [dateStr]
 * @returns {string}
 */
export function formatRecordDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });
}

/**
 * @param {string} [id]
 * @param {number} [head]
 * @param {number} [tail]
 * @returns {string}
 */
export function truncateId(id, head = 8, tail = 4) {
  if (!id) return "—";
  const s = String(id);
  if (s.length <= head + tail + 1) return s;
  return `${s.slice(0, head)}…${s.slice(-tail)}`;
}

/**
 * @param {string} [hash]
 * @returns {string | null}
 */
export function formatDocumentHash(hash) {
  if (!hash) return null;
  const hex = hash.replace(/^sha256:/i, "");
  if (hex.length <= 20) return hash.startsWith("sha256:") ? hash : `sha256:${hex}`;
  return `sha256:${hex.slice(0, 12)}…${hex.slice(-8)}`;
}

/**
 * @param {{ version_number?: number }[]} [versions]
 * @returns {string}
 */
export function versionLabel(versions) {
  const latest = versions?.[0];
  if (latest?.version_number != null) return `v${latest.version_number}`;
  return "No version yet";
}

/** @param {unknown} row */
function normalizeEmbedded(row) {
  if (!row) return null;
  return Array.isArray(row) ? row[0] ?? null : row;
}

export function statusBadgeClass(status) {
  if (status === "draft") return "status-badge--draft";
  if (status === "co_author_pending") return "status-badge--pending";
  if (["school_review", "compliance_review", "dost_review", "dost_screening"].includes(status)) {
    return "status-badge--review";
  }
  if (["endorsed", "eligible", "shortlisted", "matched", "pilot", "adopted"].includes(status)) {
    return "status-badge--success";
  }
  if (status === "returned_for_correction" || status === "revision_requested") return "status-badge--warning";
  return "status-badge--draft";
}

/**
 * @param {Object} submission
 * @param {Object[]} [versions]
 * @param {Object[]} [coAuthors]
 * @returns {number}
 */
export function submissionProgress(submission, versions = [], coAuthors = []) {
  let score = 0;
  if (submission?.title?.trim()) score += 20;
  if (submission?.abstract?.trim()) score += 15;
  if (submission?.field_of_study?.trim()) score += 10;
  if (versions.some((v) => v.paper_file_path)) score += 25;
  if (coAuthors.length) score += 10;
  if (submission?.visibility) score += 10;
  if (versions.some((v) => v.document_hash)) score += 10;
  return Math.min(100, score);
}

function readDemoStore() {
  try {
    const raw = localStorage.getItem(demoStorageKey());
    return raw ? JSON.parse(raw) : { submissions: [] };
  } catch {
    return { submissions: [] };
  }
}

function writeDemoStore(store) {
  localStorage.setItem(demoStorageKey(), JSON.stringify(store));
}

/**
 * @param {string} submissionId
 * @returns {Promise<void>}
 */
export async function assertCanEditSubmission(submissionId) {
  if (!(await canUseLiveSubmissions())) {
    const store = readDemoStore();
    if (!store.submissions.some((s) => s.id === submissionId)) {
      throw new Error("Submission not found.");
    }
    return;
  }
  await assertSubmissionOwner(submissionId);
}

/**
 * @param {string} submissionId
 * @returns {Promise<{ student_id: string, status: string }>}
 */
async function assertSubmissionOwner(submissionId) {
  const client = await mobileClient();
  const { data: sessionData } = await client.auth.getSession();
  const userId = sessionData.session?.user?.id;
  if (!userId) throw new Error("Sign in required.");

  const { data, error } = await client
    .from("research_submissions")
    .select("student_id, status")
    .eq("id", submissionId)
    .maybeSingle();
  if (error || !data) throw new Error("Submission not found.");
  if (data.student_id !== userId) throw new Error("You can only edit your own submissions.");
  return data;
}

function demoId() {
  return `demo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * @returns {Promise<boolean>}
 */
export async function canUseLiveSubmissions() {
  if (!(await isConfigured())) return false;
  const client = await mobileClient();
  const { data } = await client.auth.getSession();
  return Boolean(data.session);
}

/**
 * @returns {Promise<{ organizationId: string | null, organizationName: string | null }>}
 */
export async function getStudentOrganization() {
  if (!(await canUseLiveSubmissions())) {
    return { organizationId: null, organizationName: "University of Makati" };
  }
  const client = await mobileClient();
  const { data: sessionData } = await client.auth.getSession();
  const userId = sessionData.session?.user?.id;
  if (!userId) return { organizationId: null, organizationName: null };

  const { data, error } = await client
    .from("organization_memberships")
    .select("organization_id, organizations ( name )")
    .eq("user_id", userId)
    .eq("is_primary", true)
    .maybeSingle();

  if (error) {
    console.warn("[submission-service] getStudentOrganization:", error.message);
    return { organizationId: null, organizationName: null };
  }

  return {
    organizationId: data?.organization_id ?? null,
    organizationName: data?.organizations?.name ?? null,
  };
}

/**
 * Resolve display name for a submission's institution.
 * @param {string | null | undefined} organizationId
 * @returns {Promise<string>}
 */
export async function getOrganizationName(organizationId) {
  if (!(await canUseLiveSubmissions())) {
    return "University of Makati";
  }
  if (organizationId) {
    const client = await mobileClient();
    const { data, error } = await client
      .from("organizations")
      .select("name")
      .eq("id", organizationId)
      .maybeSingle();
    if (!error && data?.name) return data.name;
  }
  const { organizationName } = await getStudentOrganization();
  return organizationName ?? "Not specified";
}

/**
 * Create a short-lived signed URL for a stored research paper PDF.
 * @param {string | null | undefined} paperFilePath
 * @returns {Promise<string | null>}
 */
export async function getPaperDownloadUrl(paperFilePath) {
  if (!paperFilePath || !(await canUseLiveSubmissions())) return null;
  const client = await mobileClient();
  const { data, error } = await client.storage
    .from("research-papers")
    .createSignedUrl(paperFilePath, 3600);
  if (error) {
    console.warn("[submission-service] getPaperDownloadUrl:", error.message);
    return null;
  }
  return data?.signedUrl ?? null;
}

/** @typedef {"owner" | "co_author"} ResearchOwnership */

/**
 * @param {Object} s
 * @param {ResearchOwnership} [ownership]
 */
function mapMyResearchRow(s, ownership = "owner") {
  return {
    id: s.id,
    title: s.title,
    status: s.status,
    abstract: s.abstract ?? undefined,
    field_of_study: s.field_of_study ?? undefined,
    visibility: s.visibility ?? undefined,
    student_id: s.student_id ?? undefined,
    organization_id: s.organization_id ?? undefined,
    metadata: s.metadata ?? undefined,
    updated_at: s.updated_at,
    created_at: s.created_at,
    ownership,
  };
}

/**
 * @returns {Promise<(ResearchRecord & { ownership?: ResearchOwnership })[]>}
 */
export async function listMyResearch() {
  if (await canUseLiveSubmissions()) {
    const client = await mobileClient();
    const { data: sessionData } = await client.auth.getSession();
    const userId = sessionData.session?.user?.id;
    if (!userId) return [];

    const { data: profile } = await client.from("profiles").select("email").eq("id", userId).maybeSingle();
    const email = profile?.email?.toLowerCase();

    let coAuthorQuery = client
      .from("co_authors")
      .select(
        `
        status,
        submission:research_submissions (
          id, title, status, abstract, field_of_study, visibility, student_id, organization_id, metadata, created_at, updated_at
        )
      `
      )
      .in("status", ["pending", "confirmed"])
      .order("invited_at", { ascending: false });

    coAuthorQuery = email
      ? coAuthorQuery.or(`user_id.eq.${userId},email.eq.${email}`)
      : coAuthorQuery.eq("user_id", userId);

    const [ownedResult, coAuthorResult] = await Promise.all([
      client
        .from("research_submissions")
        .select(
          "id, title, status, abstract, field_of_study, visibility, student_id, organization_id, metadata, created_at, updated_at"
        )
        .eq("student_id", userId)
        .order("updated_at", { ascending: false }),
      coAuthorQuery,
    ]);

    if (ownedResult.error) {
      console.warn("[submission-service] listMyResearch owned:", ownedResult.error.message);
    }
    if (coAuthorResult.error) {
      console.warn("[submission-service] listMyResearch co-author:", coAuthorResult.error.message);
    }

    const byId = new Map();
    for (const s of ownedResult.data ?? []) {
      byId.set(s.id, mapMyResearchRow(s, "owner"));
    }
    for (const link of coAuthorResult.data ?? []) {
      const submission = normalizeEmbedded(link.submission);
      if (!submission?.id || submission.student_id === userId) continue;
      if (!byId.has(submission.id)) {
        byId.set(submission.id, mapMyResearchRow(submission, "co_author"));
      }
    }

    return [...byId.values()].sort(
      (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    );
  }

  const store = readDemoStore();
  return store.submissions.map((s) => mapMyResearchRow(s, "owner"));
}

/**
 * @param {string} id
 * @returns {Promise<Object | null>}
 */
export async function getSubmissionDetail(id) {
  if (!id) return null;

  if (await canUseLiveSubmissions()) {
    const client = await mobileClient();
    const { data: submission, error } = await client
      .from("research_submissions")
      .select(
        "id, title, abstract, field_of_study, status, visibility, student_id, organization_id, metadata, submitted_at, created_at, updated_at"
      )
      .eq("id", id)
      .maybeSingle();
    if (error || !submission) {
      console.warn("[submission-service] getSubmissionDetail:", error?.message);
      return null;
    }

    const [{ data: versions }, { data: coAuthors }] = await Promise.all([
      client
        .from("research_versions")
        .select("id, version_number, document_hash, paper_file_path, prototype_url, notes, created_at")
        .eq("submission_id", id)
        .order("version_number", { ascending: false }),
      client
        .from("co_authors")
        .select("id, email, display_name, status, user_id, invited_at, responded_at")
        .eq("submission_id", id)
        .order("invited_at", { ascending: true }),
    ]);

    return { submission, versions: versions ?? [], coAuthors: coAuthors ?? [] };
  }

  const store = readDemoStore();
  const row = store.submissions.find((s) => s.id === id);
  if (!row) return null;
  return {
    submission: row,
    versions: row.versions ?? [],
    coAuthors: row.coAuthors ?? [],
  };
}

/**
 * @param {{ title: string, abstract?: string, field_of_study?: string }} payload
 * @returns {Promise<{ id: string }>}
 */
export async function createDraft(payload) {
  const title = payload.title?.trim();
  if (!title) throw new Error("Title is required.");

  if (await canUseLiveSubmissions()) {
    const client = await mobileClient();
    const { data: sessionData } = await client.auth.getSession();
    const session = sessionData.session;
    const userId = session?.user?.id;
    if (!userId || !session) throw new Error("Sign in required.");

    await ensureStudentProfile(client, session);

    const { data: rpcId, error: rpcError } = await client.rpc("create_research_draft", {
      p_title: title,
      p_abstract: payload.abstract?.trim() || null,
      p_field_of_study: payload.field_of_study?.trim() || null,
    });

    if (!rpcError && rpcId) {
      return { id: rpcId };
    }

    // Fallback if RPC not deployed yet (migration 006 / quick-fix SQL)
    const { organizationId } = await getStudentOrganization();
    const { data, error } = await client
      .from("research_submissions")
      .insert({
        title,
        abstract: payload.abstract?.trim() || null,
        field_of_study: payload.field_of_study?.trim() || null,
        student_id: userId,
        organization_id: organizationId,
        status: "draft",
        visibility: "confidential_review",
      })
      .select("id")
      .single();

    if (error) {
      const hint =
        rpcError?.message?.includes("function") || error.message.includes("row-level security")
          ? " Open Supabase → SQL Editor → run supabase/quick-fix-submission.sql"
          : "";
      throw new Error(formatDbError(error) + hint);
    }
    return { id: data.id };
  }

  const store = readDemoStore();
  const id = demoId();
  const now = new Date().toISOString();
  store.submissions.unshift({
    id,
    title,
    abstract: payload.abstract?.trim() || "",
    field_of_study: payload.field_of_study?.trim() || "",
    status: "draft",
    visibility: "confidential_review",
    versions: [],
    coAuthors: [],
    created_at: now,
    updated_at: now,
  });
  writeDemoStore(store);
  return { id };
}

/**
 * @param {string} id
 * @param {Object} patch
 */
export async function updateSubmission(id, patch) {
  if (!id) throw new Error("Submission id required.");

  if (await canUseLiveSubmissions()) {
    await assertSubmissionOwner(id);
    const client = await mobileClient();
    const { error } = await client.from("research_submissions").update(patch).eq("id", id);
    if (error) throw new Error(formatDbError(error));
    return;
  }

  const store = readDemoStore();
  const row = store.submissions.find((s) => s.id === id);
  if (!row) throw new Error("Submission not found.");
  Object.assign(row, patch, { updated_at: new Date().toISOString() });
  writeDemoStore(store);
}

/**
 * @param {string} submissionId
 * @param {{ email: string, display_name: string }} author
 */
export async function addCoAuthor(submissionId, author) {
  const email = author.email?.trim().toLowerCase();
  const displayName = author.display_name?.trim();
  if (!email || !displayName) throw new Error("Co-author name and email are required.");

  if (await canUseLiveSubmissions()) {
    await assertSubmissionOwner(submissionId);
    const client = await mobileClient();
    const { data, error } = await client
      .from("co_authors")
      .insert({
        submission_id: submissionId,
        email,
        display_name: displayName,
        status: "pending",
      })
      .select("id, user_id")
      .single();
    if (error) throw new Error(formatDbError(error));
    return { linked: Boolean(data.user_id), email };
  }

  const store = readDemoStore();
  const row = store.submissions.find((s) => s.id === submissionId);
  if (!row) throw new Error("Submission not found.");
  row.coAuthors = row.coAuthors ?? [];
  if (row.coAuthors.some((c) => c.email === email)) throw new Error("Co-author already added.");
  row.coAuthors.push({ id: demoId(), email, display_name: displayName, status: "pending" });
  row.updated_at = new Date().toISOString();
  writeDemoStore(store);
}

/**
 * @param {string} submissionId
 * @param {string} coAuthorId
 */
export async function removeCoAuthor(submissionId, coAuthorId) {
  if (await canUseLiveSubmissions()) {
    await assertSubmissionOwner(submissionId);
    const client = await mobileClient();
    const { error } = await client
      .from("co_authors")
      .delete()
      .eq("id", coAuthorId)
      .eq("submission_id", submissionId);
    if (error) throw new Error(formatDbError(error));
    return;
  }

  const store = readDemoStore();
  const row = store.submissions.find((s) => s.id === submissionId);
  if (!row?.coAuthors) return;
  row.coAuthors = row.coAuthors.filter((c) => c.id !== coAuthorId);
  writeDemoStore(store);
}

/**
 * @param {ArrayBuffer} buffer
 * @returns {Promise<string>}
 */
export async function hashBuffer(buffer) {
  const hash = await crypto.subtle.digest("SHA-256", buffer);
  const hex = Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `sha256:${hex}`;
}

/**
 * @param {string} submissionId
 * @param {File} file
 * @param {{ prototypeUrl?: string, notes?: string }} [options]
 */
export async function uploadPaperVersion(submissionId, file, options = {}) {
  if (!file) throw new Error("Choose a PDF to upload.");
  if (file.type && file.type !== "application/pdf") {
    throw new Error("Research paper must be a PDF.");
  }

  const buffer = await file.arrayBuffer();
  const documentHash = await hashBuffer(buffer);

  if (await canUseLiveSubmissions()) {
    await assertSubmissionOwner(submissionId);
    const client = await mobileClient();
    const { data: sessionData } = await client.auth.getSession();
    const userId = sessionData.session?.user?.id;

    const { data: existing } = await client
      .from("research_versions")
      .select("version_number")
      .eq("submission_id", submissionId)
      .order("version_number", { ascending: false })
      .limit(1);

    const versionNumber = (existing?.[0]?.version_number ?? 0) + 1;
    const path = `${submissionId}/${versionNumber}/${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

    const { error: uploadError } = await client.storage.from("research-papers").upload(path, file, {
      upsert: true,
      contentType: "application/pdf",
    });
    if (uploadError) throw new Error(uploadError.message);

    const { error: versionError } = await client.from("research_versions").insert({
      submission_id: submissionId,
      version_number: versionNumber,
      document_hash: documentHash,
      paper_file_path: path,
      prototype_url: options.prototypeUrl?.trim() || null,
      notes: options.notes?.trim() || null,
      created_by: userId,
    });
    if (versionError) throw new Error(versionError.message);
    return { versionNumber, documentHash, paperFilePath: path };
  }

  const store = readDemoStore();
  const row = store.submissions.find((s) => s.id === submissionId);
  if (!row) throw new Error("Submission not found.");
  row.versions = row.versions ?? [];
  const versionNumber = (row.versions[0]?.version_number ?? 0) + 1;
  row.versions.unshift({
    version_number: versionNumber,
    document_hash: documentHash,
    paper_file_path: `${submissionId}/${versionNumber}/${file.name}`,
    prototype_url: options.prototypeUrl?.trim() || null,
    created_at: new Date().toISOString(),
  });
  row.updated_at = new Date().toISOString();
  writeDemoStore(store);
  return { versionNumber, documentHash, paperFilePath: row.versions[0].paper_file_path };
}

/**
 * @param {string} submissionId
 * @param {Record<string, unknown>} [verificationMetadata]
 * @returns {Promise<{ status: string }>}
 */
export async function submitForVerification(submissionId, verificationMetadata = null) {
  const detail = await getSubmissionDetail(submissionId);
  if (!detail) throw new Error("Submission not found.");

  const { submission, versions, coAuthors } = detail;
  if (!submission.title?.trim()) throw new Error("Add a title before submitting.");
  if (!versions.some((v) => v.paper_file_path || v.document_hash)) {
    throw new Error("Upload your research paper before submitting.");
  }

  const pendingCoAuthors = coAuthors.filter((c) => c.status === "pending");
  const nextStatus = pendingCoAuthors.length ? "co_author_pending" : "school_review";
  const submittedAt = new Date().toISOString();
  const submitterVerification = verificationMetadata
    ? {
        ...verificationMetadata,
        verification_flow: verificationMetadata.verification_flow ?? "submitter_egov_sim_v1",
      }
    : null;
  const schoolReviewMeta =
    nextStatus === "school_review"
      ? {
          school_review: buildSchoolReviewTracking({
            startDate: submittedAt.slice(0, 10),
            adviserId: submission.adviser_id ?? null,
          }),
          adviser_status: "not_acknowledged",
        }
      : null;
  const mergedMetadata = submitterVerification
    ? {
        ...(submission.metadata ?? {}),
        submitter_verification: submitterVerification,
        ...(schoolReviewMeta ?? {}),
      }
    : schoolReviewMeta
      ? { ...(submission.metadata ?? {}), ...schoolReviewMeta }
      : null;

  if (await canUseLiveSubmissions()) {
    await assertSubmissionOwner(submissionId);
    const client = await mobileClient();
    const updatePayload = { status: nextStatus, submitted_at: submittedAt };
    if (mergedMetadata) updatePayload.metadata = mergedMetadata;

    let { error } = await client
      .from("research_submissions")
      .update(updatePayload)
      .eq("id", submissionId);

    if (error && mergedMetadata) {
      const { error: fallbackError } = await client
        .from("research_submissions")
        .update({ status: nextStatus, submitted_at: submittedAt })
        .eq("id", submissionId);
      if (fallbackError) throw new Error(formatDbError(fallbackError));
      error = null;
    }
    if (error) throw new Error(formatDbError(error));

    if (nextStatus === "school_review") {
      const org = submission.organization_id;
      const tracking = mergedMetadata?.school_review ?? buildSchoolReviewTracking({
        startDate: submittedAt.slice(0, 10),
        adviserId: submission.adviser_id ?? null,
      });
      const { error: queueError } = await client.from("review_queues").insert({
        submission_id: submissionId,
        queue_type: "school_verification",
        organization_id: org,
        assigned_to: submission.adviser_id ?? tracking.assigned_reviewer_id ?? null,
        status: "pending",
        priority: 0,
        metadata: { source: "student_submit" },
      });
      if (queueError) console.warn("[submission-service] review queue:", queueError.message);
    }

    await client.from("activity_log").insert({
      actor_id: submission.student_id,
      action: "submit_for_verification",
      entity_type: "research_submission",
      entity_id: submissionId,
      details: {
        status: nextStatus,
        ...(submitterVerification ? { submitter_verification: submitterVerification } : {}),
      },
    });

    return { status: nextStatus };
  }

  submission.status = nextStatus;
  submission.submitted_at = submittedAt;
  submission.updated_at = submittedAt;
  if (mergedMetadata) submission.metadata = mergedMetadata;
  const store = readDemoStore();
  writeDemoStore(store);
  return { status: nextStatus };
}

/**
 * @param {string} id
 * @returns {Promise<ResearchRecord | null>}
 */
export async function getSubmissionSummary(id) {
  if (await canUseLiveSubmissions()) return getResearch(id);
  const store = readDemoStore();
  const row = store.submissions.find((s) => s.id === id);
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    status: row.status,
    abstract: row.abstract,
    field_of_study: row.field_of_study,
    visibility: row.visibility,
    updated_at: row.updated_at,
    created_at: row.created_at,
  };
}

/**
 * Notifications for the signed-in mobile user.
 * @returns {Promise<Object[]>}
 */
export async function listMyNotifications() {
  if (!(await canUseLiveSubmissions())) return [];
  const client = await mobileClient();
  const { data: sessionData } = await client.auth.getSession();
  if (!sessionData.session) return [];

  const { data, error } = await client
    .from("notifications")
    .select("id, type, title, body, link_path, read_at, metadata, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    console.warn("[submission-service] listMyNotifications:", error.message);
    return [];
  }
  return data ?? [];
}

/**
 * Pending co-author invites for the signed-in user.
 * @returns {Promise<Object[]>}
 */
export async function listCoAuthorInvites() {
  if (!(await canUseLiveSubmissions())) return [];
  const client = await mobileClient();
  const { data: sessionData } = await client.auth.getSession();
  const userId = sessionData.session?.user?.id;
  if (!userId) return [];

  const { data: profile } = await client.from("profiles").select("email").eq("id", userId).maybeSingle();
  const email = profile?.email?.toLowerCase();

  let query = client
    .from("co_authors")
    .select(
      `
      id, email, display_name, status, invited_at, submission_id,
      submission:research_submissions (
        id, title, status, abstract, field_of_study, visibility, student_id
      )
    `
    )
    .eq("status", "pending")
    .order("invited_at", { ascending: false });

  if (email) {
    query = query.or(`user_id.eq.${userId},email.eq.${email}`);
  } else {
    query = query.eq("user_id", userId);
  }

  const { data, error } = await query;
  if (error) {
    console.warn("[submission-service] listCoAuthorInvites:", error.message);
    return [];
  }

  const invites = data ?? [];
  if (!invites.length) return invites;

  const submissionIds = [...new Set(invites.map((i) => i.submission_id).filter(Boolean))];
  const studentIds = [
    ...new Set(
      invites.map((i) => normalizeEmbedded(i.submission)?.student_id).filter(Boolean)
    ),
  ];

  const [{ data: versions }, { data: students }] = await Promise.all([
    client
      .from("research_versions")
      .select("submission_id, paper_file_path, version_number")
      .in("submission_id", submissionIds)
      .order("version_number", { ascending: false }),
    studentIds.length
      ? client.from("profiles").select("id, display_name, email").in("id", studentIds)
      : Promise.resolve({ data: [] }),
  ]);

  const paperBySubmission = new Map();
  for (const v of versions ?? []) {
    if (!paperBySubmission.has(v.submission_id) && v.paper_file_path) {
      paperBySubmission.set(v.submission_id, v.version_number);
    }
  }

  const studentById = new Map((students ?? []).map((p) => [p.id, p]));

  return invites.map((inv) => {
    const submission = normalizeEmbedded(inv.submission);
    const studentId = submission?.student_id;
    const submitter = studentId ? studentById.get(studentId) : null;

    return {
      ...inv,
      submission,
      hasPaper: paperBySubmission.has(inv.submission_id),
      paperVersion: paperBySubmission.get(inv.submission_id) ?? null,
      submitterName:
        submitter?.display_name ?? submitter?.email?.split("@")[0] ?? null,
    };
  });
}

/**
 * Full invite + submission preview for co-author verification flow.
 * @param {string} inviteId
 * @returns {Promise<Object | null>}
 */
export async function getCoAuthorInviteDetail(inviteId) {
  if (!inviteId) return null;

  if (!(await canUseLiveSubmissions())) return null;

  const client = await mobileClient();
  const { data: sessionData } = await client.auth.getSession();
  const userId = sessionData.session?.user?.id;
  if (!userId) return null;

  const { data: profile } = await client.from("profiles").select("email").eq("id", userId).maybeSingle();
  const email = profile?.email?.toLowerCase();

  let inviteQuery = client
    .from("co_authors")
    .select("id, email, display_name, status, invited_at, submission_id, user_id")
    .eq("id", inviteId);

  inviteQuery = email
    ? inviteQuery.or(`user_id.eq.${userId},email.eq.${email}`)
    : inviteQuery.eq("user_id", userId);

  const { data: invite, error: inviteError } = await inviteQuery.maybeSingle();
  if (inviteError || !invite) {
    console.warn("[submission-service] getCoAuthorInviteDetail:", inviteError?.message);
    return null;
  }

  const detail = await getSubmissionDetail(invite.submission_id);
  if (!detail?.submission) {
    return { invite, submission: null, versions: [], coAuthors: [], studentName: null, hasPaper: false };
  }

  let studentName = null;
  if (detail.submission.student_id) {
    const { data: student } = await client
      .from("profiles")
      .select("display_name, email")
      .eq("id", detail.submission.student_id)
      .maybeSingle();
    studentName = student?.display_name ?? student?.email?.split("@")[0] ?? null;
  }

  const latestWithPaper = (detail.versions ?? []).find((v) => v.paper_file_path);

  return {
    invite,
    submission: detail.submission,
    versions: detail.versions ?? [],
    coAuthors: detail.coAuthors ?? [],
    studentName,
    hasPaper: Boolean(latestWithPaper),
    paperVersion: latestWithPaper?.version_number ?? null,
  };
}

/**
 * @param {string} coAuthorId
 * @param {"confirmed" | "declined"} response
 * @param {Record<string, unknown>} [metadata]
 */
export async function respondToCoAuthorInvite(coAuthorId, response, metadata = null) {
  if (!coAuthorId) throw new Error("Invite id required.");
  if (!(await canUseLiveSubmissions())) throw new Error("Sign in required.");

  const client = await mobileClient();
  const respondedAt = new Date().toISOString();
  const baseUpdate = { status: response, responded_at: respondedAt };
  let update = metadata ? { ...baseUpdate, metadata } : baseUpdate;

  let { error } = await client.from("co_authors").update(update).eq("id", coAuthorId);

  if (error && metadata) {
    const { error: fallbackError } = await client
      .from("co_authors")
      .update(baseUpdate)
      .eq("id", coAuthorId);
    if (fallbackError) throw new Error(formatDbError(fallbackError));

    const { data: sessionData } = await client.auth.getSession();
    const userId = sessionData.session?.user?.id;
    if (userId) {
      await client.from("activity_log").insert({
        actor_id: userId,
        entity_type: "co_author",
        entity_id: coAuthorId,
        action: "co_author_verified",
        details: { ...metadata, response, responded_at: respondedAt },
      });
    }
    error = null;
  }

  if (error) throw new Error(formatDbError(error));

  const { data: sessionData } = await client.auth.getSession();
  const userId = sessionData.session?.user?.id;
  if (userId) {
    await client
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("user_id", userId)
      .eq("type", "co_author")
      .filter("metadata->>co_author_id", "eq", coAuthorId);
  }
}

/**
 * Student starts independent review when eligible after escalation timeout.
 * @param {string} submissionId
 * @returns {Promise<{ status: string }>}
 */
export async function startIndependentReview(submissionId) {
  if (!(await canUseLiveSubmissions())) throw new Error("Sign in required.");
  await assertSubmissionOwner(submissionId);

  const detail = await getSubmissionDetail(submissionId);
  if (!detail?.submission) throw new Error("Submission not found.");

  const tracking = detail.submission.metadata?.school_review;
  if (
    tracking?.escalation_level !== "independent_eligible" &&
    !tracking?.independent_allowed_by_school
  ) {
    throw new Error("Independent review is not available for this submission yet.");
  }

  const client = await mobileClient();
  const now = new Date().toISOString();
  const metadata = {
    ...(detail.submission.metadata ?? {}),
    school_review: {
      ...(tracking ?? {}),
      independent_started_at: now.slice(0, 10),
    },
    track: "independent",
  };

  const { error } = await client
    .from("research_submissions")
    .update({ status: "independent_track", metadata })
    .eq("id", submissionId);
  if (error) throw new Error(formatDbError(error));

  await client.from("activity_log").insert({
    actor_id: detail.submission.student_id,
    action: "start_independent_review",
    entity_type: "research_submission",
    entity_id: submissionId,
    details: { previous_status: detail.submission.status },
  });

  return { status: "independent_track" };
}
