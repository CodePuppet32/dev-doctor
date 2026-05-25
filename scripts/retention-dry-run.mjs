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
const days = Number.parseInt(
  process.env.DEVDOCTOR_CHECK_RUN_RETENTION_DAYS ??
    process.env.DEVDOCTOR_RETENTION_DAYS ??
    "90",
  10,
);
const actorType = "service";
const actorId = "retention-script";
const prisma = new PrismaClient();

try {
  validateInputs();
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const orgIds = orgId
    ? [orgId]
    : await affectedOrgIds(
        cutoff,
        process.env.DEVDOCTOR_RETENTION_AUDIT_ORG_ID,
      );
  const orgSummaries = [];

  for (const scopedOrgId of orgIds) {
    const counts = await countOrgRows(scopedOrgId, cutoff);
    await audit(scopedOrgId, `retention.${mode}.started`, {
      retentionDays: days,
      cutoff: cutoff.toISOString(),
      scope: "org",
      counts,
    });

    const deleted =
      mode === "execute"
        ? await deleteOrgRows(scopedOrgId, cutoff)
        : { checkRuns: 0, checkResults: 0 };
    const effectiveCounts = mode === "dry-run" ? counts : deleted;

    await audit(scopedOrgId, `retention.${mode}.completed`, {
      retentionDays: days,
      cutoff: cutoff.toISOString(),
      counts: effectiveCounts,
      auditLogsRetained: true,
    });
    orgSummaries.push({
      orgId: scopedOrgId,
      [mode === "dry-run" ? "wouldDelete" : "deleted"]: effectiveCounts,
    });
  }

  const totals = sumCounts(
    orgSummaries.map((summary) =>
      mode === "dry-run" ? summary.wouldDelete : summary.deleted,
    ),
  );
  console.log(
    JSON.stringify(
      {
        dryRun: mode === "dry-run",
        mode,
        retentionDays: days,
        orgId: orgId ?? null,
        scope: orgId ? "org" : "all_orgs_by_org_context",
        cutoff: cutoff.toISOString(),
        [mode === "dry-run" ? "wouldDelete" : "deleted"]: totals,
        orgs: orgSummaries,
        auditLogsRetained: true,
        rlsContext:
          "app.current_org_id per org; app.service_context only for org discovery",
        metrics: [
          {
            name: "devdoctor_retention_runs_total",
            labels: {
              mode,
              result: "success",
              scope: orgId ? "org" : "all_orgs",
            },
            value: 1,
          },
        ],
      },
      null,
      2,
    ),
  );
} catch (error) {
  await sendRetentionFailureAlert(error);
  console.error(redact(String(error instanceof Error ? error.message : error)));
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}

function validateInputs() {
  if (!Number.isFinite(days) || days <= 0 || days > 3650) {
    throw new Error(
      "DEVDOCTOR_CHECK_RUN_RETENTION_DAYS must be a positive integer up to 3650",
    );
  }
  if (mode === "execute" && confirm !== confirmationPhrase) {
    throw new Error(
      `Retention execute mode requires --confirm=${confirmationPhrase}`,
    );
  }
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required for retention");
  }
  if (orgId && !isUuid(orgId)) {
    throw new Error("DEVDOCTOR_RETENTION_ORG_ID must be a UUID");
  }
}

function argValue(name) {
  const prefix = `${name}=`;
  const raw = process.argv.slice(2).find((arg) => arg.startsWith(prefix));
  return raw ? raw.slice(prefix.length) : undefined;
}

async function affectedOrgIds(cutoff, auditFallbackOrgId) {
  return withServiceContext(async (tx) => {
    const [runGroups, resultGroups] = await Promise.all([
      tx.checkRun.groupBy({
        by: ["org_id"],
        where: { created_at: { lt: cutoff } },
      }),
      tx.checkResult.groupBy({
        by: ["org_id"],
        where: { created_at: { lt: cutoff } },
      }),
    ]);
    const ids = new Set([
      ...runGroups.map((row) => row.org_id),
      ...resultGroups.map((row) => row.org_id),
    ]);
    if (ids.size === 0 && auditFallbackOrgId) {
      ids.add(auditFallbackOrgId);
    }
    return Array.from(ids);
  });
}

async function countOrgRows(scopedOrgId, cutoff) {
  return withOrgContext(scopedOrgId, async (tx) => ({
    checkRuns: await tx.checkRun.count({
      where: { org_id: scopedOrgId, created_at: { lt: cutoff } },
    }),
    checkResults: await tx.checkResult.count({
      where: { org_id: scopedOrgId, created_at: { lt: cutoff } },
    }),
  }));
}

async function deleteOrgRows(scopedOrgId, cutoff) {
  return withOrgContext(scopedOrgId, async (tx) => {
    const results = await tx.checkResult.deleteMany({
      where: { org_id: scopedOrgId, created_at: { lt: cutoff } },
    });
    const runs = await tx.checkRun.deleteMany({
      where: { org_id: scopedOrgId, created_at: { lt: cutoff } },
    });
    return {
      checkRuns: runs.count,
      checkResults: results.count,
    };
  });
}

async function audit(scopedOrgId, action, metadata) {
  await withOrgContext(scopedOrgId, async (tx) => {
    const org = await tx.organization.findUnique({
      where: { org_id: scopedOrgId },
    });
    if (!org) {
      return;
    }
    await tx.auditLog.create({
      data: {
        org_id: scopedOrgId,
        actor_type: actorType,
        actor_id: actorId,
        auth_method: "service",
        action,
        target_type: "retention",
        metadata,
      },
    });
  });
}

async function withOrgContext(scopedOrgId, operation) {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.current_org_id', ${scopedOrgId}, true)`;
    return operation(tx);
  });
}

async function withServiceContext(operation) {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.service_context', 'true', true)`;
    return operation(tx);
  });
}

function sumCounts(values) {
  return values.reduce(
    (total, item) => ({
      checkRuns: total.checkRuns + (item?.checkRuns ?? 0),
      checkResults: total.checkResults + (item?.checkResults ?? 0),
    }),
    { checkRuns: 0, checkResults: 0 },
  );
}

async function sendRetentionFailureAlert(error) {
  if (process.env.DEVDOCTOR_ALERTS_ENABLED !== "true") {
    return;
  }
  if (!process.env.DEVDOCTOR_ALERT_WEBHOOK_URL) {
    return;
  }
  try {
    await fetch(process.env.DEVDOCTOR_ALERT_WEBHOOK_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        service: "devdoctor",
        event: "retention_execution_failure",
        severity: "critical",
        source: "scripts.retention",
        message: "Retention job failed.",
        metadata: { mode, error: redact(String(error?.message ?? error)) },
        createdAt: new Date().toISOString(),
      }),
    });
  } catch {
    // Retention failure must be visible via exit code even if alert delivery fails.
  }
}

function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function redact(value) {
  return value
    .replace(
      /\b(?:postgres(?:ql)?|mysql|redis|mongodb(?:\+srv)?|amqp|kafka):\/\/[^\s'"<>]+/gi,
      "[redacted-dsn]",
    )
    .replace(/\bdd[cp]_[A-Za-z0-9_./:+-]+/g, "[redacted-token]")
    .replace(/\bBearer\s+[-A-Za-z0-9_./:+]+/gi, "Bearer [redacted]");
}
