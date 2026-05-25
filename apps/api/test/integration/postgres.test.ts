import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { PrismaClient } from "@prisma/client";
import { describe, expect, it, beforeAll, afterAll } from "vitest";
import { createApp } from "../../src/app.js";
import { createPrismaStore } from "../../src/lib/store.js";

const execFileAsync = promisify(execFile);
const retentionScriptPath = fileURLToPath(
  new URL("../../../../scripts/retention-dry-run.mjs", import.meta.url),
);
const runPostgres =
  process.env.RUN_POSTGRES_TESTS === "1" && process.env.DATABASE_URL;
const describePostgres = runPostgres ? describe : describe.skip;

type IntegrationPayload = Record<string, unknown> & {
  results: Array<
    Record<string, unknown> & { evidence: Array<Record<string, unknown>> }
  >;
};

interface RetentionScriptSummary {
  mode: string;
  wouldDelete?: { checkRuns: number; checkResults: number };
  deleted?: { checkRuns: number; checkResults: number };
}

function payload(runId: string): IntegrationPayload {
  return {
    runId,
    source: "cli",
    runType: "check",
    projectSlug: "postgres-integration",
    configVersion: 1,
    profileName: "api",
    providers: [
      { id: "node", type: "language_runtime", version: "0.1.0" },
      { id: "docker_compose", type: "service_runtime", version: "0.1.0" },
      { id: "python_runtime", type: "language_runtime", version: "0.1.0" },
    ],
    ecosystem: {
      python: {
        packageManager: "uv",
        frameworks: ["fastapi"],
        hasVirtualEnvironment: false,
      },
    },
    startedAt: "2026-01-01T00:00:00.000Z",
    completedAt: "2026-01-01T00:00:01.000Z",
    results: [
      {
        checkId: "env.required",
        providerId: "env_files",
        providerType: "environment",
        category: "environment",
        status: "fail",
        severity: "error",
        message: "missing env",
        evidence: [
          {
            key: "missing_key_count",
            value: 1,
            sensitivity: "repo_metadata",
            uploadableByDefault: true,
          },
        ],
      },
      {
        checkId: "python.venv.exists",
        providerId: "python_environment",
        providerType: "environment",
        category: "environment",
        status: "fail",
        severity: "warning",
        message: "missing venv",
        evidence: [
          {
            key: "venv_exists",
            value: false,
            sensitivity: "repo_metadata",
            uploadableByDefault: true,
          },
        ],
      },
    ],
  };
}

