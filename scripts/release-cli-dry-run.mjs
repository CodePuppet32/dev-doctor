import { spawnSync } from "node:child_process";

const env = {
  ...process.env,
  DEVDOCTOR_RELEASE_CHANNEL: process.env.DEVDOCTOR_RELEASE_CHANNEL ?? "beta",
};

const result = spawnSync(
  "go",
  [
    "run",
    "github.com/goreleaser/goreleaser/v2@v2.5.0",
    "release",
    "--snapshot",
    "--clean",
    "--skip=publish",
  ],
  {
    env,
    shell: process.platform === "win32",
    stdio: "inherit",
  },
);

process.exit(result.status ?? 1);
