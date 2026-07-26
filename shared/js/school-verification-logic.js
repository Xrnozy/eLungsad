/** Pure helpers for school verification (no Supabase / browser deps). */

/** @typedef {"affirm" | "return"} VerificationAction */

/**
 * @param {VerificationAction} action
 * @param {string} [currentStatus]
 * @returns {string}
 */
export function nextSubmissionStatus(action, currentStatus = "school_review") {
  if (action === "affirm") return "compliance_review";
  if (action === "return") return "returned_for_correction";
  return currentStatus;
}

/**
 * @param {string} comment
 * @returns {string | null}
 */
export function validateCorrectionComment(comment) {
  const trimmed = comment?.trim() ?? "";
  if (!trimmed) return "Describe what the student must correct.";
  if (trimmed.length < 10) return "Add at least 10 characters so the student knows what to fix.";
  return null;
}
