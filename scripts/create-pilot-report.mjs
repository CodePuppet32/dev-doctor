#!/usr/bin/env node

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const root = process.cwd();
const reportsDir = join(root, "docs", "pilot-reports");
const templatePath = join(reportsDir, "template.md");
const repoType = value("--repo-type") ?? "node-docker";
const stack = value("--stack") ?? "Node, Docker Compose";
const os = value("--os") ?? process.platform;
const packageManager = value("--package-manager") ?? "unknown";
const dockerRuntime = value("--docker-runtime") ?? "not checked";
const output =
  value("--output") ??
  join(
    reportsDir,
    `${new Date().toISOString().slice(0, 10)}-${slug(repoType)}.md`,
  );

mkdirSync(reportsDir, { recursive: true });
const template = readFileSync(templatePath, "utf8");
const rendered = template
  .replaceAll("{{repo_type}}", repoType)
  .replaceAll("{{stack}}", stack)
  .replaceAll("{{os}}", os)
  .replaceAll("{{package_manager}}", packageManager)
  .replaceAll("{{docker_runtime}}", dockerRuntime)
  .replaceAll("{{date}}", new Date().toISOString().slice(0, 10));

writeFileSync(output, rendered);
console.log(`Created ${output}`);
console.log(
  "Review and anonymize manually before sharing. This helper does not inspect repo files, collect secrets, or upload data.",
);

function value(name) {
  const prefix = `${name}=`;
  const item = process.argv.slice(2).find((arg) => arg.startsWith(prefix));
  return item ? item.slice(prefix.length) : undefined;
}

function slug(input) {
  return basename(input)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
