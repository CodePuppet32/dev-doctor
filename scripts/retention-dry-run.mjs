#!/usr/bin/env node

import { PrismaClient } from "@prisma/client";

const confirmationPhrase = "delete-old-check-runs";
const args = new Set(process.argv.slice(2));
const mode =
  args.has("--execute") || process.env.DEVDOCTOR_RETENTION_MODE === "execute"
    ? "execute"
    : "dry-run";
const confirm =
  argValue("--confirm") ?? process.env.DEVDOCTOR_RETENTION_CONFIRM ?? "";
const orgId = argValue("--org-id") ?? process.env.DEVDOCTOR_RETENTION_ORG_ID;
const days = Number.parseInt(process.env.DEVDOCTOR_RETENTION_DAYS ?? "90", 10);

if (!Number.isFinite(days) || days <= 0 || days > 3650) {
  console.error(
    "DEVDOCTOR_RETENTION_DAYS must be a positive integer up to 3650",
  );
  process.exit(2);
}

if (mode === "execute" && confirm !== confirmationPhrase) {
  console.error(
    `Retention execute mode requires --confirm=${confirmationPhrase}`,
  );
  process.exit(2);
}

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is required for retention");
  process.exit(2);
}

const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
const prisma = new PrismaClient();
const actorType = "service";
const actorId = "retention-script";

try {
  const where = {
    created_at: { lt: cutoff },
    ...(orgId ? { org_id: orgId } : {}),
  };
  const counts = {
    checkRuns: await prisma.checkRun.count({ where }),
    checkResults: await prisma.checkResult.count({ where }),
  };
  const auditOrgIds = await affectedOrgIds(where, orgId);
  await audit(auditOrgIds, `retention.${mode}.started`, {
    retentionDays: days,
    cutoff: cutoff.toISOString(),
    scope: orgId ? "org" : "all_orgs",
  });

  let deleted = { checkRuns: 0, checkResults: 0 };
  if (mode === "execute") {
    const results = await prisma.checkResult.deleteMany({ where });
    const runs = await prisma.checkRun.deleteMany({ where });
    deleted = {
      checkRuns: runs.count,
      checkResults: results.count,
    };
  }

  const summary = {
    dryRun: mode === "dry-run",
    mode,
    retentionDays: days,
    orgId: orgId ?? null,
    cutoff: cutoff.toISOString(),
    [mode === "dry-run" ? "wouldDelete" : "deleted"]:
      mode === "dry-run" ? counts : deleted,
    auditLogsRetained: true,
  };

  await audit(auditOrgIds, `retention.${mode}.completed`, {
    retentionDays: days,
    cutoff: cutoff.toISOString(),
    counts: mode === "dry-run" ? counts : deleted,
    auditLogsRetained: true,
  });

  console.log(JSON.stringify(summary, null, 2));
} finally {
  await prisma.$disconnect();
}

function argValue(name) {
  const prefix = `${name}=`;
  const raw = process.argv.slice(2).find((arg) => arg.startsWith(prefix));
  return raw ? raw.slice(prefix.length) : undefined;
}

async function affectedOrgIds(where, scopedOrgId) {
  if (scopedOrgId) {
    return [scopedOrgId];
  }
  const [runGroups, resultGroups] = await Promise.all([
    prisma.checkRun.groupBy({ by: ["org_id"], where }),
    prisma.checkResult.groupBy({ by: ["org_id"], where }),
  ]);
  const ids = new Set([
    ...runGroups.map((row) => row.org_id),
    ...resultGroups.map((row) => row.org_id),
  ]);
  if (ids.size === 0 && process.env.DEVDOCTOR_RETENTION_AUDIT_ORG_ID) {
    ids.add(process.env.DEVDOCTOR_RETENTION_AUDIT_ORG_ID);
  }
  return Array.from(ids);
}

async function audit(orgIds, action, metadata) {
  await Promise.all(
    orgIds.map((id) =>
      prisma.auditLog.create({
        data: {
          org_id: id,
          actor_type: actorType,
          actor_id: actorId,
          auth_method: "service",
          action,
          target_type: "retention",
          metadata,
        },
      }),
    ),
  );
}
