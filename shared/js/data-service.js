/**
 * Data service — read-only Supabase queries (Phase 03).
 * Write operations and auth session wiring arrive in Phase 04+.
 */
import { getClient, isConfigured } from "./supabase-client.js";

/**
 * @typedef {Object} ResearchRecord
 * @property {string} id
 * @property {string} title
 * @property {string} status
 * @property {string} [abstract]
 * @property {string} [field_of_study]
 * @property {string} [visibility]
 * @property {string} [student_id]
 * @property {string} [organization_id]
 * @property {Object} [metadata]
 * @property {string} [track]
 * @property {string} [endorsed_at]
 * @property {string} [submitted_at]
 * @property {string} [created_at]
 * @property {string} [updated_at]
 * @property {"owner" | "co_author"} [ownership]
 */

/**
 * @typedef {Object} QueueRecord
 * @property {string} id
 * @property {string} queue_type
 * @property {string} status
 * @property {string} [assigned_to]
 * @property {string} [submission_id]
 * @property {ResearchRecord} [submission]
 */

/** @param {unknown} row */
function normalizeEmbedded(row) {
  if (!row) return null;
  return Array.isArray(row) ? row[0] ?? null : row;
}

/**
 * Map DB row to ResearchRecord.
 * @param {Object} row
 * @returns {ResearchRecord}
 */
function mapResearch(row) {
  return {
    id: row.id,
    title: row.title,
    status: row.status,
    abstract: row.abstract ?? undefined,
    field_of_study: row.field_of_study ?? undefined,
    visibility: row.visibility ?? undefined,
    student_id: row.student_id ?? undefined,
    organization_id: row.organization_id ?? undefined,
    metadata: row.metadata ?? undefined,
    track: row.track ?? undefined,
    endorsed_at: row.endorsed_at ?? undefined,
    submitted_at: row.submitted_at ?? undefined,
    created_at: row.created_at ?? undefined,
    updated_at: row.updated_at ?? undefined,
  };
}

/**
 * @param {import("@supabase/supabase-js").SupabaseClient} client
 * @param {QueueRecord[]} items
 * @returns {Promise<QueueRecord[]>}
 */
async function hydrateMissingSubmissions(client, items) {
  const missingIds = [
    ...new Set(items.filter((item) => !item.submission?.title && item.submission_id).map((item) => item.submission_id)),
  ];
  if (!missingIds.length) return items;

  const { data, error } = await client
    .from("research_submissions")
    .select(
      "id, title, status, abstract, field_of_study, visibility, student_id, organization_id, metadata, track, endorsed_at, submitted_at, created_at, updated_at"
    )
    .in("id", missingIds);

  if (error) {
    console.warn("[data-service] hydrateMissingSubmissions:", error.message);
    return items;
  }

  const byId = new Map((data ?? []).map((row) => [row.id, mapResearch(row)]));
  return items.map((item) => ({
    ...item,
    submission: item.submission?.title ? item.submission : byId.get(item.submission_id) ?? item.submission,
  }));
}

/**
 * List research records visible to the authenticated user.
 * Without config or session, returns an empty array.
 * @returns {Promise<ResearchRecord[]>}
 */
export async function listResearch() {
  if (!(await isConfigured())) return [];
  try {
    const client = await getClient();
    const { data: sessionData } = await client.auth.getSession();
    if (!sessionData.session) return [];

    const { data, error } = await client
      .from("research_submissions")
      .select(
        "id, title, status, abstract, field_of_study, visibility, student_id, organization_id, metadata, created_at, updated_at"
      )
      .order("updated_at", { ascending: false });

    if (error) {
      console.warn("[data-service] listResearch:", error.message);
      return [];
    }
    return (data ?? []).map(mapResearch);
  } catch (err) {
    console.warn("[data-service] listResearch:", err);
    return [];
  }
}

/**
 * Get a single research record by ID (RLS-enforced).
 * @param {string} id
 * @returns {Promise<ResearchRecord | null>}
 */
export async function getResearch(id) {
  if (!id || !(await isConfigured())) return null;
  try {
    const client = await getClient();
    const { data: sessionData } = await client.auth.getSession();
    if (!sessionData.session) return null;

    const { data, error } = await client
      .from("research_submissions")
      .select(
        "id, title, status, abstract, field_of_study, visibility, student_id, organization_id, metadata, created_at, updated_at"
      )
      .eq("id", id)
      .maybeSingle();

    if (error) {
      console.warn("[data-service] getResearch:", error.message);
      return null;
    }
    return data ? mapResearch(data) : null;
  } catch (err) {
    console.warn("[data-service] getResearch:", err);
    return null;
  }
}

