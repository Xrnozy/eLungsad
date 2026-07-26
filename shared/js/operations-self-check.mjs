/**
 * ponytail: assert-based self-check for Phase 11 operations helpers (no DB).
 * Run: node shared/js/operations-self-check.mjs
 */
import {
  buildCsv,
  deadlineTone,
  filterActivityRows,
  formatActivityAction,
  formatDeadlineLabel,
  isSearchableQuery,
  mergeSearchResults,
  normalizeSearchQuery,
  searchResultModuleHint,
} from "./operations-logic.js";

let failed = 0;

function assert(condition, message) {
  if (!condition) {
    console.error("FAIL:", message);
    failed += 1;
  }
}

assert(normalizeSearchQuery("  hello   world  ") === "hello world", "normalize search");
assert(!isSearchableQuery("a"), "short query rejected");
assert(isSearchableQuery("ab"), "min length query accepted");
assert(deadlineTone(-1) === "overdue", "overdue tone");
assert(deadlineTone(0) === "urgent", "due today urgent");
assert(deadlineTone(3) === "warn", "warn tone");
assert(formatDeadlineLabel(2) === "2 days left", "deadline label");
assert(formatActivityAction("endorsed") === "Endorsed to DOST", "action label");
assert(
  filterActivityRows(
    [{ entity_type: "research_submission" }, { entity_type: "pilot_project" }],
    "submission"
  ).length === 1,
  "activity filter submission"
);
assert(
  mergeSearchResults([[{ title: "B" }], [{ title: "A" }]])[0].title === "A",
  "merge search sort"
);
assert(searchResultModuleHint("dost_evaluator", "research_submission") === "screening", "module hint");
const csv = buildCsv(
  [
    { label: "Name", value: (r) => r.name },
    { label: "Note", value: (r) => r.note },
  ],
  [{ name: 'Test, "quote"', note: "ok" }]
);
assert(csv.includes('"Test, ""quote"""'), "csv escaping");

if (failed) {
  console.error(`\n${failed} check(s) failed`);
  process.exit(1);
}

console.log("operations self-check: OK");
