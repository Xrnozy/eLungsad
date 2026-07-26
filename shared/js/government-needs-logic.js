/**
 * Pure helpers for citizen reports and government needs — Phase 08.
 */

/** @param {{ title?: string, description?: string }} fields */
export function validateCitizenReportInput(fields) {
  const title = fields.title?.trim() ?? "";
  const description = fields.description?.trim() ?? "";
  if (title.length < 5) return "Problem title must be at least 5 characters.";
  if (description.length < 20) return "Description must be at least 20 characters.";
  return null;
}

/** @param {{ title?: string }} fields */
export function validateGovernmentNeedInput(fields) {
  const title = fields.title?.trim() ?? "";
  if (title.length < 5) return "Need title must be at least 5 characters.";
  return null;
}

/** @param {string} [note] */
export function validateRejectionNote(note) {
  const trimmed = note?.trim() ?? "";
  if (trimmed.length < 10) return "Rejection note must be at least 10 characters.";
  return null;
}

/** @param {string} status */
export function citizenReportStatusLabel(status) {
  const map = {
    submitted: "Submitted",
    under_review: "Under review",
    validated: "Validated",
    converted_to_need: "Converted to need",
    rejected: "Rejected",
    closed: "Closed",
  };
  return map[status] ?? status;
}

/** @param {string} status */
export function governmentNeedStatusLabel(status) {
  const map = {
    draft: "Draft",
    open: "Open",
    matched: "Matched",
    in_pilot: "In pilot",
    fulfilled: "Fulfilled",
    closed: "Closed",
  };
  return map[status] ?? status;
}

/** @param {string} status */
export function canReviewCitizenReport(status) {
  return ["submitted", "under_review", "validated"].includes(status);
}

/** @param {string} status */
export function canConvertCitizenReport(status) {
  return ["submitted", "under_review", "validated"].includes(status);
}
