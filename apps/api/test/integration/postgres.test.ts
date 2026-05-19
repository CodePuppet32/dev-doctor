import { PrismaClient } from "@prisma/client";
import { describe, expect, it, beforeAll, afterAll } from "vitest";
import { createApp } from "../../src/app.js";
import { createPrismaStore } from "../../src/lib/store.js";

const runPostgres =
  process.env.RUN_POSTGRES_TESTS === "1" && process.env.DATABASE_URL;
const describePostgres = runPostgres ? describe : describe.skip;

type IntegrationPayload = Record<string, unknown> & {
  results: Array<
    Record<string, unknown> & { evidence: Array<Record<string, unknown>> }
  >;
};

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
});
