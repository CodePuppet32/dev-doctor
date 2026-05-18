import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { assertOrgScoped } from "../src/lib/rls.js";
import { calculateProjectHealth, topFailures } from "../src/lib/health.js";

async function createScopedProject() {
  const app = await createApp();
  const org = await app.inject({
    method: "POST",
    url: "/v1/orgs",
    payload: { name: "Platform", slug: `platform-${crypto.randomUUID()}` },
  });
  const orgId = org.json<{ organization: { id: string } }>().organization.id;
  const project = await app.inject({
    method: "POST",
    url: `/v1/orgs/${orgId}/projects`,
    payload: { name: "Payments", slug: "payments" },
  });
  const projectId = project.json<{ project: { id: string } }>().project.id;
  return { app, orgId, projectId };
}

function payload(runId: string) {
  return {
    runId,
    source: "cli",
    runType: "check",
    projectSlug: "payments",
    configVersion: 1,
    cliVersion: "0.1.0",
    os: "darwin",
    arch: "arm64",
    durationMs: 42,
    providers: [
      { id: "node", type: "language_runtime", version: "0.1.0" },
      { id: "docker_compose", type: "service_runtime", version: "0.1.0" },
      { id: "python_runtime", type: "language_runtime", version: "0.1.0" },
    ],
    rulePacks: [
      {
        id: "devdoctor.node",
        version: "0.1.x",
        publisher: "devdoctor",
        source: "builtin",
        signatureRequired: false,
      },
    ],
    capabilities: ["process.exec.read_only"],
    ecosystem: {
      python: {
        packageManager: "uv",
        frameworks: ["fastapi"],
        hasVirtualEnvironment: false,
        hasPyProject: true,
      },
    },
    startedAt: "2026-01-01T00:00:00.000Z",
    completedAt: "2026-01-01T00:00:01.000Z",
    results: [
      {
        checkId: "node.version",
        providerId: "node",
        providerType: "language_runtime",
        rulePackId: "devdoctor.node",
        capabilities: ["process.exec.read_only"],
        category: "runtime",
        status: "pass",
        severity: "error",
        message: "node version satisfies config",
        evidence: [
          {
            key: "node_version_found",
            value: "20.0.0",
            sensitivity: "repo_metadata",
            uploadableByDefault: true,
          },
        ],
      },
      {
        checkId: "env.required",
        providerId: "env_files",
        providerType: "environment",
        category: "environment",
        status: "fail",
        severity: "error",
        message: "missing env",
        fixAvailable: true,
        fixRisk: "local_write_non_destructive",
        evidence: [
          {
            key: "missing_key_count",
            value: 1,
            sensitivity: "repo_metadata",
            uploadableByDefault: true,
          },
        ],
      },
    ],
  };
}