describePostgres("postgres integration lane", () => {
  const prisma = new PrismaClient();
  const store = createPrismaStore(prisma);
  let app: Awaited<ReturnType<typeof createApp>>;
  let orgId = "";
  let projectId = "";
  let token = "";

  beforeAll(async () => {
    app = await createApp({ store, authMode: "development" });
    const suffix = crypto.randomUUID();
    const org = await app.inject({
      method: "POST",
      url: "/v1/orgs",
      payload: { name: "Postgres Test", slug: `pg-${suffix}` },
    });
    orgId = org.json<{ organization: { id: string } }>().organization.id;
    const project = await app.inject({
      method: "POST",
      url: `/v1/orgs/${orgId}/projects`,
      payload: { name: "Postgres Integration", slug: "postgres-integration" },
    });
    projectId = project.json<{ project: { id: string } }>().project.id;
    const created = await app.inject({
      method: "POST",
      url: `/v1/orgs/${orgId}/projects/${projectId}/tokens`,
      payload: {
        name: "integration",
        scopes: ["check_run:write", "project:read", "project:health:read"],
      },
    });
    token = created.json<{ token: { token: string } }>().token.token;
  });

  afterAll(async () => {
    if (orgId) {
      await prisma.organization.deleteMany({ where: { org_id: orgId } });
    }
    await app.close();
  });

  it("creates token, uploads idempotently, and reads dashboard metrics from Postgres", async () => {
    const upload = await app.inject({
      method: "POST",
      url: `/v1/orgs/${orgId}/projects/${projectId}/check-runs`,
      headers: { authorization: `Bearer ${token}` },
      payload: payload("pg-run-1"),
    });
    expect(upload.statusCode).toBe(202);

    const duplicate = await app.inject({
      method: "POST",
      url: `/v1/orgs/${orgId}/projects/${projectId}/check-runs`,
      headers: { authorization: `Bearer ${token}` },
      payload: payload("pg-run-1"),
    });
    expect(duplicate.statusCode).toBe(200);
    expect(duplicate.json<{ idempotent: boolean }>().idempotent).toBe(true);

    const list = await app.inject({
      method: "GET",
      url: `/v1/orgs/${orgId}/projects/${projectId}/check-runs?provider_id=env_files`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(list.statusCode).toBe(200);
    expect(list.json<{ checkRuns: unknown[] }>().checkRuns).toHaveLength(1);

    const detail = await app.inject({
      method: "GET",
      url: `/v1/orgs/${orgId}/projects/${projectId}/check-runs/pg-run-1`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(detail.statusCode).toBe(200);
    expect(
      detail.json<{ checkRun: { results: unknown[] } }>().checkRun.results,
    ).toHaveLength(2);

    const tokenList = await app.inject({
      method: "GET",
      url: `/v1/orgs/${orgId}/projects/${projectId}/tokens`,
    });
    expect(tokenList.statusCode).toBe(200);
    expect(JSON.stringify(tokenList.json())).not.toContain(token);

    const secondUpload = await app.inject({
      method: "POST",
      url: `/v1/orgs/${orgId}/projects/${projectId}/check-runs`,
      headers: { authorization: `Bearer ${token}` },
      payload: payload("pg-run-python"),
    });
    expect(secondUpload.statusCode).toBe(202);

    const health = await app.inject({
      method: "GET",
      url: `/v1/orgs/${orgId}/projects/${projectId}/health`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(
      health.json<{ health: { score: number } }>().health.score,
    ).toBeLessThan(100);

    const failures = await app.inject({
      method: "GET",
      url: `/v1/orgs/${orgId}/projects/${projectId}/top-failures`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(
      failures.json<{ failures: unknown[] }>().failures.length,
    ).toBeGreaterThan(0);

    const stack = await app.inject({
      method: "GET",
      url: `/v1/orgs/${orgId}/projects/${projectId}/stack`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(stack.json<{ stack: string[] }>().stack).toEqual(
      expect.arrayContaining([
        "Node",
        "Docker Compose",
        "Python",
        "uv",
        "FastAPI",
      ]),
    );

    const dashboard = await app.inject({
      method: "GET",
      url: `/v1/orgs/${orgId}/dashboard`,
    });
    expect(dashboard.statusCode).toBe(200);
    expect(
      dashboard.json<{ dashboard: { totalProjects: number } }>().dashboard
        .totalProjects,
    ).toBeGreaterThan(0);

    const filtered = await app.inject({
      method: "GET",
      url: `/v1/orgs/${orgId}/projects/${projectId}/check-runs?severity=warning&category=environment`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(filtered.statusCode).toBe(200);
    expect(
      filtered.json<{ checkRuns: unknown[] }>().checkRuns.length,
    ).toBeGreaterThan(0);

    const auditLogs = await app.inject({
      method: "GET",
      url: `/v1/orgs/${orgId}/audit-logs`,
    });
    expect(auditLogs.statusCode).toBe(200);
    expect(JSON.stringify(auditLogs.json())).not.toContain(token);
    expect(
      auditLogs
        .json<{ auditLogs: Array<{ action: string; requestId?: string }> }>()
        .auditLogs.some(
          (event) => event.action === "check_run.uploaded" && event.requestId,
        ),
    ).toBe(true);
  });

  it("rejects forbidden evidence, revoked token use, and cross-org access", async () => {
    const forbiddenPayload = payload("pg-forbidden");
    forbiddenPayload.results[0]!.evidence = [
      {
        key: "DATABASE_URL",
        value: "postgresql://devdoctor:secret@localhost:5432/app",
        sensitivity: "repo_metadata",
        uploadableByDefault: true,
      },
    ];
    const forbidden = await app.inject({
      method: "POST",
      url: `/v1/orgs/${orgId}/projects/${projectId}/check-runs`,
      headers: { authorization: `Bearer ${token}` },
      payload: forbiddenPayload,
    });
    expect(forbidden.statusCode).toBe(400);

    const otherOrg = await app.inject({
      method: "POST",
      url: "/v1/orgs",
      payload: { name: "Other PG", slug: `other-pg-${crypto.randomUUID()}` },
    });
    const otherOrgId = otherOrg.json<{ organization: { id: string } }>()
      .organization.id;
    const otherProject = await app.inject({
      method: "POST",
      url: `/v1/orgs/${otherOrgId}/projects`,
      payload: { name: "Other", slug: "other" },
    });
    const otherProjectId = otherProject.json<{ project: { id: string } }>()
      .project.id;
    const crossOrg = await app.inject({
      method: "POST",
      url: `/v1/orgs/${otherOrgId}/projects/${otherProjectId}/check-runs`,
      headers: { authorization: `Bearer ${token}` },
      payload: payload("pg-cross-org"),
    });
    expect(crossOrg.statusCode).toBe(403);

    const sameOrgOtherProject = await app.inject({
      method: "POST",
      url: `/v1/orgs/${orgId}/projects`,
      payload: { name: "Same Org Other", slug: "same-org-other" },
    });
    const sameOrgOtherProjectId = sameOrgOtherProject.json<{
      project: { id: string };
    }>().project.id;
    const crossProject = await app.inject({
      method: "POST",
      url: `/v1/orgs/${orgId}/projects/${sameOrgOtherProjectId}/check-runs`,
      headers: { authorization: `Bearer ${token}` },
      payload: payload("pg-cross-project"),
    });
    expect(crossProject.statusCode).toBe(403);

    const expiredCreated = await app.inject({
      method: "POST",
      url: `/v1/orgs/${orgId}/projects/${projectId}/tokens`,
      payload: {
        name: "expired",
        scopes: ["check_run:write", "project:read", "project:health:read"],
        expiresAt: "2020-01-01T00:00:00.000Z",
      },
    });
    const expiredToken = expiredCreated.json<{ token: { token: string } }>()
      .token.token;
    const expired = await app.inject({
      method: "POST",
      url: `/v1/orgs/${orgId}/projects/${projectId}/check-runs`,
      headers: { authorization: `Bearer ${expiredToken}` },
      payload: payload("pg-expired"),
    });
    expect(expired.statusCode).toBe(401);

    const tokens = await app.inject({
      method: "GET",
      url: `/v1/orgs/${orgId}/projects/${projectId}/tokens`,
    });
    const tokenId = tokens
      .json<{ tokens: Array<{ id: string; name: string }> }>()
      .tokens.find((item) => item.name === "integration")!.id;
    await app.inject({
      method: "DELETE",
      url: `/v1/orgs/${orgId}/projects/${projectId}/tokens/${tokenId}`,
    });
    const revoked = await app.inject({
      method: "POST",
      url: `/v1/orgs/${orgId}/projects/${projectId}/check-runs`,
      headers: { authorization: `Bearer ${token}` },
      payload: payload("pg-revoked"),
    });
    expect(revoked.statusCode).toBe(401);
  });

  it("enforces tenant RLS policies for a non-owner database role", async () => {
    const createdOrgIds: string[] = [];
    const roleName = `devdoctor_rls_${crypto.randomUUID().replace(/-/g, "")}`;
    const rolePassword = `rls_${crypto.randomUUID().replace(/-/g, "")}`;
    let tenant: PrismaClient | null = null;

    try {
      const ownOrg = await app.inject({
        method: "POST",
        url: "/v1/orgs",
        payload: { name: "RLS Own", slug: `rls-own-${crypto.randomUUID()}` },
      });
      const ownOrgId = ownOrg.json<{ organization: { id: string } }>()
        .organization.id;
      createdOrgIds.push(ownOrgId);
      const ownProject = await app.inject({
        method: "POST",
        url: `/v1/orgs/${ownOrgId}/projects`,
        payload: { name: "RLS Own Project", slug: "rls-own" },
      });
      const ownProjectId = ownProject.json<{ project: { id: string } }>()
        .project.id;
      await app.inject({
        method: "POST",
        url: `/v1/orgs/${ownOrgId}/projects/${ownProjectId}/check-runs`,
        payload: payload("rls-own-run"),
      });

      const otherOrg = await app.inject({
        method: "POST",
        url: "/v1/orgs",
        payload: {
          name: "RLS Other",
          slug: `rls-other-${crypto.randomUUID()}`,
        },
      });
      const otherOrgId = otherOrg.json<{ organization: { id: string } }>()
        .organization.id;
      createdOrgIds.push(otherOrgId);
      const otherProject = await app.inject({
        method: "POST",
        url: `/v1/orgs/${otherOrgId}/projects`,
        payload: { name: "RLS Other Project", slug: "rls-other" },
      });
      const otherProjectId = otherProject.json<{ project: { id: string } }>()
        .project.id;
      await app.inject({
        method: "POST",
        url: `/v1/orgs/${otherOrgId}/projects/${otherProjectId}/check-runs`,
        payload: payload("rls-other-run"),
      });
      const otherToken = await app.inject({
        method: "POST",
        url: `/v1/orgs/${otherOrgId}/projects/${otherProjectId}/tokens`,
        payload: { name: "other", scopes: ["check_run:write"] },
      });
      const otherTokenId = otherToken.json<{ token: { id: string } }>().token
        .id;

      await createTenantTestRole(prisma, roleName, rolePassword);
      tenant = new PrismaClient({
        datasources: {
          db: { url: databaseUrlForRole(roleName, rolePassword) },
        },
      });

      await tenant.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT set_config('app.current_org_id', ${ownOrgId}, true)`;
        const projects = await tx.$queryRaw<
          Array<{ id: string; org_id: string }>
        >`SELECT id, org_id::text FROM projects ORDER BY id`;
        expect(projects.map((project) => project.id)).toContain(ownProjectId);
        expect(projects.map((project) => project.id)).not.toContain(
          otherProjectId,
        );
        expect(projects.every((project) => project.org_id === ownOrgId)).toBe(
          true,
        );

        const runs = await tx.$queryRaw<Array<{ run_id: string }>>`
          SELECT run_id FROM check_runs ORDER BY run_id
        `;
        expect(runs.map((run) => run.run_id)).toContain("rls-own-run");
        expect(runs.map((run) => run.run_id)).not.toContain("rls-other-run");

        const logs = await tx.$queryRaw<Array<{ org_id: string }>>`
          SELECT org_id::text FROM audit_logs
        `;
        expect(logs.every((log) => log.org_id === ownOrgId)).toBe(true);

        const updated = await tx.$queryRaw<Array<{ id: string }>>`
          UPDATE project_tokens SET name = 'blocked-by-rls'
          WHERE id = ${otherTokenId}::uuid
          RETURNING id
        `;
        expect(updated).toHaveLength(0);
      });

      await expect(
        tenant.$transaction(async (tx) => {
          await tx.$executeRaw`SELECT set_config('app.current_org_id', ${ownOrgId}, true)`;
          await tx.$executeRaw`
            INSERT INTO project_tokens (
              org_id,
              project_id,
              name,
              token_hash,
              prefix,
              last_four,
              scopes
            )
            VALUES (
              ${otherOrgId}::uuid,
              ${ownProjectId}::uuid,
              'mismatched',
              ${`rls_${crypto.randomUUID()}`},
              'rls',
              'test',
              '["check_run:write"]'::jsonb
            )
          `;
        }),
      ).rejects.toThrow();
    } finally {
      await tenant?.$disconnect();
      if (createdOrgIds.length > 0) {
        await prisma.organization.deleteMany({
          where: { org_id: { in: createdOrgIds } },
        });
      }
      await dropTenantTestRole(prisma, roleName);
    }
  });

  it("runs hosted-like app traffic through a non-owner role with tenant context", async () => {
    const createdOrgIds: string[] = [];
    const roleName = `devdoctor_app_${crypto.randomUUID().replace(/-/g, "")}`;
    const rolePassword = `app_${crypto.randomUUID().replace(/-/g, "")}`;
    let tenant: PrismaClient | null = null;
    let tenantApp: Awaited<ReturnType<typeof createApp>> | null = null;

    try {
      const ownOrg = await app.inject({
        method: "POST",
        url: "/v1/orgs",
        payload: {
          name: "Hosted Runtime Own",
          slug: `hosted-own-${crypto.randomUUID()}`,
        },
      });
      const ownOrgId = ownOrg.json<{ organization: { id: string } }>()
        .organization.id;
      createdOrgIds.push(ownOrgId);
      const ownProject = await app.inject({
        method: "POST",
        url: `/v1/orgs/${ownOrgId}/projects`,
        payload: { name: "Hosted Runtime Project", slug: "hosted-runtime" },
      });
      const ownProjectId = ownProject.json<{ project: { id: string } }>()
        .project.id;
      const ownToken = await app.inject({
        method: "POST",
        url: `/v1/orgs/${ownOrgId}/projects/${ownProjectId}/tokens`,
        payload: {
          name: "hosted app token",
          scopes: ["check_run:write", "project:read", "project:health:read"],
        },
      });
      const projectToken = ownToken.json<{ token: { token: string } }>().token
        .token;

      const otherOrg = await app.inject({
        method: "POST",
        url: "/v1/orgs",
        payload: {
          name: "Hosted Runtime Other",
          slug: `hosted-other-${crypto.randomUUID()}`,
        },
      });
      const otherOrgId = otherOrg.json<{ organization: { id: string } }>()
        .organization.id;
      createdOrgIds.push(otherOrgId);

      await createTenantTestRole(prisma, roleName, rolePassword);
      tenant = new PrismaClient({
        datasources: {
          db: { url: databaseUrlForRole(roleName, rolePassword) },
        },
      });
      tenantApp = await createApp({ store: createPrismaStore(tenant) });

      const upload = await tenantApp.inject({
        method: "POST",
        url: `/v1/orgs/${ownOrgId}/projects/${ownProjectId}/check-runs`,
        headers: { authorization: `Bearer ${projectToken}` },
        payload: payload("hosted-runtime-run"),
      });
      expect(upload.statusCode).toBe(202);

      for (const url of [
        `/v1/orgs/${ownOrgId}/projects/${ownProjectId}/health`,
        `/v1/orgs/${ownOrgId}/projects/${ownProjectId}/top-failures`,
        `/v1/orgs/${ownOrgId}/projects/${ownProjectId}/stack`,
        `/v1/orgs/${ownOrgId}/projects/${ownProjectId}/check-runs/hosted-runtime-run`,
      ]) {
        const response = await tenantApp.inject({
          method: "GET",
          url,
          headers: { authorization: `Bearer ${projectToken}` },
        });
        expect(response.statusCode).toBe(200);
        expect(JSON.stringify(response.json())).not.toContain(otherOrgId);
      }

      const auditLogs = await tenantApp.inject({
        method: "GET",
        url: `/v1/orgs/${ownOrgId}/audit-logs`,
        headers: { authorization: `Bearer ${projectToken}` },
      });
      expect(auditLogs.statusCode).toBe(403);

      await tenant.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT set_config('app.current_org_id', ${ownOrgId}, true)`;
        const rawOtherRows = await tx.$queryRaw<Array<{ org_id: string }>>`
          SELECT org_id::text FROM projects WHERE org_id = ${otherOrgId}::uuid
        `;
        expect(rawOtherRows).toHaveLength(0);
      });
    } finally {
      await tenantApp?.close();
      tenant = null;
      if (createdOrgIds.length > 0) {
        await prisma.organization.deleteMany({
          where: { org_id: { in: createdOrgIds } },
        });
      }
      await dropTenantTestRole(prisma, roleName);
    }
  });

  it("runs retention dry-run and execute through org-scoped RLS context", async () => {
    const createdOrgIds: string[] = [];
    const roleName = `devdoctor_retention_${crypto.randomUUID().replace(/-/g, "")}`;
    const rolePassword = `retention_${crypto.randomUUID().replace(/-/g, "")}`;

    try {
      const ownOrg = await app.inject({
        method: "POST",
        url: "/v1/orgs",
        payload: {
          name: "Retention Own",
          slug: `retention-own-${crypto.randomUUID()}`,
        },
      });
      const ownOrgId = ownOrg.json<{ organization: { id: string } }>()
        .organization.id;
      createdOrgIds.push(ownOrgId);
      const ownProject = await app.inject({
        method: "POST",
        url: `/v1/orgs/${ownOrgId}/projects`,
        payload: { name: "Retention Own Project", slug: "retention-own" },
      });
      const ownProjectId = ownProject.json<{ project: { id: string } }>()
        .project.id;
      await app.inject({
        method: "POST",
        url: `/v1/orgs/${ownOrgId}/projects/${ownProjectId}/check-runs`,
        payload: payload("retention-own-run"),
      });

      const otherOrg = await app.inject({
        method: "POST",
        url: "/v1/orgs",
        payload: {
          name: "Retention Other",
          slug: `retention-other-${crypto.randomUUID()}`,
        },
      });
      const otherOrgId = otherOrg.json<{ organization: { id: string } }>()
        .organization.id;
      createdOrgIds.push(otherOrgId);
      const otherProject = await app.inject({
        method: "POST",
        url: `/v1/orgs/${otherOrgId}/projects`,
        payload: { name: "Retention Other Project", slug: "retention-other" },
      });
      const otherProjectId = otherProject.json<{ project: { id: string } }>()
        .project.id;
      await app.inject({
        method: "POST",
        url: `/v1/orgs/${otherOrgId}/projects/${otherProjectId}/check-runs`,
        payload: payload("retention-other-run"),
      });

      const oldDate = new Date("2025-01-01T00:00:00.000Z");
      for (const runId of ["retention-own-run", "retention-other-run"]) {
        const run = await prisma.checkRun.findFirstOrThrow({
          where: { run_id: runId },
        });
        await prisma.checkRun.update({
          where: { id: run.id },
          data: { created_at: oldDate, received_at: oldDate },
        });
        await prisma.checkResult.updateMany({
          where: { check_run_id: run.id },
          data: { created_at: oldDate },
        });
      }

      await createTenantTestRole(prisma, roleName, rolePassword);
      const retentionEnv = {
        DATABASE_URL: databaseUrlForRole(roleName, rolePassword),
        DEVDOCTOR_CHECK_RUN_RETENTION_DAYS: "1",
      };

      const dryRun = await runRetentionScript(
        [`--org-id=${ownOrgId}`],
        retentionEnv,
      );
      expect(dryRun.mode).toBe("dry-run");
      expect(dryRun.wouldDelete).toEqual({
        checkRuns: 1,
        checkResults: 2,
      });

      const execute = await runRetentionScript(
        [
          "--execute",
          "--confirm=delete-old-check-runs",
          `--org-id=${ownOrgId}`,
        ],
        retentionEnv,
      );
      expect(execute.deleted).toEqual({ checkRuns: 1, checkResults: 2 });
      await expect(
        prisma.checkRun.count({
          where: { org_id: ownOrgId, run_id: "retention-own-run" },
        }),
      ).resolves.toBe(0);
      await expect(
        prisma.checkRun.count({
          where: { org_id: otherOrgId, run_id: "retention-other-run" },
        }),
      ).resolves.toBe(1);
      await expect(
        prisma.auditLog.count({
          where: {
            org_id: ownOrgId,
            action: "retention.execute.completed",
          },
        }),
      ).resolves.toBeGreaterThan(0);
    } finally {
      if (createdOrgIds.length > 0) {
        await prisma.organization.deleteMany({
          where: { org_id: { in: createdOrgIds } },
        });
      }
      await dropTenantTestRole(prisma, roleName);
    }
  });
});

async function createTenantTestRole(
  prisma: PrismaClient,
  roleName: string,
  password: string,
): Promise<void> {
  const role = quoteIdent(roleName);
  await prisma.$executeRawUnsafe(
    `CREATE ROLE ${role} LOGIN PASSWORD '${password}'`,
  );
  await prisma.$executeRawUnsafe(
    `GRANT USAGE ON SCHEMA public, app TO ${role}`,
  );
  await prisma.$executeRawUnsafe(
    `GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO ${role}`,
  );
}

async function dropTenantTestRole(
  prisma: PrismaClient,
  roleName: string,
): Promise<void> {
  await prisma.$executeRawUnsafe(`DROP ROLE IF EXISTS ${quoteIdent(roleName)}`);
}

function databaseUrlForRole(roleName: string, password: string): string {
  const url = new URL(process.env.DATABASE_URL!);
  url.username = roleName;
  url.password = password;
  return url.toString();
}

function quoteIdent(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

async function runRetentionScript(
  args: string[],
  env: Record<string, string>,
): Promise<RetentionScriptSummary> {
  const { stdout } = await execFileAsync(
    process.execPath,
    [retentionScriptPath, ...args],
    {
      env: {
        ...process.env,
        ...env,
      },
      timeout: 60_000,
    },
  );
  return JSON.parse(stdout) as RetentionScriptSummary;
}
