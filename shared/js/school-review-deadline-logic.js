/** Pure school review deadline / escalation helpers (no Supabase / browser deps). */

export const REVIEW_PERIOD_DAYS = 10;
export const REMINDER_DAYS = [5, 8, 10];
export const ESCALATION_PERIOD_DAYS = 7;

/** @typedef {"teacher" | "coordinator" | "school_head" | "independent_eligible"} EscalationLevel */

/**
 * @param {string} isoDate YYYY-MM-DD or ISO timestamp
 * @param {number} days
 * @returns {string} YYYY-MM-DD
 */
export function addCalendarDays(isoDate, days) {
  const base = new Date(`${String(isoDate).slice(0, 10)}T12:00:00Z`);
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

/**
 * Calendar days from start (inclusive of start day as day 0).
 * @param {string} startIso
 * @param {string} endIso
 * @returns {number}
 */
export function calendarDaysBetween(startIso, endIso) {
  const start = new Date(`${String(startIso).slice(0, 10)}T12:00:00Z`);
  const end = new Date(`${String(endIso).slice(0, 10)}T12:00:00Z`);
  const ms = end.getTime() - start.getTime();
  return Math.floor(ms / 86400000);
}

/**
 * @param {string} startIso
 * @param {number} [periodDays]
 * @returns {string}
 */
export function computeReviewDeadline(startIso, periodDays = REVIEW_PERIOD_DAYS) {
  return addCalendarDays(startIso, periodDays);
}

/**
 * @param {number[]} remindersSent
 * @param {number} daysElapsed
 * @param {number[]} [reminderDays]
 * @returns {number[]}
 */
export function getRemindersDue(remindersSent, daysElapsed, reminderDays = REMINDER_DAYS) {
  const sent = new Set(remindersSent ?? []);
  return reminderDays.filter((day) => daysElapsed >= day && !sent.has(day));
}

/**
 * @param {number} daysElapsed
 * @param {EscalationLevel | string | undefined} escalationLevel
 * @param {number} [periodDays]
 * @returns {boolean}
 */
export function shouldEscalate(daysElapsed, escalationLevel, periodDays = REVIEW_PERIOD_DAYS) {
  if (escalationLevel && escalationLevel !== "teacher") return false;
  return daysElapsed > periodDays;
}

/**
 * @param {string | null | undefined} escalatedAt
 * @param {string} simDateIso
 * @param {number} [periodDays]
 * @returns {boolean}
 */
export function shouldAllowIndependent(escalatedAt, simDateIso, periodDays = ESCALATION_PERIOD_DAYS) {
  if (!escalatedAt) return false;
  const daysSince = calendarDaysBetween(escalatedAt, simDateIso);
  return daysSince >= periodDays;
}

/**
 * @param {string | null | undefined} deadlineIso
 * @param {string} nowIso
 * @returns {number | null} days remaining (0 on deadline day, negative if overdue)
 */
export function daysUntilDeadline(deadlineIso, nowIso) {
  if (!deadlineIso) return null;
  return calendarDaysBetween(nowIso, deadlineIso);
}

/**
 * @param {Object} [params]
 * @param {string} [params.startDate] YYYY-MM-DD
 * @param {string | null} [params.adviserId]
 * @param {string} [params.adviserRole]
 * @returns {Object}
 */
export function buildSchoolReviewTracking({
  startDate,
  adviserId = null,
  adviserRole = "adviser",
} = {}) {
  const startedAt = startDate ?? new Date().toISOString().slice(0, 10);
  return {
    started_at: startedAt,
    deadline_at: computeReviewDeadline(startedAt),
    assigned_reviewer_id: adviserId,
    assigned_reviewer_role: adviserRole,
    escalation_level: "teacher",
    escalated_at: null,
    escalation_deadline_at: null,
    reminders_sent: [],
    independent_eligible_at: null,
  };
}

/**
 * @param {Object | null | undefined} metadata
 * @returns {Object | null}
 */
export function getSchoolReviewTracking(metadata) {
  return metadata?.school_review ?? null;
}

/**
 * @param {Object | null | undefined} tracking
 * @param {string} simDateIso
 * @returns {{ daysElapsed: number, daysRemaining: number | null, isOverdue: boolean }}
 */
export function reviewDeadlineSummary(tracking, simDateIso) {
  if (!tracking?.started_at) {
    return { daysElapsed: 0, daysRemaining: null, isOverdue: false };
  }
  const daysElapsed = calendarDaysBetween(tracking.started_at, simDateIso);
  const daysRemaining = tracking.deadline_at
    ? daysUntilDeadline(tracking.deadline_at, simDateIso)
    : null;
  return {
    daysElapsed,
    daysRemaining,
    isOverdue: daysRemaining !== null && daysRemaining < 0,
  };
}
