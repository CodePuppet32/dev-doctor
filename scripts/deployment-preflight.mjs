#!/usr/bin/env node

const required = [
  "DATABASE_URL",
  "TOKEN_HASH_SECRET",
  "DEVDOCTOR_API_URL",
  "DEVDOCTOR_WEB_URL",
];
const optional = [
  "REDIS_URL",
  "DEVDOCTOR_RATE_LIMIT_BACKEND",
  "DEVDOCTOR_SLACK_WEBHOOK_URL",
  "WEBHOOK_GITHUB_SECRET",
];
const errors = [];
const warnings = [];

function present(name) {
  return (
    typeof process.env[name] === "string" && process.env[name].trim() !== ""
  );
}

function validUrl(name) {
  if (!present(name)) return;
  try {
    new URL(process.env[name]);
  } catch {
    errors.push(`${name} must be an absolute URL`);
  }
}

for (const name of required) {
  if (!present(name)) errors.push(`${name} is required`);
}

validUrl("DEVDOCTOR_API_URL");
validUrl("DEVDOCTOR_WEB_URL");

if (present("TOKEN_HASH_SECRET")) {
  const value = process.env.TOKEN_HASH_SECRET;
  if (value.length < 32 || /devdoctor|changeme|local|default/i.test(value)) {
    errors.push(
      "TOKEN_HASH_SECRET must be non-default and at least 32 characters",
    );
  }
}

if (process.env.NODE_ENV !== "production") {
  warnings.push(
    "NODE_ENV is not production; hosted beta should set NODE_ENV=production",
  );
}

if (process.env.DEVDOCTOR_AUTH_MODE === "development") {
  errors.push("DEVDOCTOR_AUTH_MODE=development is not allowed for hosted beta");
}

if (
  (process.env.NODE_ENV === "production" ||
    process.env.DEVDOCTOR_HOSTED_BETA === "true" ||
    process.env.DEVDOCTOR_RATE_LIMIT_BACKEND === "redis") &&
  !present("REDIS_URL") &&
  process.env.DEVDOCTOR_ALLOW_IN_MEMORY_RATE_LIMIT !== "1"
) {
  errors.push(
    "REDIS_URL is required for hosted/production Redis-backed rate limiting unless DEVDOCTOR_ALLOW_IN_MEMORY_RATE_LIMIT=1 is explicitly set",
  );
}

if (
  process.env.DEVDOCTOR_SLACK_DELIVERY_ENABLED === "true" &&
  !present("DEVDOCTOR_SLACK_WEBHOOK_URL") &&
  process.env.DEVDOCTOR_SLACK_MOCK_SEND !== "true"
) {
  errors.push(
    "DEVDOCTOR_SLACK_WEBHOOK_URL is required when Slack delivery is enabled outside mock mode",
  );
}

if (
  process.env.WEBHOOK_GITHUB_ENABLED !== "false" &&
  !present("WEBHOOK_GITHUB_SECRET")
) {
  warnings.push(
    "WEBHOOK_GITHUB_SECRET is required before enabling hosted GitHub webhooks",
  );
}

console.log("DevDoctor deployment preflight");
for (const name of [...required, ...optional]) {
  console.log(`- ${name}: ${present(name) ? "set" : "missing"}`);
}
console.log(
  "- migration: pnpm exec prisma migrate deploy --schema prisma/schema.prisma",
);
console.log(
  `- API readiness: GET ${process.env.DEVDOCTOR_API_URL ?? "<DEVDOCTOR_API_URL>"}/ready`,
);
console.log(
  `- dashboard: open ${process.env.DEVDOCTOR_WEB_URL ?? "<DEVDOCTOR_WEB_URL>"}/login`,
);

for (const warning of warnings) {
  console.warn(`warning: ${warning}`);
}
for (const error of errors) {
  console.error(`error: ${error}`);
}

process.exit(errors.length === 0 ? 0 : 1);
