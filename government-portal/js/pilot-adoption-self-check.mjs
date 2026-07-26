/**
 * ponytail: assert-based self-check for Phase 09 pilot helpers (no DB).
 * Run: node government-portal/js/pilot-adoption-self-check.mjs
 */
import {
  allMilestonesDone,
  canApprovePilot,
  canFinalizeAdoption,
  canRecommendAdoption,
  canSubmitFeedback,
  clearancesComplete,
  defaultPilotMilestones,
  validatePilotFeedback,
  validatePilotProposal,
} from "../../shared/js/pilot-logic.js";

let failed = 0;

function assert(condition, message) {
  if (!condition) {
    console.error("FAIL:", message);
    failed += 1;
  }
}

assert(defaultPilotMilestones().length === 3, "default milestones count");
assert(validatePilotProposal({ pilotLocation: "AB", durationWeeks: 12, successCriteria: "x".repeat(10) }) !== null, "short location rejected");
assert(validatePilotProposal({ pilotLocation: "Quezon pilot site", durationWeeks: 0, successCriteria: "x".repeat(10) }) !== null, "invalid weeks rejected");
assert(
  validatePilotProposal({ pilotLocation: "Quezon pilot site", durationWeeks: 12, successCriteria: "Measurable yield improvement." }) === null,
  "valid proposal accepted"
);
assert(clearancesComplete({ legal: true, privacy: true, cybersecurity: true, procurement: true }), "all clearances complete");
assert(!clearancesComplete({ legal: true, privacy: false, cybersecurity: true, procurement: true }), "incomplete clearances");
assert(validatePilotFeedback("short") !== null, "short feedback rejected");
assert(validatePilotFeedback("Field users reported improved response times.") === null, "valid feedback");
assert(canApprovePilot("proposed"), "proposed can approve");
assert(!canApprovePilot("active"), "active cannot approve");
assert(canSubmitFeedback("active"), "active can submit feedback");
assert(canRecommendAdoption("feedback_submitted"), "feedback can recommend adoption");
assert(canFinalizeAdoption("ready_for_adoption"), "ready can finalize");
assert(allMilestonesDone(defaultPilotMilestones().map((m) => ({ ...m, done: true }))), "all milestones done");

if (failed) {
  console.error(`\n${failed} check(s) failed`);
  process.exit(1);
}

console.log("pilot adoption self-check: OK");
