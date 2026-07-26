/**
 * ponytail: assert-based self-check for school verification transitions (no DB).
 * Run: node school-portal/js/verification-self-check.mjs
 */
import {
  nextSubmissionStatus,
  validateCorrectionComment,
} from "../../shared/js/school-verification-logic.js";

let failed = 0;

function assert(condition, message) {
  if (!condition) {
    console.error("FAIL:", message);
    failed += 1;
  }
}

assert(nextSubmissionStatus("affirm") === "compliance_review", "affirm → compliance_review");
assert(nextSubmissionStatus("return") === "returned_for_correction", "return → returned_for_correction");
assert(validateCorrectionComment("") !== null, "empty comment rejected");
assert(validateCorrectionComment("too short") !== null, "short comment rejected");
assert(validateCorrectionComment("Please update the IP declaration with co-inventor names.") === null, "valid comment accepted");

if (failed) {
  console.error(`\n${failed} check(s) failed`);
  process.exit(1);
}

console.log("school verification self-check: OK");