/** @type {Record<string, string>} */
const QUEUE_TYPE_ALIASES = {
  verification: "school_verification",
  school_verification: "school_verification",
  compliance: "school_compliance",
  school_compliance: "school_compliance",
  escalation: "school_escalation",
  school_escalation: "school_escalation",
  screening: "dost_screening",
  dost_screening: "dost_screening",
  evaluation: "dost_evaluation",
  dost_evaluation: "dost_evaluation",
  matching: "dost_matching",
  dost_matching: "dost_matching",
  government_matching: "government_matching",
  commercialization: "commercialization",
};

/** Gate queue rows to valid submission statuses per workflow stage. */
const QUEUE_SUBMISSION_STATUSES = {
  school_verification: ["school_review"],
  school_compliance: ["compliance_review"],
  school_escalation: ["school_review"],
  dost_screening: ["dost_screening", "endorsed", "independent_track"],
  dost_evaluation: ["dost_review"],
};

/**
 * @param {QueueRecord[]} items
 * @returns {QueueRecord[]}
 */
function dedupeQueueBySubmission(items) {
  const seen = new Set();
  return items.filter((item) => {
    const key = item.submission_id ?? item.submission?.id ?? item.id;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * List items in a review queue (read-only).
 * @param {string} queueType — e.g. "school_verification", "verification", "dost_evaluation"
 * @returns {Promise<QueueRecord[]>}
 */
export async function listQueue(queueType) {
  if (!queueType || !(await isConfigured())) return [];
  const resolvedType = QUEUE_TYPE_ALIASES[queueType] ?? queueType;

  try {
    const client = await getClient();
    const { data: sessionData } = await client.auth.getSession();
    if (!sessionData.session) return [];

    const { data, error } = await client
      .from("review_queues")
      .select(
        `
        id,
        submission_id,
        queue_type,
        status,
        assigned_to,
        priority,
        due_at,
        metadata,
        submission:research_submissions (
          id,
          title,
          status,
          abstract,
          field_of_study,
          visibility,
          student_id,
          organization_id,
          metadata,
          track,
          endorsed_at,
          submitted_at,
          created_at,
          updated_at
        )
      `
      )
      .eq("queue_type", resolvedType)
      .in("status", ["pending", "in_progress"])
      .order("priority", { ascending: true })
      .order("due_at", { ascending: true, nullsFirst: false });

    if (error) {
      console.warn("[data-service] listQueue:", error.message);
      return [];
    }

    const items = (data ?? []).map((row) => {
      const embedded = normalizeEmbedded(row.submission);
      return {
        id: row.id,
        submission_id: row.submission_id ?? embedded?.id ?? undefined,
        queue_type: row.queue_type,
        status: row.status,
        assigned_to: row.assigned_to ?? undefined,
        priority: row.priority,
        due_at: row.due_at,
        metadata: row.metadata,
        submission: embedded ? mapResearch(embedded) : undefined,
      };
    });

    const hydrated = await hydrateMissingSubmissions(client, items);
    const allowedStatuses = QUEUE_SUBMISSION_STATUSES[resolvedType];
    const filtered = allowedStatuses
      ? hydrated.filter((item) => allowedStatuses.includes(item.submission?.status))
      : hydrated;

    return dedupeQueueBySubmission(filtered);
  } catch (err) {
    console.warn("[data-service] listQueue:", err);
    return [];
  }
}

/**
 * List notifications for the current user.
 * @returns {Promise<Object[]>}
 */
export async function listNotifications() {
  if (!(await isConfigured())) return [];
  try {
    const client = await getClient();
    const { data: sessionData } = await client.auth.getSession();
    if (!sessionData.session) return [];

    const { data, error } = await client
      .from("notifications")
      .select("id, type, title, body, link_path, read_at, metadata, created_at")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      console.warn("[data-service] listNotifications:", error.message);
      return [];
    }
    return data ?? [];
  } catch (err) {
    console.warn("[data-service] listNotifications:", err);
    return [];
  }
}

/**
 * List government needs visible to the current user.
 * @returns {Promise<Object[]>}
 */
export async function listGovernmentNeeds() {
  if (!(await isConfigured())) return [];
  try {
    const client = await getClient();
    const { data: sessionData } = await client.auth.getSession();
    if (!sessionData.session) return [];

    const { data, error } = await client
      .from("government_needs")
      .select("id, title, description, location, urgency, status, metadata, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      console.warn("[data-service] listGovernmentNeeds:", error.message);
      return [];
    }
    return data ?? [];
  } catch (err) {
    console.warn("[data-service] listGovernmentNeeds:", err);
    return [];
  }
}

/** @deprecated Use citizen-report-service.js */
export { submitCitizenReport } from "./citizen-report-service.js";
