/**
 * Commercialization workflow helpers — Phase 10.
 */

/** @type {Record<string, string>} */
export const COMMERCIALIZATION_STATUS_LABELS = {
  nda_pending: "NDA pending review",
  nda_approved: "Protected access approved",
  eoi_submitted: "Expression of interest submitted",
  rights_verification: "Rights-holder verification",
  negotiation: "Facilitated negotiation",
  agreement_signed: "Agreement recorded",
  closed: "Closed",
  rejected: "Rejected",
};

/** @type {Record<string, string>} */
export const INTEREST_TYPE_LABELS = {
  licensing: "Licensing",
  sponsorship: "Sponsorship / pilot support",
  investment: "Investment (no ownership transfer)",
  acquisition: "Acquisition discussion (facilitated)",
};

/**
 * @param {string} status
 * @returns {string}
 */
export function commercializationStatusLabel(status) {
  return COMMERCIALIZATION_STATUS_LABELS[status] ?? status;
}

/**
 * @param {string} type
 * @returns {string}
 */
export function interestTypeLabel(type) {
  return INTEREST_TYPE_LABELS[type] ?? type;
}

/**
 * @param {string} status
 * @returns {string}
 */
export function commercializationBadgeClass(status) {
  if (status === "agreement_signed") return "status-badge--success";
  if (status === "rejected" || status === "closed") return "status-badge--danger";
  if (status === "nda_pending" || status === "rights_verification") return "status-badge--pending";
  if (status === "negotiation") return "status-badge--review";
  return "status-badge--info";
}

/**
 * @param {string} purpose
 * @returns {string | null}
 */
export function validateNdaPurpose(purpose) {
  const trimmed = purpose?.trim() ?? "";
  if (trimmed.length < 20) return "Describe your commercial evaluation purpose (at least 20 characters).";
  return null;
}

/**
 * @param {string} interestType
 * @returns {string | null}
 */
export function validateInterestType(interestType) {
  if (!INTEREST_TYPE_LABELS[interestType]) return "Select a valid interest type.";
  return null;
}

/**
 * @param {string} body
 * @returns {string | null}
 */
export function validateNegotiationMessage(body) {
  const trimmed = body?.trim() ?? "";
  if (trimmed.length < 10) return "Message must be at least 10 characters.";
  return null;
}

/**
 * @param {string} summary
 * @returns {string | null}
 */
export function validateAgreementSummary(summary) {
  const trimmed = summary?.trim() ?? "";
  if (trimmed.length < 20) return "Agreement summary must be at least 20 characters.";
  return null;
}

/**
 * @param {Object} rights
 * @returns {boolean}
 */
export function rightsVerificationComplete(rights) {
  return Boolean(rights?.student && rights?.dost);
}

/**
 * Protected-access research requires NDA approval before EOI.
 * @param {string} visibility
 * @returns {boolean}
 */
export function requiresNda(visibility) {
  return visibility === "protected_access";
}

/**
 * @param {string} status
 * @returns {boolean}
 */
export function canSubmitEoi(status) {
  return status === "nda_approved";
}

/**
 * @param {string} status
 * @returns {boolean}
 */
export function canApproveNda(status) {
  return status === "nda_pending";
}

/**
 * @param {string} status
 * @param {Object} rights
 * @returns {boolean}
 */
export function canAdvanceToNegotiation(status, rights) {
  return status === "rights_verification" && rightsVerificationComplete(rights);
}

/**
 * @param {string} status
 * @returns {boolean}
 */
export function canRecordAgreement(status) {
  return status === "negotiation";
}

/**
 * @param {string} visibility
 * @param {string | null | undefined} existingStatus
 * @returns {string}
 */
export function initialCaseStatus(visibility, existingStatus) {
  if (existingStatus) return existingStatus;
  return requiresNda(visibility) ? "nda_pending" : "rights_verification";
}
