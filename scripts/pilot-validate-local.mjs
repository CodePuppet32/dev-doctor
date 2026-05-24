#!/usr/bin/env node

import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const root = process.cwd();
const cli =
  process.env.DEVDOCTOR_CLI ??
  (process.platform === "win32"
    ? join(root, "dist", "devdoctor.exe")
    : join(root, "dist", "devdoctor"));
const upload = process.argv.includes("--upload");

console.log("DevDoctor real-repo validation");
console.log(`- repo: ${root}`);
console.log(`- cli: ${cli}`);
console.log("- privacy: running local checks with --no-upload first");

if (!existsSync(cli)) {
  console.error(
    "CLI binary not found. Build it first with pnpm cli:build or set DEVDOCTOR_CLI.",
  );
  process.exit(2);
}

if (!existsSync(join(root, ".devdoctor.yml"))) {
  console.warn(
    ".devdoctor.yml is missing. Review the repo, then run devdoctor init explicitly if mutation is acceptable.",
  );
} else {
  run([cli, "ci", "validate", "--json"]);
}

run([cli, "check", "--json", "--no-upload"], { allowExitOne: true });

if (upload) {
  const required = [
    "DEVDOCTOR_API_URL",
    "DEVDOCTOR_ORG_ID",
    "DEVDOCTOR_PROJECT_ID",
    "DEVDOCTOR_PROJECT_TOKEN",
  ];
  const missing = required.filter((name) => !process.env[name]);
  if (missing.length > 0) {
    console.error(`Upload requested but missing env: ${missing.join(", ")}`);
    process.exit(2);
  }
  console.log("- upload: explicit --upload requested after local-only check");
  run([cli, "check", "--json", "--upload"], { allowExitOne: true });
}

function run(command, options = {}) {
  console.log(`> ${command.map(shellDisplay).join(" ")}`);
  const result = spawnSync(command[0], command.slice(1), {
    cwd: root,
    env: process.env,
    shell: process.platform === "win32",
    stdio: "inherit",
  });
  const status = result.status ?? 1;
  if (status === 0 || (options.allowExitOne && status === 1)) {
    return;
  }
  process.exit(status);
}

function shellDisplay(value) {
  return /\s/.test(value) ? JSON.stringify(value) : value;
}
