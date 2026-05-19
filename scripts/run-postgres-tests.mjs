import { spawnSync } from "node:child_process";

const env = {
  ...process.env,
  RUN_POSTGRES_TESTS: process.env.RUN_POSTGRES_TESTS ?? "1",
  DATABASE_URL:
    process.env.DATABASE_URL ??
    "postgresql://devdoctor:devdoctor@localhost:55432/devdoctor",
};

const pnpmEntrypoint = process.env.npm_execpath;
const result = pnpmEntrypoint
  ? spawnSync(
      process.execPath,
      [pnpmEntrypoint, "--filter", "@devdoctor/api", "test:integration"],
      {
        env,
        stdio: "inherit",
      },
    )
  : spawnSync("pnpm", ["--filter", "@devdoctor/api", "test:integration"], {
      env,
      shell: process.platform === "win32",
      stdio: "inherit",
    });

process.exit(result.status ?? 1);
