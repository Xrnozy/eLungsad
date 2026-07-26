/**
 * Citizen report writes — Phase 08.
 */
import { getClient, isConfigured } from "./supabase-client.js";
import {
  citizenReportStatusLabel,
  validateCitizenReportInput,
} from "./government-needs-logic.js";

const CITIZEN_PORTAL = "/citizen-report-portal/";

/** @returns {Promise<import("@supabase/supabase-js").SupabaseClient>} */
function citizenClient() {
  return getClient(CITIZEN_PORTAL);
}

/** @param {{ message?: string }} error */
function formatDbError(error) {
  const msg = error?.message ?? "Database error";
  if (msg.includes("row-level security")) {
    return "Permission denied — sign in as a citizen and run supabase db push (migration 015).";
  }
  return msg;
}

/**
 * @returns {Promise<boolean>}
 */
export async function canUseLiveCitizenReports() {
  if (!(await isConfigured())) return false;
  const client = await citizenClient();
  const { data } = await client.auth.getSession();
  return Boolean(data.session);
}

/**
 * @returns {Promise<Object[]>}
 */
export async function listMyCitizenReports() {
  if (!(await canUseLiveCitizenReports())) return [];

  const client = await citizenClient();
  const { data, error } = await client
    .from("citizen_reports")
    .select(
      "id, title, description, location, status, converted_need_id, metadata, created_at, updated_at"
    )
    .order("created_at", { ascending: false });

  if (error) {
    console.warn("[citizen-report] listMyCitizenReports:", error.message);
    return [];
  }
  return data ?? [];
}

/**
 * @param {Object} params
 * @param {string} params.title
 * @param {string} params.description
 * @param {string} [params.location]
 * @returns {Promise<{ id: string }>}
 */
export async function submitCitizenReport({ title, description, location }) {
  if (!(await canUseLiveCitizenReports())) {
    throw new Error("Sign in to the citizen report portal.");
  }

  const validationError = validateCitizenReportInput({ title, description });
  if (validationError) throw new Error(validationError);

  const client = await citizenClient();
  const { data: sessionData } = await client.auth.getSession();
  const actorId = sessionData.session?.user?.id;
  const email = sessionData.session?.user?.email ?? null;
  if (!actorId) throw new Error("Sign in required.");

  const { data, error } = await client
    .from("citizen_reports")
    .insert({
      reporter_id: actorId,
      reporter_email: email,
      title: title.trim(),
      description: description.trim(),
      location: location?.trim() || null,
      status: "submitted",
      metadata: { source: "citizen_portal", submitted_at: new Date().toISOString() },
    })
    .select("id")
    .single();

  if (error) throw new Error(formatDbError(error));

  await client.from("activity_log").insert({
    actor_id: actorId,
    action: "citizen_report_submitted",
    entity_type: "citizen_report",
    entity_id: data.id,
    details: { title: title.trim() },
  });

  return { id: data.id };
}

export { citizenReportStatusLabel };
