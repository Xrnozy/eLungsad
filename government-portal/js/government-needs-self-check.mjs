/**
 * ponytail: assert-based self-check for Phase 08 validation helpers (no DB).
 * Run: node government-portal/js/government-needs-self-check.mjs
 */
import {
  canConvertCitizenReport,
  canReviewCitizenReport,
  validateCitizenReportInput,
  validateGovernmentNeedInput,
  validateRejectionNote,
} from "../../shared/js/government-needs-logic.js";

let failed = 0;

function assert(condition, message) {
  if (!condition) {
    console.error("FAIL:", message);
    failed += 1;
  }
}

assert(validateCitizenReportInput({ title: "Hi", description: "x".repeat(20) }) !== null, "short title rejected");
assert(validateCitizenReportInput({ title: "Valid title", description: "short" }) !== null, "short description rejected");
assert(validateCitizenReportInput({ title: "Valid title", description: "x".repeat(20) }) === null, "valid report accepted");
assert(validateGovernmentNeedInput({ title: "Need" }) !== null, "short need title rejected");
assert(validateGovernmentNeedInput({ title: "Valid need title" }) === null, "valid need accepted");
assert(validateRejectionNote("short") !== null, "short rejection note rejected");
assert(validateRejectionNote("This is a valid rejection note.") === null, "valid rejection note accepted");
assert(canReviewCitizenReport("submitted"), "submitted can be reviewed");
assert(canConvertCitizenReport("validated"), "validated can convert");
assert(!canConvertCitizenReport("rejected"), "rejected cannot convert");

if (failed) {
  console.error(`\n${failed} check(s) failed`);
  process.exit(1);
}

console.log("government needs self-check: OK");
