import { spawnSync } from "node:child_process";

const env = {
  ...process.env,
  DATABASE_URL:
    process.env.DATABASE_URL ??
    "postgresql://devdoctor:devdoctor@localhost:55432/devdoctor",
};

const result = spawnSync(
  "pnpm",
  ["exec", "prisma", "validate", "--schema", "prisma/schema.prisma"],
  {
    env,
    shell: process.platform === "win32",
    stdio: "inherit",
  },
);

process.exit(result.status ?? 1);
