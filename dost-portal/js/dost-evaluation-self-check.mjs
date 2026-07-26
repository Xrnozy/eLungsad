/**
 * ponytail: assert-based self-check for DOST evaluation transitions (no DB).
 * Run: node dost-portal/js/dost-evaluation-self-check.mjs
 */
import {
  SCORECARD_CRITERIA,
  averageScore,
  nextStatusAfterEvaluation,
  nextStatusAfterMatch,
  nextStatusAfterScreening,
  nextStatusAfterShortlist,
  validateRevisionComment,
  validateScorecard,
} from "../../shared/js/dost-evaluation-logic.js";

let failed = 0;

function assert(condition, message) {
  if (!condition) {
    console.error("FAIL:", message);
    failed += 1;
  }
}

assert(nextStatusAfterScreening("pass") === "dost_review", "screening pass → dost_review");
assert(nextStatusAfterScreening("return") === "revision_requested", "screening return → revision_requested");
assert(nextStatusAfterEvaluation("eligible") === "eligible", "evaluation eligible → eligible");
assert(nextStatusAfterEvaluation("revision") === "revision_requested", "evaluation revision → revision_requested");
assert(nextStatusAfterShortlist("eligible") === "shortlisted", "shortlist → shortlisted");
assert(nextStatusAfterMatch("eligible") === "matched", "match from eligible → matched");
assert(validateRevisionComment("short") !== null, "short revision comment rejected");
assert(validateScorecard({}) !== null, "empty scorecard rejected");

const scores = Object.fromEntries(SCORECARD_CRITERIA.map((k, i) => [k, i + 1]));
assert(validateScorecard(scores) === null, "full scorecard accepted");
assert(averageScore(scores) === 3, "average score 3 for 1..5");

if (failed) {
  console.error(`\n${failed} check(s) failed`);
  process.exit(1);
}

console.log("dost evaluation self-check: OK");
