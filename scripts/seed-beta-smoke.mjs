#!/usr/bin/env node

import { createHmac } from "node:crypto";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const tokenSecret = requiredEnv("TOKEN_HASH_SECRET");
const orgId =
  process.env.DEVDOCTOR_SMOKE_ORG_ID ?? "00000000-0000-4000-8000-000000000101";
const projectId =
  process.env.DEVDOCTOR_SMOKE_PROJECT_ID ??
  "00000000-0000-4000-8000-000000000102";
const userId =
  process.env.DEVDOCTOR_SMOKE_USER_ID ?? "00000000-0000-4000-8000-000000000103";
const projectToken =
  process.env.DEVDOCTOR_SMOKE_PROJECT_TOKEN ??
  "ddp_smoke_project_token_000000000000000000000000";
const adminToken =
  process.env.DEVDOCTOR_SMOKE_ADMIN_TOKEN ??
  "ddc_smoke_admin_token_000000000000000000000000";

try {
  await prisma.organization.upsert({
    where: { org_id: orgId },
    create: {
      org_id: orgId,
      name: "DevDoctor Smoke Org",
      slug: "smoke-org",
    },
    update: {},
  });
  await prisma.project.upsert({
    where: { id: projectId },
    create: {
      id: projectId,
      org_id: orgId,
      name: "Smoke Project",
      slug: "smoke-project",
    },
    update: {},
  });
  await prisma.user.upsert({
    where: { id: userId },
    create: {
      id: userId,
      email: "smoke-admin@example.invalid",
      display_name: "Smoke Admin",
    },
    update: {},
  });
  await prisma.membership.upsert({
    where: { org_id_user_id: { org_id: orgId, user_id: userId } },
    create: { org_id: orgId, user_id: userId, role: "admin" },
    update: { role: "admin" },
  });
  await prisma.projectToken.upsert({
    where: { token_hash: hashToken(projectToken) },
    create: {
      org_id: orgId,
      project_id: projectId,
      name: "docker smoke upload",
      token_hash: hashToken(projectToken),
      prefix: projectToken.slice(0, 12),
      last_four: projectToken.slice(-4),
      scopes: ["check_run:write", "project:read", "project:health:read"],
    },
    update: { revoked_at: null },
  });
  await prisma.cliSession.upsert({
    where: { token_hash: hashToken(adminToken) },
    create: {
      user_id: userId,
      token_hash: hashToken(adminToken),
      prefix: adminToken.slice(0, 12),
      scopes: ["dashboard:read", "audit_log:read", "slack:digest:send"],
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
    update: {
      revoked_at: null,
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  });
  await prisma.auditLog.create({
    data: {
      org_id: orgId,
      actor_type: "service",
      actor_id: "docker-smoke-seed",
      auth_method: "service",
      action: "docker_smoke.seeded",
      target_type: "smoke_seed",
      metadata: { projectId },
    },
  });
  console.log(
    JSON.stringify({
      ok: true,
      orgId,
      projectId,
      projectTokenPrefix: projectToken.slice(0, 12),
      adminTokenPrefix: adminToken.slice(0, 12),
    }),
  );
} finally {
  await prisma.$disconnect();
}

function requiredEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is required`);
  }
  return value;
}

function hashToken(token) {
  return createHmac("sha256", tokenSecret).update(token).digest("hex");
}
