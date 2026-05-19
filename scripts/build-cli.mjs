import { mkdirSync } from "node:fs";
import { spawnSync } from "node:child_process";

mkdirSync("dist", { recursive: true });

const output =
  process.platform === "win32" ? "dist/devdoctor.exe" : "dist/devdoctor";
const result = spawnSync(
  "go",
  ["build", "-o", `../${output}`, "./cmd/devdoctor"],
  {
    cwd: "cli",
    shell: process.platform === "win32",
    stdio: "inherit",
  },
);

process.exit(result.status ?? 1);
