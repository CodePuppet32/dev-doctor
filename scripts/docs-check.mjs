#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";

const root = process.cwd();
const publicDocsManifestPath = join(root, "docs/public-docs.json");
const requiredDocs = [
  "docs/README.md",
  "docs/index.md",
  "docs/getting-started/overview.md",
  "docs/getting-started/installation.md",
  "docs/getting-started/quickstart-local.md",
  "docs/getting-started/quickstart-team-upload.md",
  "docs/getting-started/quickstart-ci.md",
  "docs/cli/command-reference.md",
  "docs/config/devdoctor-yml.md",
  "docs/providers/overview.md",
  "docs/concepts/overview.md",
  "docs/security/privacy.md",
  "docs/dashboard/overview.md",
  "docs/integrations/github-action.md",
  "docs/integrations/slack-digest.md",
  "docs/integrations/api-client.md",
  "docs/deployment/overview.md",
  "docs/api/overview.md",
  "docs/troubleshooting/overview.md",
  "docs/pilot/overview.md",
  "docs/examples/overview.md",
  "docs/reference/environment-variables.md",
  "docs/reference/exit-codes.md",
  "docs/reference/supported-stacks.md",
  "docs/reference/known-limitations.md",
  "docs/reference/glossary.md",
  "docs/reference/roadmap.md",
];
const requiredPublicSlugs = [
  "getting-started/installation",
  "getting-started/quickstart-local",
  "cli/command-reference",
  "config/devdoctor-yml",
  "providers",
  "security/privacy",
  "integrations/github-action",
  "deployment",
  "api",
  "troubleshooting",
];
const privateDocPatterns = [
  /^docs\/reviews\//,
  /^docs\/commercial-beta-packaging\.md$/,
  /^docs\/manual-invoicing-and-contracting\.md$/,
  /^docs\/pilot-support-runbook\.md$/,
];

const allowedTokenPlaceholders = new Set([
  "ddp_example_project_token_do_not_use",
  "ddc_example_cli_session_do_not_use",
]);

const errors = [];
const publicManifest = readPublicManifest();
const publicDocs = publicManifest.docs.filter((entry) => entry.public);
const publicSources = new Set(
  publicDocs.map((entry) => normalizePath(entry.source)),
);
const markdownFiles = ["README.md", ...walk(join(root, "docs"))].filter(
  (file) => extname(file) === ".md",
);

for (const doc of requiredDocs) {
  if (!existsSync(join(root, doc))) {
    errors.push(`missing required doc: ${doc}`);
  }
}

checkPublicManifest();

for (const file of markdownFiles) {
  const text = readFileSync(file, "utf8");
  checkLinks(file, text);
  checkSecrets(file, text);
}

if (errors.length > 0) {
  console.error("Docs check failed:");
  for (const error of errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

console.log(`Docs check passed (${markdownFiles.length} markdown files).`);

function readPublicManifest() {
  if (!existsSync(publicDocsManifestPath)) {
    errors.push("missing docs/public-docs.json");
    return { sections: [], docs: [] };
  }
  try {
    return JSON.parse(readFileSync(publicDocsManifestPath, "utf8"));
  } catch (error) {
    errors.push(`invalid docs/public-docs.json: ${error.message}`);
    return { sections: [], docs: [] };
  }
}

function checkPublicManifest() {
  const slugs = new Set();
  const sectionIds = new Set(
    publicManifest.sections.map((section) => section.id),
  );

  for (const entry of publicDocs) {
    const source = normalizePath(entry.source);
    if (!entry.slug || entry.slug.startsWith("/") || entry.slug.endsWith("/")) {
      errors.push(`invalid public docs slug: ${entry.slug}`);
    }
    if (slugs.has(entry.slug)) {
      errors.push(`duplicate public docs slug: ${entry.slug}`);
    }
    slugs.add(entry.slug);

    if (!sectionIds.has(entry.section)) {
      errors.push(`${entry.slug} references unknown section: ${entry.section}`);
    }
    if (!existsSync(join(root, source))) {
      errors.push(`${entry.slug} source file is missing: ${source}`);
    }
    if (privateDocPatterns.some((pattern) => pattern.test(source))) {
      errors.push(`${entry.slug} exposes private/internal doc: ${source}`);
    }
  }

  for (const slug of requiredPublicSlugs) {
    if (!slugs.has(slug)) {
      errors.push(`missing required public docs route: /docs/${slug}`);
    }
  }
}

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) {
      out.push(...walk(path));
    } else {
      out.push(path);
    }
  }
  return out;
}

function checkLinks(file, text) {
  const linkPattern = /!?\[[^\]]*]\(([^)]+)\)/g;
  for (const match of text.matchAll(linkPattern)) {
    const rawTarget = match[1].trim();
    if (shouldSkipLink(rawTarget)) {
      continue;
    }
    const withoutTitle = rawTarget.startsWith("<")
      ? rawTarget.slice(1, rawTarget.indexOf(">"))
      : rawTarget.split(/\s+/)[0];
    const target = withoutTitle.split("#")[0];
    if (!target) {
      continue;
    }
    const resolved = resolve(dirname(file), target);
    if (!resolved.startsWith(root)) {
      errors.push(`${relative(file)} links outside repo: ${rawTarget}`);
      continue;
    }
    if (!existsSync(resolved)) {
      errors.push(`${relative(file)} has broken link: ${rawTarget}`);
      continue;
    }
    checkPublicMarkdownTarget(file, resolved, rawTarget);
  }
}

function checkPublicMarkdownTarget(file, resolved, rawTarget) {
  const source = normalizePath(relative(file));
  if (!publicSources.has(source) || extname(resolved) !== ".md") {
    return;
  }
  const target = normalizePath(relative(resolved));
  if (target.startsWith("docs/reviews/")) {
    errors.push(`${source} links to private review doc: ${rawTarget}`);
  }
}

function checkSecrets(file, text) {
  const tokenPattern =
    /\b(?:ddp|ddc)_[A-Za-z0-9_-]{20,}\b|\b(?:sk|glpat)-[A-Za-z0-9_-]{20,}\b|\bgh[pousr]_[A-Za-z0-9_]{20,}\b|\bxox[baprs]-[A-Za-z0-9-]{20,}\b/g;
  for (const match of text.matchAll(tokenPattern)) {
    const value = match[0];
    if (allowedTokenPlaceholders.has(value)) {
      continue;
    }
    errors.push(`${relative(file)} contains token-like string: ${value}`);
  }
  if (/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(text)) {
    errors.push(`${relative(file)} contains a private-key block marker`);
  }
}

function shouldSkipLink(target) {
  return (
    target.startsWith("#") ||
    /^[a-z][a-z0-9+.-]*:/i.test(target) ||
    target.startsWith("/")
  );
}

function relative(file) {
  return normalizePath(file.replace(`${root}\\`, ""));
}

function normalizePath(file) {
  return file.replaceAll("\\", "/").replace(/^\.?\//, "");
}
