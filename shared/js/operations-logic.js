/** Pure cross-portal operations helpers (no Supabase / browser deps). */

/** @typedef {"all" | "submission" | "pilot" | "commercialization" | "government"} ActivityFilter */

/**
 * @param {string} raw
 * @returns {string}
 */
export function normalizeSearchQuery(raw) {
  return String(raw ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 100);
}

/**
 * @param {string} query
 * @returns {boolean}
 */
export function isSearchableQuery(query) {
  return normalizeSearchQuery(query).length >= 2;
}

/**
 * @param {number | null} daysRemaining
 * @returns {"ok" | "warn" | "urgent" | "overdue" | "neutral"}
 */
export function deadlineTone(daysRemaining) {
  if (daysRemaining === null || daysRemaining === undefined) return "neutral";
  if (daysRemaining < 0) return "overdue";
  if (daysRemaining <= 1) return "urgent";
  if (daysRemaining <= 5) return "warn";
  return "ok";
}

/**
 * @param {number | null} daysRemaining
 * @param {string} [dateIso]
 * @returns {string}
 */
export function formatDeadlineLabel(daysRemaining, dateIso) {
  if (daysRemaining === null || daysRemaining === undefined) {
    return dateIso ? `Due ${dateIso.slice(0, 10)}` : "No deadline";
  }
  if (daysRemaining < 0) return `${Math.abs(daysRemaining)} day(s) overdue`;
  if (daysRemaining === 0) return "Due today";
  if (daysRemaining === 1) return "1 day left";
  return `${daysRemaining} days left`;
}

/** @type {Record<string, string>} */
const ACTION_LABELS = {
  submitted: "Submitted",
  status_changed: "Status changed",
  affirmed: "Affirmed",
  returned: "Returned for correction",
  escalated: "Escalated",
  endorsed: "Endorsed to DOST",
  screened: "Screened",
  evaluated: "Evaluated",
  marked_eligible: "Marked eligible",
  matched: "Matched",
  pilot_proposed: "Pilot proposed",
  pilot_approved: "Pilot approved",
  adopted: "Adopted",
  eoi_submitted: "Expression of interest",
  nda_approved: "NDA approved",
  rights_verified: "Rights verified",
  agreement_recorded: "Agreement recorded",
  citizen_report_validated: "Citizen report validated",
  need_posted: "Government need posted",
};

/**
 * @param {string} action
 * @param {Object} [details]
 * @returns {string}
 */
export function formatActivityAction(action, details = {}) {
  if (details.label) return String(details.label);
  if (ACTION_LABELS[action]) return ACTION_LABELS[action];
  return action.replace(/_/g, " ");
}

/**
 * @param {Object[]} rows
 * @param {ActivityFilter} filter
 * @returns {Object[]}
 */
export function filterActivityRows(rows, filter) {
  if (!filter || filter === "all") return rows;
  const map = {
    submission: new Set(["research_submission", "co_author"]),
    pilot: new Set(["pilot_project"]),
    commercialization: new Set(["commercialization_case"]),
    government: new Set(["government_need", "citizen_report"]),
  };
  const allowed = map[filter];
  if (!allowed) return rows;
  return rows.filter((row) => allowed.has(row.entity_type));
}

/**
 * @param {Array<{ label: string, value: (row: Object) => string }>} columns
 * @param {Object[]} rows
 * @returns {string}
 */
export function buildCsv(columns, rows) {
  const escape = (value) => {
    const s = String(value ?? "");
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const header = columns.map((c) => escape(c.label)).join(",");
  const body = rows.map((row) => columns.map((c) => escape(c.value(row))).join(",")).join("\n");
  return `${header}\n${body}`;
}

/**
 * @param {Object[]} groups
 * @returns {Object[]}
 */
export function mergeSearchResults(groups) {
  return groups
    .flat()
    .sort((a, b) => (a.title ?? "").localeCompare(b.title ?? ""))
    .slice(0, 15);
}

/**
 * @param {string} role
 * @param {string} entityType
 * @returns {string | null}
 */
export function searchResultModuleHint(role, entityType) {
  const hints = {
    research_submission: {
      adviser: "verification",
      research_office: "verification",
      dost_evaluator: "screening",
      dost_admin: "screening",
      government: "matches",
      private_company: "discovery",
    },
    government_need: { government: "needs" },
    citizen_report: { government: "citizen-reports" },
    pilot_project: { government: "pilots" },
    commercialization_case: { private_company: "agreements", dost_evaluator: "shortlist", dost_admin: "shortlist" },
  };
  return hints[entityType]?.[role] ?? null;
}

/**
 * @param {string} entityType
 * @returns {string}
 */
export function entityTypeLabel(entityType) {
  const labels = {
    research_submission: "Research",
    government_need: "Government need",
    citizen_report: "Citizen report",
    pilot_project: "Pilot",
    commercialization_case: "Commercialization",
    co_author: "Co-author",
  };
  return labels[entityType] ?? entityType;
}
