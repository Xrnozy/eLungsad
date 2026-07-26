/** Pure helpers for DOST evaluation (no Supabase / browser deps). */

/** @typedef {"pass" | "return"} ScreeningAction */
/** @typedef {"eligible" | "revision"} EvaluationAction */

export const SCORECARD_CRITERIA = [
  "feasibility",
  "originality",
  "usefulness",
  "readiness",
  "scalability",
];

/**
 * @param {ScreeningAction} action
 * @param {string} [currentStatus]
 * @returns {string}
 */
export function nextStatusAfterScreening(action, currentStatus = "dost_screening") {
  if (action === "pass") return "dost_review";
  if (action === "return") return "revision_requested";
  return currentStatus;
}

/**
 * @param {EvaluationAction} action
 * @param {string} [currentStatus]
 * @returns {string}
 */
export function nextStatusAfterEvaluation(action, currentStatus = "dost_review") {
  if (action === "eligible") return "eligible";
  if (action === "revision") return "revision_requested";
  return currentStatus;
}

/**
 * @param {string} [currentStatus]
 * @returns {string}
 */
export function nextStatusAfterShortlist(currentStatus = "eligible") {
  if (currentStatus === "eligible") return "shortlisted";
  return currentStatus;
}

/**
 * @param {string} [currentStatus]
 * @returns {string}
 */
export function nextStatusAfterMatch(currentStatus) {
  if (["eligible", "shortlisted"].includes(currentStatus)) return "matched";
  return currentStatus;
}

/**
 * @param {string} comment
 * @returns {string | null}
 */
export function validateRevisionComment(comment) {
  const trimmed = comment?.trim() ?? "";
  if (!trimmed) return "Describe what the student must revise.";
  if (trimmed.length < 10) return "Add at least 10 characters so the student knows what to fix.";
  return null;
}

/**
 * @param {Record<string, number>} scores
 * @returns {string | null}
 */
export function validateScorecard(scores) {
  for (const key of SCORECARD_CRITERIA) {
    const value = scores[key];
    if (value == null || Number.isNaN(Number(value))) {
      return `Score required for ${key}.`;
    }
    const n = Number(value);
    if (n < 1 || n > 5) return `${key} must be between 1 and 5.`;
  }
  return null;
}

/**
 * @param {Record<string, number>} scores
 * @returns {number}
 */
export function averageScore(scores) {
  const values = SCORECARD_CRITERIA.map((k) => Number(scores[k])).filter((n) => !Number.isNaN(n));
  if (!values.length) return 0;
  const sum = values.reduce((a, b) => a + b, 0);
  return Math.round((sum / values.length) * 10) / 10;
}
