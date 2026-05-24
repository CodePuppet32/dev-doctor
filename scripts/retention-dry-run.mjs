#!/usr/bin/env node

import { PrismaClient } from "@prisma/client";

const days = Number.parseInt(process.env.DEVDOCTOR_RETENTION_DAYS ?? "90", 10);
if (!Number.isFinite(days) || days <= 0) {
  console.error("DEVDOCTOR_RETENTION_DAYS must be a positive integer");
  process.exit(2);
}

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is required for retention dry-run");
  process.exit(2);
}

const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
const prisma = new PrismaClient();

try {
  const [checkRuns, checkResults, auditLogs] = await Promise.all([
    prisma.checkRun.count({ where: { created_at: { lt: cutoff } } }),
    prisma.checkResult.count({ where: { created_at: { lt: cutoff } } }),
    prisma.auditLog.count({ where: { created_at: { lt: cutoff } } }),
  ]);

  console.log(
    JSON.stringify(
      {
        dryRun: true,
        retentionDays: days,
        cutoff: cutoff.toISOString(),
        wouldDelete: {
          checkRuns,
          checkResults,
          auditLogs,
        },
      },
      null,
      2,
    ),
  );
} finally {
  await prisma.$disconnect();
}
