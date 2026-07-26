/**
 * Cross-portal operations — notifications, activity log, search, deadlines, reports.
 */
import { getClient, isConfigured } from "./supabase-client.js";
import { Role } from "./permissions.js";
import {
  daysUntilDeadline,
  getSchoolReviewTracking,
} from "./school-review-deadline-logic.js";
import { getNow, toDateOnlyIso } from "./sim-clock.js";
import { isSearchableQuery, normalizeSearchQuery } from "./operations-logic.js";

/** @param {string} portal */
async function portalClient(portal) {
  return getClient(portal);
}

/**
 * @param {string} portal
 * @returns {Promise<boolean>}
 */
export async function canUseLiveOperations(portal) {
  if (!(await isConfigured())) return false;
  const client = await portalClient(portal);
  const { data } = await client.auth.getSession();
  return Boolean(data.session);
}

/**
 * @param {string} portal
 * @returns {Promise<Object[]>}
 */
export async function listPortalNotifications(portal) {
  if (!(await canUseLiveOperations(portal))) return [];
  const client = await portalClient(portal);
  const { data, error } = await client
    .from("notifications")
    .select("id, type, title, body, link_path, read_at, metadata, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    console.warn("[operations-service] listPortalNotifications:", error.message);
    return [];
  }
  return data ?? [];
}

/**
 * @param {string} portal
 * @returns {Promise<number>}
 */
export async function countUnreadNotifications(portal) {
  const notes = await listPortalNotifications(portal);
  return notes.filter((n) => !n.read_at).length;
}

/**
 * @param {string} portal
 * @param {string} id
 * @returns {Promise<boolean>}
 */
export async function markNotificationRead(portal, id) {
  if (!id || !(await canUseLiveOperations(portal))) return false;
  const client = await portalClient(portal);
  const { error } = await client
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id)
    .is("read_at", null);
  if (error) {
    console.warn("[operations-service] markNotificationRead:", error.message);
    return false;
  }
  return true;
}

/**
 * @param {string} portal
 * @returns {Promise<number>}
 */
export async function markAllNotificationsRead(portal) {
  if (!(await canUseLiveOperations(portal))) return 0;
  const client = await portalClient(portal);
  const { data, error } = await client
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .is("read_at", null)
    .select("id");

  if (error) {
    console.warn("[operations-service] markAllNotificationsRead:", error.message);
    return 0;
  }
  return data?.length ?? 0;
}

/**
 * @param {string} portal
 * @param {{ limit?: number }} [options]
 * @returns {Promise<Object[]>}
 */
export async function listRecentActivity(portal, options = {}) {
  if (!(await canUseLiveOperations(portal))) return [];
  const limit = options.limit ?? 25;
  const client = await portalClient(portal);
  const { data, error } = await client
    .from("activity_log")
    .select("id, actor_id, entity_type, entity_id, action, details, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.warn("[operations-service] listRecentActivity:", error.message);
    return [];
  }

  const rows = data ?? [];
  const actorIds = [...new Set(rows.map((r) => r.actor_id).filter(Boolean))];
  if (!actorIds.length) return rows;

  const { data: actors } = await client
    .from("profiles")
    .select("id, display_name, email")
    .in("id", actorIds);

  const actorById = new Map((actors ?? []).map((a) => [a.id, a]));
  return rows.map((row) => ({
    ...row,
    actor_name:
      actorById.get(row.actor_id)?.display_name ??
      actorById.get(row.actor_id)?.email?.split("@")[0] ??
      "System",
  }));
}

/**
 * @param {string} portal
 * @param {string} role
 * @returns {Promise<Object[]>}
 */
