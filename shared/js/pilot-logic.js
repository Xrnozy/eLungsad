/**
 * Pure helpers for pilot proposals, milestones, and adoption — Phase 09.
 */

/** @returns {{ id: string, title: string, done: boolean }[]} */
export function defaultPilotMilestones() {
  return [
    { id: "site_setup", title: "Site selection and orientation", done: false },
    { id: "field_test", title: "Field calibration and baseline readings", done: false },
    { id: "feedback", title: "User feedback and performance report", done: false },
  ];
}

/** @param {{ pilotLocation?: string, durationWeeks?: number | string, successCriteria?: string }} fields */
export function validatePilotProposal(fields) {
  const location = fields.pilotLocation?.trim() ?? "";
  const weeks = Number(fields.durationWeeks);
  const criteria = fields.successCriteria?.trim() ?? "";
  if (location.length < 3) return "Pilot location must be at least 3 characters.";
  if (!Number.isFinite(weeks) || weeks < 1 || weeks > 104) return "Duration must be 1–104 weeks.";
  if (criteria.length < 10) return "Success criteria must be at least 10 characters.";
  return null;
}

/** @param {Record<string, boolean>} clearances */
export function clearancesComplete(clearances) {
  const keys = ["legal", "privacy", "cybersecurity", "procurement"];
  return keys.every((k) => clearances?.[k] === true);
}

/** @param {string} [feedback] */
export function validatePilotFeedback(feedback) {
  const trimmed = feedback?.trim() ?? "";
  if (trimmed.length < 20) return "Pilot feedback must be at least 20 characters.";
  return null;
}

/** @param {string} status */
export function pilotStatusLabel(status) {
  const map = {
    proposed: "Proposed",
    approved: "Approved",
    active: "Active",
    feedback_submitted: "Feedback submitted",
    improvement_requested: "Improvement requested",
    ready_for_adoption: "Ready for adoption",
    adopted: "Adopted",
    cancelled: "Cancelled",
  };
  return map[status] ?? status;
}

/** @param {string} status */
export function canApprovePilot(status) {
  return status === "proposed";
}

/** @param {string} status */
export function canSubmitFeedback(status) {
  return ["active", "approved", "improvement_requested"].includes(status);
}

/** @param {string} status */
export function canRecommendAdoption(status) {
  return ["feedback_submitted", "ready_for_adoption"].includes(status);
}

/** @param {string} status */
export function canFinalizeAdoption(status) {
  return status === "ready_for_adoption";
}

/** @param {{ id: string, done: boolean }[]} milestones */
export function allMilestonesDone(milestones) {
  return milestones.length > 0 && milestones.every((m) => m.done);
}

/** @param {string} status @param {{ id: string, done: boolean }[]} milestones */
export function canMarkActive(status, milestones) {
  return status === "approved" || (status === "improvement_requested" && milestones.some((m) => !m.done));
}
