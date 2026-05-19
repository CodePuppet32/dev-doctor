import { spawnSync } from "node:child_process";

const command = process.argv[2];
const env = {
  ...process.env,
  DEVDOCTOR_POSTGRES_PORT: process.env.DEVDOCTOR_POSTGRES_PORT ?? "55432",
  DEVDOCTOR_REDIS_PORT: process.env.DEVDOCTOR_REDIS_PORT ?? "56379",
  DATABASE_URL:
    process.env.DATABASE_URL ??
    "postgresql://devdoctor:devdoctor@localhost:55432/devdoctor",
};

function run(cmd, args) {
  const result = spawnSync(cmd, args, {
    env,
    shell: process.platform === "win32",
    stdio: "inherit",
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

switch (command) {
  case "up":
    run("docker", [
      "compose",
      "-p",
      "devdoctor-test",
      "-f",
      "infra/docker-compose.yml",
      "up",
      "-d",
      "postgres",
      "redis",
    ]);
    break;
  case "migrate":
    run("pnpm", [
      "exec",
      "prisma",
      "migrate",
      "deploy",
      "--schema",
      "prisma/schema.prisma",
    ]);
    break;
  case "reset":
    run("docker", [
      "compose",
      "-p",
      "devdoctor-test",
      "-f",
      "infra/docker-compose.yml",
      "down",
      "-v",
    ]);
    break;
  default:
    console.error("Usage: node scripts/db-test.mjs <up|migrate|reset>");
    process.exit(2);
}
