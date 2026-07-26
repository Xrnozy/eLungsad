/**
 * ponytail: assert-based self-check for school review deadline math (no DB).
 * Run: node school-portal/js/deadline-self-check.mjs
 */
import {
  REMINDER_DAYS,
  REVIEW_PERIOD_DAYS,
  addCalendarDays,
  buildSchoolReviewTracking,
  calendarDaysBetween,
  computeReviewDeadline,
  getRemindersDue,
  shouldAllowIndependent,
  shouldEscalate,
} from "../../shared/js/school-review-deadline-logic.js";

let failed = 0;

function assert(condition, message) {
  if (!condition) {
    console.error("FAIL:", message);
    failed += 1;
  }
}

const start = "2026-07-18";
assert(computeReviewDeadline(start) === "2026-07-28", "10-day deadline from Jul 18");
assert(calendarDaysBetween(start, "2026-07-23") === 5, "day 5 elapsed");
assert(calendarDaysBetween(start, "2026-07-28") === 10, "day 10 elapsed");

const tracking = buildSchoolReviewTracking({ startDate: start, adviserId: "test-adviser" });
assert(tracking.deadline_at === "2026-07-28", "tracking deadline");
assert(tracking.escalation_level === "teacher", "starts at teacher level");

assert(
  getRemindersDue([], 5).join(",") === "5",
  "day 5 reminder due"
);
assert(
  getRemindersDue([5], 8).join(",") === "8",
  "day 8 reminder after day 5 sent"
);
assert(
  getRemindersDue([5, 8], 10).join(",") === "10",
  "day 10 reminder"
);
assert(getRemindersDue(REMINDER_DAYS, 10).length === 0, "no duplicate reminders");

assert(!shouldEscalate(10, "teacher"), "no escalate on day 10");
assert(shouldEscalate(11, "teacher"), "escalate after day 10");
assert(!shouldEscalate(11, "school_head"), "no re-escalate at school_head");

assert(!shouldAllowIndependent("2026-07-29", "2026-08-04"), "independent not before 7 days");
assert(shouldAllowIndependent("2026-07-29", "2026-08-05"), "independent after 7 escalation days");
assert(addCalendarDays(start, REVIEW_PERIOD_DAYS) === computeReviewDeadline(start), "addCalendarDays matches");

if (failed) {
  console.error(`\n${failed} check(s) failed`);
  process.exit(1);
}

console.log("school review deadline self-check: OK");
