import { writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { runHarness } from "./run.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const resultsDir = join(__dirname, "../../harness/results");

async function main() {
  const report = await runHarness();
  await mkdir(resultsDir, { recursive: true });
  const outputPath = join(resultsDir, "latest.json");
  await writeFile(outputPath, JSON.stringify(report, null, 2), "utf8");

  console.log(`Harness report written to ${outputPath}`);
  console.log(JSON.stringify(report.summary, null, 2));
  for (const proof of report.proofs) {
    console.log(`${proof.id} [${proof.status}] ${proof.name}`);
    if (proof.error) console.log(`  error: ${proof.error}`);
  }

  if (report.summary.fail > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