describe("api service", () => {
  it("serves health and request ids", async () => {
    const app = await createApp();
    const response = await app.inject({ method: "GET", url: "/health" });
    expect(response.statusCode).toBe(200);
    expect(response.headers["x-request-id"]).toBeTruthy();
    expect(response.json()).toEqual({ ok: true, service: "api" });
  });

  it("creates orgs and projects under org-scoped routes", async () => {
    const { orgId, projectId, app } = await createScopedProject();
    const response = await app.inject({
      method: "GET",
      url: `/v1/orgs/${orgId}/projects/${projectId}`,
    });
    expect(response.statusCode).toBe(200);
    expect(
      response.json<{ project: { org_id: string } }>().project.org_id,
    ).toBe(orgId);
  });

  it("validates config through the org-scoped route", async () => {
    const app = await createApp();
    const response = await app.inject({
      method: "POST",
      url: "/v1/orgs/org_1/projects/proj_1/config/validate",
      payload: {
        config: "version: 1\nproject:\n  name: demo\n",
      },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json<{ valid: boolean }>().valid).toBe(true);
  });

  it("creates, lists, details, and idempotently returns check runs", async () => {
    const { app, orgId, projectId } = await createScopedProject();
    const create = await app.inject({
      method: "POST",
      url: `/v1/orgs/${orgId}/projects/${projectId}/check-runs`,
      payload: payload("run_1"),
    });
    expect(create.statusCode).toBe(202);
    expect(
      create.json<{ checkRun: { status: string } }>().checkRun.status,
    ).toBe("fail");

    const duplicate = await app.inject({
      method: "POST",
      url: `/v1/orgs/${orgId}/projects/${projectId}/check-runs`,
      payload: payload("run_1"),
    });
    expect(duplicate.statusCode).toBe(200);
    expect(duplicate.json<{ idempotent: boolean }>().idempotent).toBe(true);

    const list = await app.inject({
      method: "GET",
      url: `/v1/orgs/${orgId}/projects/${projectId}/check-runs`,
    });
    expect(list.json<{ checkRuns: unknown[] }>().checkRuns).toHaveLength(1);

    const detail = await app.inject({
      method: "GET",
      url: `/v1/orgs/${orgId}/projects/${projectId}/check-runs/run_1`,
    });
    expect(detail.statusCode).toBe(200);
    expect(
      detail.json<{ checkRun: { results: unknown[] } }>().checkRun.results,
    ).toHaveLength(2);
  });

  it("rejects missing org/project scope", async () => {
    const app = await createApp();
    const response = await app.inject({
      method: "POST",
      url: "/v1/orgs/missing/projects/missing/check-runs",
      payload: payload("run_missing"),
    });
    expect(response.statusCode).toBe(404);
    expect(response.json<{ error: { code: string } }>().error.code).toBe(
      "PROJECT_NOT_FOUND",
    );
  });

  it("rejects forbidden, raw, blocked, token, and DSN evidence", async () => {
    const { app, orgId, projectId } = await createScopedProject();
    for (const [runId, evidence] of [
      [
        "secret",
        {
          key: "DATABASE_URL",
          value: "secret",
          sensitivity: "secret_value",
          uploadableByDefault: false,
        },
      ],
      [
        "raw",
        {
          key: "stdout",
          value: "raw",
          sensitivity: "raw_output",
          uploadableByDefault: false,
        },
      ],
      [
        "blocked",
        {
          key: "pyproject_raw",
          value: "blocked",
          sensitivity: "blocked",
          uploadableByDefault: false,
        },
      ],
      [
        "token",
        {
          key: "token_value",
          value: "ghp_1234567890abcdefghijklmnop",
          sensitivity: "repo_metadata",
          uploadableByDefault: true,
        },
      ],
      [
        "dsn",
        {
          key: "database_url",
          value: "postgresql://devdoctor:secret@localhost:5432/app",
          sensitivity: "repo_metadata",
          uploadableByDefault: true,
        },
      ],
    ] as const) {
      const body = payload(`run_${runId}`);
      const firstResult = body.results[0];
      if (!firstResult) {
        throw new Error("test payload must have a result");
      }
      firstResult.evidence = [evidence];
      const response = await app.inject({
        method: "POST",
        url: `/v1/orgs/${orgId}/projects/${projectId}/check-runs`,
        payload: body,
      });
      expect(response.statusCode).toBe(400);
    }
  });

  it("allows sensitive key names only when policy allows it", async () => {
    const { app, orgId, projectId } = await createScopedProject();
    const body = payload("run_key_name");
    const firstResult = body.results[0];
    if (!firstResult) {
      throw new Error("test payload must have a result");
    }
    firstResult.evidence = [
      {
        key: "missing_key",
        value: "DATABASE_URL",
        sensitivity: "sensitive_key_name",
        uploadableByDefault: false,
      },
    ];
    const rejected = await app.inject({
      method: "POST",
      url: `/v1/orgs/${orgId}/projects/${projectId}/check-runs`,
      payload: body,
    });
    expect(rejected.statusCode).toBe(400);

    const accepted = await app.inject({
      method: "POST",
      url: `/v1/orgs/${orgId}/projects/${projectId}/check-runs`,
      payload: {
        ...body,
        runId: "run_key_name_allowed",
        orgPolicy: { telemetry: { allowSensitiveKeyNames: true } },
      },
    });
    expect(accepted.statusCode).toBe(202);
  });

  it("persists Python and Node/Docker metadata into health and stack endpoints", async () => {
    const { app, orgId, projectId } = await createScopedProject();
    await app.inject({
      method: "POST",
      url: `/v1/orgs/${orgId}/projects/${projectId}/check-runs`,
      payload: payload("run_metadata"),
    });
    const health = await app.inject({
      method: "GET",
      url: `/v1/orgs/${orgId}/projects/${projectId}/health`,
    });
    expect(health.statusCode).toBe(200);
    expect(
      health.json<{ health: { score: number; topFailures: unknown[] } }>()
        .health.score,
    ).toBeLessThan(100);
    const stack = await app.inject({
      method: "GET",
      url: `/v1/orgs/${orgId}/projects/${projectId}/stack`,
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
  });

  it("computes scoring and top failures deterministically", () => {
    const runs = [
      {
        id: "run",
        runId: "run",
        runType: "check",
        status: "fail",
        startedAt: "2026-01-01T00:00:00.000Z",
        completedAt: "2026-01-01T00:00:01.000Z",
        createdAt: "2026-01-01T00:00:01.000Z",
        summary: { fail: 2 },
        providers: ["env_files"],
        stackTags: ["env files"],
      },
    ];
    const results = [
      {
        runInternalId: "run",
        checkId: "env.required",
        providerId: "env_files",
        category: "environment",
        status: "fail",
        severity: "error",
      },
    ];
    const health = calculateProjectHealth(runs, results, ["env files"]);
    expect(health.score).toBe(86);
    expect(topFailures(results)[0]?.recommendation).toContain(".env.example");
  });

  it("guards tenant scope in service helpers", () => {
    expect(() => assertOrgScoped({ org_id: "org_a" }, "org_b")).toThrow(
      /tenant scope mismatch/,
    );
  });
});
