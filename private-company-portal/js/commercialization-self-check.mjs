/**
 * ponytail: assert-based self-check for Phase 10 commercialization helpers (no DB).
 * Run: node private-company-portal/js/commercialization-self-check.mjs
 */
import {
  canAdvanceToNegotiation,
  canApproveNda,
  canRecordAgreement,
  canSubmitEoi,
  commercializationStatusLabel,
  initialCaseStatus,
  requiresNda,
  rightsVerificationComplete,
  validateAgreementSummary,
  validateNdaPurpose,
  validateNegotiationMessage,
} from "../../shared/js/commercialization-logic.js";

let failed = 0;

function assert(condition, message) {
  if (!condition) {
    console.error("FAIL:", message);
    failed += 1;
  }
}

assert(requiresNda("protected_access"), "protected access requires NDA");
assert(!requiresNda("public_summary"), "public summary skips NDA");
assert(initialCaseStatus("protected_access") === "nda_pending", "protected starts nda_pending");
assert(initialCaseStatus("public_summary") === "rights_verification", "public starts rights_verification");
assert(validateNdaPurpose("short") !== null, "short NDA purpose rejected");
assert(validateNdaPurpose("Commercial evaluation of irrigation sensor deployment.") === null, "valid NDA purpose");
assert(canApproveNda("nda_pending"), "nda_pending approvable");
assert(!canApproveNda("nda_approved"), "nda_approved not re-approvable");
assert(canSubmitEoi("nda_approved"), "EOI after NDA");
assert(!canSubmitEoi("nda_pending"), "no EOI before NDA");
assert(rightsVerificationComplete({ student: true, dost: true }), "rights complete");
assert(!rightsVerificationComplete({ student: true, dost: false }), "rights incomplete");
assert(
  canAdvanceToNegotiation("rights_verification", { student: true, dost: true }),
  "advance to negotiation"
);
assert(canRecordAgreement("negotiation"), "record agreement in negotiation");
assert(validateNegotiationMessage("hi") !== null, "short message rejected");
assert(validateAgreementSummary("x".repeat(25)) === null, "valid agreement summary");
assert(commercializationStatusLabel("negotiation") === "Facilitated negotiation", "status label");

if (failed) {
  console.error(`\n${failed} check(s) failed`);
  process.exit(1);
}

console.log("commercialization self-check: OK");
