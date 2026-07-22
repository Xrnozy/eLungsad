import { spawn } from "node:child_process";

const shared = { ...process.env };
const apiEnv = { ...shared, DEMO_MODE: "true" };
const webEnv = { ...shared, VITE_DEMO_MODE: "true" };

function run(label, args, env) {
  const child = spawn("npm", args, {
    env,
    stdio: "inherit",
    shell: true,
  });
  child.on("exit", (code) => {
    if (code && code !== 0) {
      console.error(`[demo] ${label} exited with code ${code}`);
      process.exit(code);
    }
  });
  return child;
}

console.log("Starting e-Innovation DEMO_MODE (api + web)…");
console.log("Open http://localhost:5173/demo/walkthrough when ready.\n");

run("api", ["run", "dev", "-w", "@e-innovation/api"], apiEnv);
run("web", ["run", "dev", "-w", "@e-innovation/web"], webEnv);