export async function listUpcomingDeadlines(portal, role) {
  if (!(await canUseLiveOperations(portal))) return [];
  const client = await portalClient(portal);
  const nowIso = toDateOnlyIso(getNow());
  const items = [];

  const { data: queues } = await client
    .from("review_queues")
    .select("id, queue_type, due_at, submission_id, submission:research_submissions(title, status)")
    .in("status", ["pending", "in_progress"])
    .not("due_at", "is", null)
    .order("due_at", { ascending: true })
    .limit(20);

  for (const row of queues ?? []) {
    const submission = Array.isArray(row.submission) ? row.submission[0] : row.submission;
    const dueDate = row.due_at?.slice(0, 10);
    items.push({
      id: row.id,
      kind: "queue",
      title: submission?.title ?? "Queue item",
      subtitle: row.queue_type.replace(/_/g, " "),
      due_at: dueDate,
      days_remaining: daysUntilDeadline(dueDate, nowIso),
      entity_type: "review_queue",
      entity_id: row.id,
    });
  }

  if ([Role.ADVISER, Role.RESEARCH_OFFICE].includes(role)) {
    const { data: submissions } = await client
      .from("research_submissions")
      .select("id, title, status, metadata")
      .eq("status", "school_review")
      .limit(30);

    for (const row of submissions ?? []) {
      const tracking = getSchoolReviewTracking(row.metadata);
      if (!tracking?.deadline_at) continue;
      items.push({
        id: row.id,
        kind: "school_review",
        title: row.title,
        subtitle: "School verification deadline",
        due_at: tracking.deadline_at,
        days_remaining: daysUntilDeadline(tracking.deadline_at, nowIso),
        entity_type: "research_submission",
        entity_id: row.id,
      });
    }
  }

  return items
    .sort((a, b) => String(a.due_at).localeCompare(String(b.due_at)))
    .slice(0, 15);
}

/**
 * @param {string} portal
 * @param {string} query
 * @param {string} role
 * @returns {Promise<Object[]>}
 */
export async function globalSearch(portal, query, role) {
  const q = normalizeSearchQuery(query);
  if (!isSearchableQuery(q) || !(await canUseLiveOperations(portal))) return [];

  const client = await portalClient(portal);
  const safe = q.replace(/[%_,.()]/g, " ").trim();
  const pattern = `%${safe}%`;
  const results = [];

  const searchSubmissions = [
    Role.ADVISER,
    Role.RESEARCH_OFFICE,
    Role.DOST_EVALUATOR,
    Role.DOST_ADMIN,
    Role.GOVERNMENT,
    Role.PRIVATE_COMPANY,
  ].includes(role);

  if (searchSubmissions) {
    const { data } = await client
      .from("research_submissions")
      .select("id, title, status, field_of_study")
      .ilike("title", pattern)
      .order("updated_at", { ascending: false })
      .limit(8);

    for (const row of data ?? []) {
      results.push({
        entity_type: "research_submission",
        entity_id: row.id,
        title: row.title,
        subtitle: `${row.status.replace(/_/g, " ")}${row.field_of_study ? ` · ${row.field_of_study}` : ""}`,
      });
    }
  }

  if (role === Role.GOVERNMENT) {
    const [{ data: needs }, { data: reports }] = await Promise.all([
      client
        .from("government_needs")
        .select("id, title, status, location")
        .ilike("title", pattern)
        .limit(5),
      client
        .from("citizen_reports")
        .select("id, title, status, location")
        .ilike("title", pattern)
        .limit(5),
    ]);

    for (const row of needs ?? []) {
      results.push({
        entity_type: "government_need",
        entity_id: row.id,
        title: row.title,
        subtitle: `${row.status} · ${row.location ?? "No location"}`,
      });
    }
    for (const row of reports ?? []) {
      results.push({
        entity_type: "citizen_report",
        entity_id: row.id,
        title: row.title,
        subtitle: row.status,
      });
    }
  }

  if (role === Role.PRIVATE_COMPANY) {
    const { data: cases } = await client
      .from("commercialization_cases")
      .select("id, status, submission:research_submissions(title)")
      .limit(10);

    for (const row of cases ?? []) {
      const submission = Array.isArray(row.submission) ? row.submission[0] : row.submission;
      const title = submission?.title ?? "Commercialization case";
      if (!title.toLowerCase().includes(q.toLowerCase()) && !row.status.includes(q.toLowerCase())) {
        continue;
      }
      results.push({
        entity_type: "commercialization_case",
        entity_id: row.id,
        title,
        subtitle: row.status.replace(/_/g, " "),
      });
    }
  }

  return results.slice(0, 15);
}

/**
 * @param {string} portal
 * @param {string} role
 * @returns {Promise<{ unread: number, deadlines: number, activity: number }>}
 */
export async function getOperationsDashboardStats(portal, role) {
  const [unread, deadlines, activity] = await Promise.all([
    countUnreadNotifications(portal),
    listUpcomingDeadlines(portal, role),
    listRecentActivity(portal, { limit: 10 }),
  ]);
  return {
    unread,
    deadlines: deadlines.length,
    activity: activity.length,
  };
}
