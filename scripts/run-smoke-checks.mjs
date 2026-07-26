#!/usr/bin/env node
/**
 * ponytail: aggregate all assert-based self-checks (no DB, no browser).
 * Run: npm run smoke  |  npm run test
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const SELF_CHECKS = [
  "shared/js/operations-self-check.mjs",
  "school-portal/js/verification-self-check.mjs",
  "school-portal/js/deadline-self-check.mjs",
  "dost-portal/js/dost-evaluation-self-check.mjs",
  "government-portal/js/government-needs-self-check.mjs",
  "government-portal/js/pilot-adoption-self-check.mjs",
  "private-company-portal/js/commercialization-self-check.mjs",
];

const ENTRY_POINTS = [
  "index.html",
  "login.html",
  "showcase.html",
  "mobile/index.html",
  "school-portal/index.html",
  "dost-portal/index.html",
  "government-portal/index.html",
  "private-company-portal/index.html",
  "citizen-report-portal/index.html",
];

let failed = 0;

function run(label, fn) {
  process.stdout.write(`${label}… `);
  const ok = fn();
  console.log(ok ? "OK" : "FAIL");
  if (!ok) failed += 1;
}

console.log("eLunsad smoke checks\n");

for (const rel of SELF_CHECKS) {
  const abs = join(root, rel);
  run(rel, () => {
    if (!existsSync(abs)) {
      console.error(`  missing: ${rel}`);
      return false;
    }
    const r = spawnSync(process.execPath, [abs], { cwd: root, encoding: "utf8" });
    if (r.status !== 0) {
      if (r.stderr) process.stderr.write(r.stderr);
      if (r.stdout) process.stdout.write(r.stdout);
      return false;
    }
    return true;
  });
}

for (const rel of ENTRY_POINTS) {
  run(`entry ${rel}`, () => existsSync(join(root, rel)));
}

run("migrations 001-023", () => {
  const migrationsDir = join(root, "supabase/migrations");
  if (!existsSync(migrationsDir)) {
    console.error("  missing supabase/migrations");
    return false;
  }
  const files = readdirSync(migrationsDir);
  for (let i = 1; i <= 23; i += 1) {
    const prefix = `${String(i).padStart(3, "0")}_`;
    if (!files.some((f) => f.startsWith(prefix))) {
      console.error(`  missing migration prefix ${prefix}`);
      return false;
    }
  }
  return true;
});

console.log("");
if (failed) {
  console.error(`${failed} check group(s) failed`);
  process.exit(1);
}
console.log("smoke: all checks passed");
