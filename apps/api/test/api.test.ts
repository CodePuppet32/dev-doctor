import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { assertOrgScoped } from "../src/lib/rls.js";
import { calculateProjectHealth, topFailures } from "../src/lib/health.js";
import {
  assertRuntimeDatabaseUrlSafety,
  createDefaultStore,
  createMemoryStore,
} from "../src/lib/store.js";
import {
  assertRateLimitStartupSafety,
  createRedisRateLimiter,
  resetRateLimiterForTests,
} from "../src/lib/rate-limit.js";
import {
  assertRetentionCanExecute,
  retentionExecuteConfirmation,
} from "../src/lib/retention.js";
import {
  isMetricsRequestAllowed,
  resetMetricsForTests,
} from "../src/lib/metrics.js";
import {
  buildAlertPayload,
  resetAlertCountersForTests,
  sendOperationalAlert,
} from "../src/lib/alerts.js";
import { toSafeErrorResponse } from "../src/lib/errors.js";
import {
  assertTokenHashSecretSafety,
  DEFAULT_HASH_SECRET,
  hashToken,
} from "../src/lib/token-security.js";

async function createScopedProject() {
  const app = await createApp({ authMode: "development" });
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

async function createUserSession(role: string) {
  const store = createMemoryStore();
  const org = await store.createOrganization({
    name: "Platform",
    slug: `platform-${crypto.randomUUID()}`,
  });
  const project = await store.createProject(org.id, {
    name: "Payments",
    slug: "payments",
  });
  if (!project) {
    throw new Error("expected project");
  }
  const user = await store.createUser({
    email: `${crypto.randomUUID()}@example.com`,
  });
  await store.upsertMembership({ orgId: org.id, userId: user.id, role });
  const token = `ddc_test_${crypto.randomUUID()}`;
  await store.createCliSession({
    userId: user.id,
    tokenHash: hashToken(token),
    prefix: token.slice(0, 12),
    scopes: ["dashboard:read", "check_run:write", "project:read"],
    expiresAt: new Date(Date.now() + 60_000).toISOString(),
  });
  const app = await createApp({ store });
  return { app, store, orgId: org.id, projectId: project.id, user, token };
}

async function createProjectTokenApp(input?: {
  scopes?: string[];
  revoked?: boolean;
  expired?: boolean;
}) {
  const store = createMemoryStore();
  const org = await store.createOrganization({
    name: "Platform",
    slug: `platform-${crypto.randomUUID()}`,
  });
  const project = await store.createProject(org.id, {
    name: "Payments",
    slug: "payments",
  });
  if (!project) {
    throw new Error("expected project");
  }
  const token = `ddp_test_${crypto.randomUUID()}`;
  const record = await store.createProjectToken(org.id, project.id, {
    name: "ci",
    tokenHash: hashToken(token),
    prefix: token.slice(0, 12),
    lastFour: token.slice(-4),
    scopes: input?.scopes ?? ["check_run:write", "project:read"],
    expiresAt: input?.expired
      ? new Date(Date.now() - 1_000).toISOString()
      : null,
  });
  if (!record) {
    throw new Error("expected token");
  }
  if (input?.revoked) {
    await store.revokeProjectToken(org.id, project.id, record.id);
  }
  const app = await createApp({ store });
  return { app, store, orgId: org.id, projectId: project.id, token, record };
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

function restoreEnv(key: string, value: string | undefined): void {
  if (value === undefined) {
    delete process.env[key];
    return;
  }
  process.env[key] = value;
}

function snapshotEnv(keys: string[]): Record<string, string | undefined> {
  return Object.fromEntries(keys.map((key) => [key, process.env[key]]));
}

function restoreEnvSnapshot(
  snapshot: Record<string, string | undefined>,
): void {
  for (const [key, value] of Object.entries(snapshot)) {
    restoreEnv(key, value);
  }
}

afterEach(async () => {
  await resetRateLimiterForTests();
  resetMetricsForTests();
  resetAlertCountersForTests();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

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

  it("rejects unauthenticated org-owned requests by default", async () => {
    const app = await createApp();
    const response = await app.inject({ method: "GET", url: "/v1/orgs" });
    expect(response.statusCode).toBe(401);
  });

  it("enables development auth only when explicitly configured", async () => {
    const disabled = await createApp();
    const rejected = await disabled.inject({ method: "GET", url: "/v1/orgs" });
    expect(rejected.statusCode).toBe(401);

    const enabled = await createApp({ authMode: "development" });
    const accepted = await enabled.inject({ method: "GET", url: "/v1/orgs" });
    expect(accepted.statusCode).toBe(200);
  });

  it("refuses development auth in production unless explicitly allowed", async () => {
    const previousNodeEnv = process.env.NODE_ENV;
    const previousAllow =
      process.env.DEVDOCTOR_ALLOW_DEVELOPMENT_AUTH_IN_PRODUCTION;
    const previousDatabaseUrl = process.env.DATABASE_URL;
    const previousAuthMode = process.env.DEVDOCTOR_AUTH_MODE;
    const previousWebUrl = process.env.DEVDOCTOR_WEB_URL;
    const previousApiUrl = process.env.DEVDOCTOR_API_URL;
    const previousHashSecret = process.env.TOKEN_HASH_SECRET;
    const previousRateLimitAllow =
      process.env.DEVDOCTOR_ALLOW_IN_MEMORY_RATE_LIMIT;
    process.env.NODE_ENV = "production";
    delete process.env.DEVDOCTOR_ALLOW_DEVELOPMENT_AUTH_IN_PRODUCTION;
    await expect(createApp({ authMode: "development" })).rejects.toThrow(
      /Refusing to start/,
    );
    process.env.DEVDOCTOR_ALLOW_DEVELOPMENT_AUTH_IN_PRODUCTION = "1";
    process.env.DATABASE_URL =
      "postgresql://devdoctor:devdoctor@localhost:5432/devdoctor";
    process.env.DEVDOCTOR_AUTH_MODE = "development";
    process.env.DEVDOCTOR_WEB_URL = "http://localhost:3000";
    process.env.DEVDOCTOR_API_URL = "http://localhost:4000";
    process.env.TOKEN_HASH_SECRET = "test-secret";
    process.env.DEVDOCTOR_ALLOW_IN_MEMORY_RATE_LIMIT = "1";
    const allowed = await createApp({ authMode: "development" });
    await allowed.close();
    process.env.NODE_ENV = previousNodeEnv;
    if (previousAllow === undefined) {
      delete process.env.DEVDOCTOR_ALLOW_DEVELOPMENT_AUTH_IN_PRODUCTION;
    } else {
      process.env.DEVDOCTOR_ALLOW_DEVELOPMENT_AUTH_IN_PRODUCTION =
        previousAllow;
    }
    restoreEnv("DATABASE_URL", previousDatabaseUrl);
    restoreEnv("DEVDOCTOR_AUTH_MODE", previousAuthMode);
    restoreEnv("DEVDOCTOR_WEB_URL", previousWebUrl);
    restoreEnv("DEVDOCTOR_API_URL", previousApiUrl);
    restoreEnv("TOKEN_HASH_SECRET", previousHashSecret);
    restoreEnv("DEVDOCTOR_ALLOW_IN_MEMORY_RATE_LIMIT", previousRateLimitAllow);
  });

  it("fails closed for unsafe production persistence and token-secret settings", async () => {
    const previousNodeEnv = process.env.NODE_ENV;
    const previousDatabaseUrl = process.env.DATABASE_URL;
    const previousStore = process.env.DEVDOCTOR_STORE;
    const previousApiStore = process.env.DEVDOCTOR_API_STORE;
    const previousRequirePersistence =
      process.env.DEVDOCTOR_REQUIRE_PERSISTENCE;
    const previousHashSecret = process.env.TOKEN_HASH_SECRET;

    process.env.NODE_ENV = "production";
    delete process.env.TOKEN_HASH_SECRET;
    expect(() => assertTokenHashSecretSafety()).toThrow(/required/);
    process.env.TOKEN_HASH_SECRET = DEFAULT_HASH_SECRET;
    expect(() => assertTokenHashSecretSafety()).toThrow(/built-in/);
    process.env.TOKEN_HASH_SECRET = "prod-secret";
    delete process.env.DATABASE_URL;
    delete process.env.DEVDOCTOR_STORE;
    delete process.env.DEVDOCTOR_API_STORE;
    expect(() => createDefaultStore()).toThrow(/DATABASE_URL/);
    process.env.DEVDOCTOR_STORE = "memory";
    expect(() => createDefaultStore()).toThrow(/memory store/);

    process.env.NODE_ENV = "development";
    process.env.DEVDOCTOR_STORE = "memory";
    delete process.env.DEVDOCTOR_REQUIRE_PERSISTENCE;
    await expect(createDefaultStore().readiness?.()).resolves.toEqual({
      db: "memory",
    });
    process.env.DEVDOCTOR_REQUIRE_PERSISTENCE = "true";
    expect(() => createDefaultStore()).toThrow(/memory store/);

    restoreEnv("NODE_ENV", previousNodeEnv);
    restoreEnv("DATABASE_URL", previousDatabaseUrl);
    restoreEnv("DEVDOCTOR_STORE", previousStore);
    restoreEnv("DEVDOCTOR_API_STORE", previousApiStore);
    restoreEnv("DEVDOCTOR_REQUIRE_PERSISTENCE", previousRequirePersistence);
    restoreEnv("TOKEN_HASH_SECRET", previousHashSecret);
  });

  it("rejects detectable owner or migration database URLs in hosted runtime", () => {
    const previousNodeEnv = process.env.NODE_ENV;
    const previousHosted = process.env.DEVDOCTOR_HOSTED_BETA;
    const previousDatabaseUrl = process.env.DATABASE_URL;
    const previousMigrateUrl = process.env.DATABASE_URL_MIGRATE;
    const previousAllow =
      process.env.DEVDOCTOR_ALLOW_OWNER_DATABASE_URL_IN_PRODUCTION;

    process.env.NODE_ENV = "production";
    process.env.DATABASE_URL =
      "postgresql://postgres:secret@localhost:5432/devdoctor";
    delete process.env.DATABASE_URL_MIGRATE;
    delete process.env.DEVDOCTOR_ALLOW_OWNER_DATABASE_URL_IN_PRODUCTION;
    expect(() => assertRuntimeDatabaseUrlSafety()).toThrow(/owner\/admin/);

    process.env.DATABASE_URL =
      "postgresql://devdoctor_app:secret@localhost:5432/devdoctor";
    process.env.DATABASE_URL_MIGRATE =
      "postgresql://devdoctor_app:secret@localhost:5432/devdoctor";
    expect(() => assertRuntimeDatabaseUrlSafety()).toThrow(
      /DATABASE_URL_MIGRATE/,
    );

    process.env.DATABASE_URL_MIGRATE =
      "postgresql://devdoctor_migrate:secret@localhost:5432/devdoctor";
    expect(() => assertRuntimeDatabaseUrlSafety()).not.toThrow();

    restoreEnv("NODE_ENV", previousNodeEnv);
    restoreEnv("DEVDOCTOR_HOSTED_BETA", previousHosted);
    restoreEnv("DATABASE_URL", previousDatabaseUrl);
    restoreEnv("DATABASE_URL_MIGRATE", previousMigrateUrl);
    restoreEnv(
      "DEVDOCTOR_ALLOW_OWNER_DATABASE_URL_IN_PRODUCTION",
      previousAllow,
    );
  });

  it("reports not ready when required persistence is unavailable", async () => {
    const store = createMemoryStore();
    store.readiness = async () => {
      throw new Error("database unavailable");
    };
    const app = await createApp({ store });
    const ready = await app.inject({ method: "GET", url: "/ready" });
    expect(ready.statusCode).toBe(503);
    expect(ready.json<{ ok: boolean }>().ok).toBe(false);
    expect(JSON.stringify(ready.json())).not.toContain("database unavailable");
  });

  it("sanitizes production errors with stable codes and request ids", async () => {
    const previous = snapshotEnv([
      "NODE_ENV",
      "DATABASE_URL",
      "DEVDOCTOR_AUTH_MODE",
      "DEVDOCTOR_WEB_URL",
      "DEVDOCTOR_API_URL",
      "TOKEN_HASH_SECRET",
      "DEVDOCTOR_ALLOW_DEVELOPMENT_AUTH_IN_PRODUCTION",
      "DEVDOCTOR_ALLOW_IN_MEMORY_RATE_LIMIT",
    ]);
    process.env.NODE_ENV = "production";
    process.env.DATABASE_URL =
      "postgresql://devdoctor_app:secret@localhost:5432/devdoctor";
    process.env.DEVDOCTOR_AUTH_MODE = "development";
    process.env.DEVDOCTOR_WEB_URL = "http://localhost:3000";
    process.env.DEVDOCTOR_API_URL = "http://localhost:4000";
    process.env.TOKEN_HASH_SECRET = "production-test-token-secret-12345";
    process.env.DEVDOCTOR_ALLOW_DEVELOPMENT_AUTH_IN_PRODUCTION = "1";
    process.env.DEVDOCTOR_ALLOW_IN_MEMORY_RATE_LIMIT = "1";

    const store = createMemoryStore();
    store.listOrganizations = async () => {
      throw new Error(
        "PrismaClientKnownRequestError postgresql://user:super-secret@db.internal/app TOKEN=ddp_secret_value",
      );
    };
    const app = await createApp({ store, authMode: "development" });
    const response = await app.inject({
      method: "GET",
      url: "/v1/orgs",
      headers: { "x-request-id": "req-prod-safe" },
    });
    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Internal server error.",
        requestId: "req-prod-safe",
      },
    });
    expect(response.body).not.toContain("Prisma");
    expect(response.body).not.toContain("super-secret");
    expect(response.body).not.toContain("ddp_secret_value");
    await app.close();
    restoreEnvSnapshot(previous);
  });

  it("maps validation and service errors without leaking sensitive payloads", async () => {
    const { app, orgId, projectId } = await createScopedProject();
    const invalid = await app.inject({
      method: "POST",
      url: `/v1/orgs/${orgId}/projects/${projectId}/check-runs`,
      payload: {
        runId: "invalid",
        projectSlug: "payments",
        configVersion: 1,
        startedAt: "not-a-date",
        completedAt: "not-a-date",
        results: [],
        token: "ddp_secret_value",
      },
    });
    expect(invalid.statusCode).toBe(400);
    expect(
      invalid.json<{ error: { code: string; requestId: string } }>().error.code,
    ).toBe("VALIDATION_ERROR");
    expect(invalid.body).not.toContain("ddp_secret_value");
    expect(invalid.body).not.toContain("ZodError");

    const safeRetention = toSafeErrorResponse(
      new Error(
        "Retention failed for DATABASE_URL=postgresql://user:secret@localhost/db token=ddp_secret_value",
      ),
      "req-retention",
      "production",
    );
    expect(JSON.stringify(safeRetention.body)).not.toContain("secret");
    expect(safeRetention.body.error.code).toBe("INTERNAL_SERVER_ERROR");
  });

  it("runs invite-only beta browser login through hashed sessions", async () => {
    const previousInvite = process.env.DEVDOCTOR_BETA_INVITE_CODE;
    const previousOrg = process.env.DEVDOCTOR_BETA_INVITE_ORG_ID;
    const previousRole = process.env.DEVDOCTOR_BETA_INVITE_ROLE;
    process.env.DEVDOCTOR_BETA_INVITE_CODE = "invite-test";
    process.env.DEVDOCTOR_BETA_INVITE_ROLE = "developer";
    const store = createMemoryStore();
    const org = await store.createOrganization({
      name: "Beta Org",
      slug: `beta-${crypto.randomUUID()}`,
    });
    process.env.DEVDOCTOR_BETA_INVITE_ORG_ID = org.id;
    const app = await createApp({ store });
    const login = await app.inject({
      method: "POST",
      url: "/v1/auth/beta/login",
      payload: { email: "pilot@example.com", inviteCode: "invite-test" },
    });
    expect(login.statusCode).toBe(200);
    const token = login.json<{ access_token: string }>().access_token;
    expect(token).toMatch(/^ddc_/);
    expect(
      login.json<{ memberships: Array<{ role: string }> }>().memberships[0]
        ?.role,
    ).toBe("developer");
    expect(JSON.stringify(await store.listAuditLogs(org.id))).not.toContain(
      token,
    );
    const whoami = await app.inject({
      method: "GET",
      url: "/v1/auth/whoami",
      headers: { authorization: `Bearer ${token}` },
    });
    expect(whoami.statusCode).toBe(200);
    expect(whoami.json<{ user: { email: string } }>().user.email).toBe(
      "pilot@example.com",
    );
    await app.close();
    if (previousInvite === undefined) {
      delete process.env.DEVDOCTOR_BETA_INVITE_CODE;
    } else {
      process.env.DEVDOCTOR_BETA_INVITE_CODE = previousInvite;
    }
    if (previousOrg === undefined) {
      delete process.env.DEVDOCTOR_BETA_INVITE_ORG_ID;
    } else {
      process.env.DEVDOCTOR_BETA_INVITE_ORG_ID = previousOrg;
    }
    if (previousRole === undefined) {
      delete process.env.DEVDOCTOR_BETA_INVITE_ROLE;
    } else {
      process.env.DEVDOCTOR_BETA_INVITE_ROLE = previousRole;
    }
  });

  it("audits failed beta login without storing invite codes", async () => {
    const previousInvite = process.env.DEVDOCTOR_BETA_INVITE_CODE;
    const previousOrg = process.env.DEVDOCTOR_BETA_INVITE_ORG_ID;
    const previousRole = process.env.DEVDOCTOR_BETA_INVITE_ROLE;
    process.env.DEVDOCTOR_BETA_INVITE_CODE = "invite-test";
    process.env.DEVDOCTOR_BETA_INVITE_ROLE = "developer";
    const store = createMemoryStore();
    const org = await store.createOrganization({
      name: "Beta Org",
      slug: `beta-${crypto.randomUUID()}`,
    });
    process.env.DEVDOCTOR_BETA_INVITE_ORG_ID = org.id;
    const app = await createApp({ store });
    const rejected = await app.inject({
      method: "POST",
      url: "/v1/auth/beta/login",
      payload: { email: "pilot@example.com", inviteCode: "wrong-code" },
    });
    expect(rejected.statusCode).toBe(401);
    const auditLogs = await store.listAuditLogs(org.id);
    expect(
      auditLogs?.some((event) => event.action === "beta_login.failed"),
    ).toBe(true);
    expect(JSON.stringify(auditLogs)).not.toContain("wrong-code");
    expect(JSON.stringify(auditLogs)).not.toContain("invite-test");

    restoreEnv("DEVDOCTOR_BETA_INVITE_CODE", previousInvite);
    restoreEnv("DEVDOCTOR_BETA_INVITE_ORG_ID", previousOrg);
    restoreEnv("DEVDOCTOR_BETA_INVITE_ROLE", previousRole);
  });

  it("blocks elevated beta invite roles unless explicitly allowed", async () => {
    const previousInvite = process.env.DEVDOCTOR_BETA_INVITE_CODE;
    const previousOrg = process.env.DEVDOCTOR_BETA_INVITE_ORG_ID;
    const previousRole = process.env.DEVDOCTOR_BETA_INVITE_ROLE;
    const previousAllow = process.env.DEVDOCTOR_BETA_ALLOW_ELEVATED_INVITE_ROLE;
    process.env.DEVDOCTOR_BETA_INVITE_CODE = "invite-test";
    process.env.DEVDOCTOR_BETA_INVITE_ROLE = "owner";
    delete process.env.DEVDOCTOR_BETA_ALLOW_ELEVATED_INVITE_ROLE;
    const store = createMemoryStore();
    const org = await store.createOrganization({
      name: "Beta Org",
      slug: `beta-${crypto.randomUUID()}`,
    });
    process.env.DEVDOCTOR_BETA_INVITE_ORG_ID = org.id;
    const app = await createApp({ store });
    const rejected = await app.inject({
      method: "POST",
      url: "/v1/auth/beta/login",
      payload: { email: "pilot@example.com", inviteCode: "invite-test" },
    });
    expect(rejected.statusCode).toBe(400);
    expect(rejected.json<{ error: { code: string } }>().error.code).toBe(
      "BETA_INVITE_ROLE_TOO_HIGH",
    );

    restoreEnv("DEVDOCTOR_BETA_INVITE_CODE", previousInvite);
    restoreEnv("DEVDOCTOR_BETA_INVITE_ORG_ID", previousOrg);
    restoreEnv("DEVDOCTOR_BETA_INVITE_ROLE", previousRole);
    restoreEnv("DEVDOCTOR_BETA_ALLOW_ELEVATED_INVITE_ROLE", previousAllow);
  });

  it("allows a user actor to access its org project but not another org", async () => {
    const { app, store, orgId, projectId, token } =
      await createUserSession("developer");
    const ownProject = await app.inject({
      method: "GET",
      url: `/v1/orgs/${orgId}/projects/${projectId}`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(ownProject.statusCode).toBe(200);

    const otherOrg = await store.createOrganization({
      name: "Other",
      slug: `other-${crypto.randomUUID()}`,
    });
    const otherProject = await store.createProject(otherOrg.id, {
      name: "Other",
      slug: "other",
    });
    const crossOrg = await app.inject({
      method: "GET",
      url: `/v1/orgs/${otherOrg.id}/projects/${otherProject?.id}`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(crossOrg.statusCode).toBe(403);
  });

  it("enforces project token scope and project boundaries", async () => {
    const { app, store, orgId, projectId, token } =
      await createProjectTokenApp();
    const upload = await app.inject({
      method: "POST",
      url: `/v1/orgs/${orgId}/projects/${projectId}/check-runs`,
      headers: { authorization: `Bearer ${token}` },
      payload: payload("token_run"),
    });
    expect(upload.statusCode).toBe(202);

    const otherProject = await store.createProject(orgId, {
      name: "Other",
      slug: "other",
    });
    const crossProject = await app.inject({
      method: "POST",
      url: `/v1/orgs/${orgId}/projects/${otherProject?.id}/check-runs`,
      headers: { authorization: `Bearer ${token}` },
      payload: payload("token_cross_project"),
    });
    expect(crossProject.statusCode).toBe(403);

    const members = await app.inject({
      method: "GET",
      url: `/v1/orgs/${orgId}/members`,
      headers: { authorization: `Bearer ${token}` },
    });
    expect(members.statusCode).toBe(403);
  });

  it("enforces roles for project token management", async () => {
    const viewer = await createUserSession("viewer");
    const denied = await viewer.app.inject({
      method: "POST",
      url: `/v1/orgs/${viewer.orgId}/projects/${viewer.projectId}/tokens`,
      headers: { authorization: `Bearer ${viewer.token}` },
      payload: { name: "viewer token", scopes: ["check_run:write"] },
    });
    expect(denied.statusCode).toBe(403);
    expect(
      (await viewer.store.listAuditLogs(viewer.orgId))?.some(
        (event) => event.action === "access.forbidden",
      ),
    ).toBe(true);

    const admin = await createUserSession("admin");
    const created = await admin.app.inject({
      method: "POST",
      url: `/v1/orgs/${admin.orgId}/projects/${admin.projectId}/tokens`,
      headers: { authorization: `Bearer ${admin.token}` },
      payload: { name: "admin token", scopes: ["check_run:write"] },
    });
    expect(created.statusCode).toBe(201);
    const body = created.json<{
      token: { token: string; prefix: string; id: string };
    }>();
    expect(body.token.token).toMatch(/^ddp_/);

    const listed = await admin.app.inject({
      method: "GET",
      url: `/v1/orgs/${admin.orgId}/projects/${admin.projectId}/tokens`,
      headers: { authorization: `Bearer ${admin.token}` },
    });
    expect(listed.statusCode).toBe(200);
    expect(JSON.stringify(listed.json())).not.toContain(body.token.token);

    const revoked = await admin.app.inject({
      method: "DELETE",
      url: `/v1/orgs/${admin.orgId}/projects/${admin.projectId}/tokens/${body.token.id}`,
      headers: { authorization: `Bearer ${admin.token}` },
    });
    expect(revoked.statusCode).toBe(200);
  });

  it("allows admins to read audit logs and denies viewers", async () => {
    const admin = await createUserSession("admin");
    const created = await admin.app.inject({
      method: "POST",
      url: `/v1/orgs/${admin.orgId}/projects/${admin.projectId}/tokens`,
      headers: { authorization: `Bearer ${admin.token}` },
      payload: { name: "admin token", scopes: ["check_run:write"] },
    });
    expect(created.statusCode).toBe(201);
    const audit = await admin.app.inject({
      method: "GET",
      url: `/v1/orgs/${admin.orgId}/audit-logs`,
      headers: { authorization: `Bearer ${admin.token}` },
    });
    expect(audit.statusCode).toBe(200);
    expect(
      audit
        .json<{ auditLogs: Array<{ action: string; requestId?: string }> }>()
        .auditLogs.some(
          (event) =>
            event.action === "project_token.created" && event.requestId,
        ),
    ).toBe(true);

    const viewer = await createUserSession("viewer");
    const denied = await viewer.app.inject({
      method: "GET",
      url: `/v1/orgs/${viewer.orgId}/audit-logs`,
      headers: { authorization: `Bearer ${viewer.token}` },
    });
    expect(denied.statusCode).toBe(403);
  });

  it("previews and mock-sends aggregate-only Slack digest for admins", async () => {
    vi.stubEnv("DEVDOCTOR_SLACK_MOCK_SEND", "true");
    const admin = await createUserSession("admin");
    const otherOrg = await admin.store.createOrganization({
      name: "Other Confidential Org",
      slug: `other-confidential-${crypto.randomUUID()}`,
    });
    await admin.store.createProject(otherOrg.id, {
      name: "Other Confidential Project",
      slug: "other-confidential",
    });
    const preview = await admin.app.inject({
      method: "GET",
      url: `/v1/orgs/${admin.orgId}/slack/digest/preview`,
      headers: { authorization: `Bearer ${admin.token}` },
    });
    expect(preview.statusCode).toBe(200);
    const previewBody = JSON.stringify(preview.json());
    expect(previewBody).toContain("Privacy: aggregate setup health only");
    expect(previewBody).not.toContain("Other Confidential");
    expect(previewBody).not.toMatch(/ddp_|ddc_|postgres:\/\//i);

    const sent = await admin.app.inject({
      method: "POST",
      url: `/v1/orgs/${admin.orgId}/slack/digest/send`,
      headers: { authorization: `Bearer ${admin.token}` },
    });
    expect(sent.statusCode).toBe(200);
    expect(sent.json<{ delivery: { mode: string } }>().delivery.mode).toBe(
      "mock",
    );
    expect(
      (await admin.store.listAuditLogs(admin.orgId))?.some(
        (event) => event.action === "slack_digest.sent",
      ),
    ).toBe(true);

    const viewer = await createUserSession("viewer");
    const denied = await viewer.app.inject({
      method: "POST",
      url: `/v1/orgs/${viewer.orgId}/slack/digest/send`,
      headers: { authorization: `Bearer ${viewer.token}` },
    });
    expect(denied.statusCode).toBe(403);
  });

  it("audits organization and project creation", async () => {
    const app = await createApp({ authMode: "development" });
    const org = await app.inject({
      method: "POST",
      url: "/v1/orgs",
      payload: { name: "Audit Org", slug: `audit-${crypto.randomUUID()}` },
    });
    const orgId = org.json<{ organization: { id: string } }>().organization.id;
    const project = await app.inject({
      method: "POST",
      url: `/v1/orgs/${orgId}/projects`,
      payload: { name: "Audit Project", slug: "audit-project" },
    });
    expect(project.statusCode).toBe(201);
    const audit = await app.inject({
      method: "GET",
      url: `/v1/orgs/${orgId}/audit-logs`,
    });
    const actions = audit
      .json<{ auditLogs: Array<{ action: string }> }>()
      .auditLogs.map((event) => event.action);
    expect(actions).toContain("organization.created");
    expect(actions).toContain("project.created");
  });

  it("rejects invalid, revoked, and expired project tokens", async () => {
    const valid = await createProjectTokenApp();
    const invalid = await valid.app.inject({
      method: "POST",
      url: `/v1/orgs/${valid.orgId}/projects/${valid.projectId}/check-runs`,
      headers: { authorization: "Bearer ddp_invalid" },
      payload: payload("invalid_token"),
    });
    expect(invalid.statusCode).toBe(401);

    const revoked = await createProjectTokenApp({ revoked: true });
    const revokedResponse = await revoked.app.inject({
      method: "POST",
      url: `/v1/orgs/${revoked.orgId}/projects/${revoked.projectId}/check-runs`,
      headers: { authorization: `Bearer ${revoked.token}` },
      payload: payload("revoked_token"),
    });
    expect(revokedResponse.statusCode).toBe(401);

    const expired = await createProjectTokenApp({ expired: true });
    const expiredResponse = await expired.app.inject({
      method: "POST",
      url: `/v1/orgs/${expired.orgId}/projects/${expired.projectId}/check-runs`,
      headers: { authorization: `Bearer ${expired.token}` },
      payload: payload("expired_token"),
    });
    expect(expiredResponse.statusCode).toBe(401);
  });

  it("stores project token hashes only and updates last-used metadata", async () => {
    const { app, store, orgId, projectId, token, record } =
      await createProjectTokenApp();
    expect(record.token_hash).not.toContain(token);
    expect(record.token_hash).toBe(hashToken(token));

    await app.inject({
      method: "POST",
      url: `/v1/orgs/${orgId}/projects/${projectId}/check-runs`,
      headers: { authorization: `Bearer ${token}` },
      payload: payload("last_used"),
    });
    const tokens = await store.listProjectTokens(orgId, projectId);
    expect(tokens?.[0]?.last_used_at).toBeTruthy();
    const auditLogs = await store.listAuditLogs(orgId);
    expect(JSON.stringify(auditLogs)).not.toContain(token);
    expect(
      auditLogs?.some((event) => event.action === "check_run.uploaded"),
    ).toBe(true);
  });

  it("validates config through the org-scoped route", async () => {
    const app = await createApp({ authMode: "development" });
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

  it("runs the beta device login flow", async () => {
    const app = await createApp({ authMode: "development" });
    const org = await app.inject({
      method: "POST",
      url: "/v1/orgs",
      payload: { name: "Device Org", slug: `device-${crypto.randomUUID()}` },
    });
    const orgId = org.json<{ organization: { id: string } }>().organization.id;

    const start = await app.inject({
      method: "POST",
      url: "/v1/auth/device/start",
    });
    expect(start.statusCode).toBe(201);
    const started = start.json<{
      device_code: string;
      user_code: string;
      verification_uri: string;
    }>();
    expect(started.device_code).toBeTruthy();
    expect(started.user_code).toBeTruthy();

    const approve = await app.inject({
      method: "POST",
      url: "/v1/auth/device/approve",
      payload: { user_code: started.user_code, orgId },
    });
    expect(approve.statusCode).toBe(200);

    const poll = await app.inject({
      method: "POST",
      url: "/v1/auth/device/poll",
      payload: { device_code: started.device_code },
    });
    expect(poll.statusCode).toBe(200);
    expect(poll.json<{ access_token: string }>().access_token).toMatch(/^ddc_/);
  });

  it("returns pending, invalid, expired, and slow-down device flow responses", async () => {
    const store = createMemoryStore();
    const app = await createApp({ store, authMode: "development" });
    const start = await app.inject({
      method: "POST",
      url: "/v1/auth/device/start",
    });
    const started = start.json<{ device_code: string }>();
    const pending = await app.inject({
      method: "POST",
      url: "/v1/auth/device/poll",
      payload: { device_code: started.device_code },
    });
    expect(pending.statusCode).toBe(200);
    expect(pending.json<{ status: string }>().status).toBe("pending");

    const tooSoon = await app.inject({
      method: "POST",
      url: "/v1/auth/device/poll",
      payload: { device_code: started.device_code },
    });
    expect(tooSoon.statusCode).toBe(429);

    const invalid = await app.inject({
      method: "POST",
      url: "/v1/auth/device/poll",
      payload: { device_code: "missing" },
    });
    expect(invalid.statusCode).toBe(400);

    await store.createCliDeviceCode({
      deviceCodeHash: hashToken("expired-device"),
      userCodeHash: hashToken("EXPIRED"),
      userCodePrefix: "EXPI",
      expiresAt: new Date(Date.now() - 1_000).toISOString(),
      intervalSeconds: 1,
    });
    const expired = await app.inject({
      method: "POST",
      url: "/v1/auth/device/poll",
      payload: { device_code: "expired-device" },
    });
    expect(expired.statusCode).toBe(400);
    expect(expired.json<{ error: { code: string } }>().error.code).toBe(
      "EXPIRED_DEVICE_CODE",
    );
  });

  it("returns stable rate-limit errors with retry-after", async () => {
    const app = await createApp();
    let limited = await app.inject({
      method: "POST",
      url: "/v1/auth/device/start",
    });
    for (let index = 0; index < 25 && limited.statusCode !== 429; index += 1) {
      limited = await app.inject({
        method: "POST",
        url: "/v1/auth/device/start",
      });
    }
    expect(limited.statusCode).toBe(429);
    expect(limited.headers["retry-after"]).toBeTruthy();
    expect(limited.json<{ error: { code: string } }>().error.code).toBe(
      "RATE_LIMITED",
    );
  });

  it("hashes Redis rate-limit keys and returns retry-after", async () => {
    const counts = new Map<string, number>();
    const expirations = new Map<string, number>();
    const seenKeys: string[] = [];
    const limiter = createRedisRateLimiter({
      async incr(key: string) {
        seenKeys.push(key);
        const next = (counts.get(key) ?? 0) + 1;
        counts.set(key, next);
        return next;
      },
      async pexpire(key: string, milliseconds: number) {
        expirations.set(key, milliseconds);
      },
      async pttl(key: string) {
        return expirations.get(key) ?? 60_000;
      },
    });

    const first = await limiter.check({
      bucket: "auth-token-failure",
      key: "Bearer ddp_secret_token_material",
      limit: 1,
      windowMs: 60_000,
    });
    const second = await limiter.check({
      bucket: "auth-token-failure",
      key: "Bearer ddp_secret_token_material",
      limit: 1,
      windowMs: 60_000,
    });

    expect(first.allowed).toBe(true);
    expect(second).toMatchObject({ allowed: false, retryAfterSeconds: 60 });
    expect(seenKeys[0]).not.toContain("ddp_secret_token_material");
  });

  it("requires Redis-backed rate limits in production unless explicitly overridden", () => {
    const previousNodeEnv = process.env.NODE_ENV;
    const previousRedis = process.env.REDIS_URL;
    const previousBackend = process.env.DEVDOCTOR_RATE_LIMIT_BACKEND;
    const previousAllow = process.env.DEVDOCTOR_ALLOW_IN_MEMORY_RATE_LIMIT;
    process.env.NODE_ENV = "production";
    delete process.env.REDIS_URL;
    delete process.env.DEVDOCTOR_RATE_LIMIT_BACKEND;
    delete process.env.DEVDOCTOR_ALLOW_IN_MEMORY_RATE_LIMIT;

    expect(() => assertRateLimitStartupSafety()).toThrow(/REDIS_URL/);
    process.env.DEVDOCTOR_ALLOW_IN_MEMORY_RATE_LIMIT = "1";
    expect(() => assertRateLimitStartupSafety()).not.toThrow();

    restoreEnv("NODE_ENV", previousNodeEnv);
    restoreEnv("REDIS_URL", previousRedis);
    restoreEnv("DEVDOCTOR_RATE_LIMIT_BACKEND", previousBackend);
    restoreEnv("DEVDOCTOR_ALLOW_IN_MEMORY_RATE_LIMIT", previousAllow);
  });

  it("exports safe aggregate metrics without sensitive token or evidence values", async () => {
    const { app, orgId, projectId, token } = await createProjectTokenApp();
    const body = payload("metrics_secret_rejected");
    body.results[0]!.evidence = [
      {
        key: "DATABASE_URL",
        value: "postgresql://devdoctor:super-secret@localhost:5432/app",
        sensitivity: "secret_value",
        uploadableByDefault: false,
      },
    ];
    const rejected = await app.inject({
      method: "POST",
      url: `/v1/orgs/${orgId}/projects/${projectId}/check-runs`,
      headers: { authorization: `Bearer ${token}` },
      payload: body,
    });
    expect(rejected.statusCode).toBe(400);

    await app.inject({
      method: "GET",
      url: "/v1/orgs",
      headers: { authorization: "Bearer ddp_secret_token_material" },
    });

    const metrics = await app.inject({ method: "GET", url: "/metrics" });
    const text = metrics.body;
    expect(metrics.statusCode).toBe(200);
    expect(text).toContain("devdoctor_evidence_rejections_total");
    expect(text).toContain('reason="secret_value"');
    expect(text).toContain("devdoctor_auth_failures_total");
    expect(text).not.toContain("super-secret");
    expect(text).not.toContain("ddp_secret_token_material");
  });

  it("tracks rate-limit and Slack send failures with safe labels", async () => {
    const app = await createApp();
    let limited = await app.inject({
      method: "POST",
      url: "/v1/auth/device/start",
    });
    for (let index = 0; index < 25 && limited.statusCode !== 429; index += 1) {
      limited = await app.inject({
        method: "POST",
        url: "/v1/auth/device/start",
      });
    }
    expect(limited.statusCode).toBe(429);

    const previousSlackEnabled = process.env.DEVDOCTOR_SLACK_DELIVERY_ENABLED;
    const previousSlackWebhook = process.env.DEVDOCTOR_SLACK_WEBHOOK_URL;
    const previousMock = process.env.DEVDOCTOR_SLACK_MOCK_SEND;
    process.env.DEVDOCTOR_SLACK_DELIVERY_ENABLED = "true";
    process.env.DEVDOCTOR_SLACK_WEBHOOK_URL = "http://127.0.0.1:1/slack";
    delete process.env.DEVDOCTOR_SLACK_MOCK_SEND;
    const admin = await createUserSession("admin");
    const send = await admin.app.inject({
      method: "POST",
      url: `/v1/orgs/${admin.orgId}/slack/digest/send`,
      headers: { authorization: `Bearer ${admin.token}` },
    });
    expect(send.statusCode).toBe(500);

    const metrics = await admin.app.inject({ method: "GET", url: "/metrics" });
    expect(metrics.body).toContain("devdoctor_rate_limited_requests_total");
    expect(metrics.body).toContain("devdoctor_slack_digest_send_total");
    expect(metrics.body).toContain('result="failure"');
    expect(metrics.body).not.toContain("127.0.0.1");

    restoreEnv("DEVDOCTOR_SLACK_DELIVERY_ENABLED", previousSlackEnabled);
    restoreEnv("DEVDOCTOR_SLACK_WEBHOOK_URL", previousSlackWebhook);
    restoreEnv("DEVDOCTOR_SLACK_MOCK_SEND", previousMock);
  });

  it("requires a metrics bearer token in hosted or production mode", () => {
    expect(
      isMetricsRequestAllowed({
        nodeEnv: "production",
        hostedBeta: "false",
        token: "metrics-token",
        authorization: "Bearer wrong",
      }),
    ).toBe(false);
    expect(
      isMetricsRequestAllowed({
        nodeEnv: "production",
        hostedBeta: "false",
        token: "metrics-token",
        authorization: "Bearer metrics-token",
      }),
    ).toBe(true);
  });

  it("keeps operational alerts disabled by default and redacts payloads", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      sendOperationalAlert({
        event: "test",
        severity: "warning",
        source: "api.test",
        message: "postgresql://user:secret@localhost/db failed",
        metadata: {
          token: "ddp_secret_value",
          dsn: "redis://:secret@localhost:6379",
          count: 3,
        },
      }),
    ).resolves.toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();

    const payload = buildAlertPayload({
      event: "test",
      severity: "critical",
      source: "api.test",
      message: "Bearer ddp_secret_value failed",
      metadata: {
        env: "DATABASE_URL=postgresql://user:secret@localhost/db",
      },
    });
    expect(JSON.stringify(payload)).not.toContain("ddp_secret_value");
    expect(JSON.stringify(payload)).not.toContain("user:secret");
  });

  it("sends a test operational alert with a mock sender", async () => {
    process.env.DEVDOCTOR_ALERTS_ENABLED = "true";
    process.env.DEVDOCTOR_ALERT_WEBHOOK_URL =
      "https://alerts.example.test/hook";
    const fetchMock = vi.fn(async () => new Response("ok", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      sendOperationalAlert({
        event: "test_alert",
        severity: "warning",
        source: "api.test",
        message: "test alert",
        metadata: { token: "ddp_secret_value" },
      }),
    ).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const calls = fetchMock.mock.calls as unknown as Array<
      [unknown, { body?: unknown }]
    >;
    const init = calls[0]?.[1];
    if (!init || typeof init !== "object") {
      throw new Error("expected fetch init");
    }
    const body = String((init as { body?: unknown }).body);
    expect(body).toContain("test_alert");
    expect(body).not.toContain("ddp_secret_value");
  });

  it("publishes a useful beta OpenAPI contract without deferred surfaces", async () => {
    const app = await createApp();
    const response = await app.inject({ method: "GET", url: "/openapi.json" });
    expect(response.statusCode).toBe(200);
    const body = response.json<{
      openapi: string;
      paths: Record<string, unknown>;
    }>();
    expect(body.openapi).toBe("3.1.0");
    for (const path of [
      "/v1/auth/device/start",
      "/v1/auth/beta/login",
      "/v1/orgs/{orgId}/projects/{projectId}/check-runs",
      "/v1/orgs/{orgId}/projects/{projectId}/tokens",
      "/v1/orgs/{orgId}/audit-logs",
      "/v1/orgs/{orgId}/slack/digest/send",
    ]) {
      expect(body.paths[path]).toBeTruthy();
    }
    expect(JSON.stringify(body.paths)).not.toMatch(
      /billing|kubernetes|auto-fix|remote-execution/i,
    );
  });

  it("revokes CLI sessions on logout", async () => {
    const { app, token } = await createUserSession("developer");
    const logout = await app.inject({
      method: "POST",
      url: "/v1/auth/logout",
      headers: { authorization: `Bearer ${token}` },
    });
    expect(logout.statusCode).toBe(200);
    const whoami = await app.inject({
      method: "GET",
      url: "/v1/auth/whoami",
      headers: { authorization: `Bearer ${token}` },
    });
    expect(whoami.statusCode).toBe(401);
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

  it("filters check runs by provider, status, severity, profile, run type, and date", async () => {
    const { app, orgId, projectId } = await createScopedProject();
    await app.inject({
      method: "POST",
      url: `/v1/orgs/${orgId}/projects/${projectId}/check-runs`,
      payload: { ...payload("run_filters_fail"), profileName: "api" },
    });
    await app.inject({
      method: "POST",
      url: `/v1/orgs/${orgId}/projects/${projectId}/check-runs`,
      payload: {
        ...payload("run_filters_pass"),
        runType: "ci_validate",
        profileName: "web",
        startedAt: "2026-01-02T00:00:00.000Z",
        completedAt: "2026-01-02T00:00:01.000Z",
        results: [
          {
            checkId: "node.version",
            providerId: "node",
            providerType: "language_runtime",
            category: "runtime",
            status: "pass",
            severity: "info",
            message: "ok",
            evidence: [],
          },
        ],
      },
    });

    for (const query of [
      "provider_id=env_files",
      "status=fail",
      "severity=error",
      "profile=api",
      "run_type=check",
      "from=2026-01-01T00:00:00.000Z&to=2026-01-01T23:59:59.999Z",
    ]) {
      const response = await app.inject({
        method: "GET",
        url: `/v1/orgs/${orgId}/projects/${projectId}/check-runs?${query}`,
      });
      expect(response.statusCode).toBe(200);
      expect(response.json<{ checkRuns: unknown[] }>().checkRuns).toHaveLength(
        1,
      );
    }

    const empty = await app.inject({
      method: "GET",
      url: `/v1/orgs/${orgId}/projects/${projectId}/check-runs?profile=mobile`,
    });
    expect(empty.json<{ checkRuns: unknown[] }>().checkRuns).toHaveLength(0);
  });

  it("rejects missing org/project scope", async () => {
    const app = await createApp({ authMode: "development" });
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

  it("ignores client telemetry policy and rejects sensitive key names", async () => {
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

    const stillRejected = await app.inject({
      method: "POST",
      url: `/v1/orgs/${orgId}/projects/${projectId}/check-runs`,
      payload: {
        ...body,
        runId: "run_key_name_client_policy",
        orgPolicy: {
          telemetry: {
            allowRawOutput: true,
            allowSensitiveKeyNames: true,
            allowLocalMachineMetadata: true,
            allowDeveloperIdentifier: true,
          },
        },
      },
    });
    expect(stillRejected.statusCode).toBe(400);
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

  it("requires typed confirmation before retention execute mode", () => {
    expect(() =>
      assertRetentionCanExecute({ days: 90, mode: "dry-run" }),
    ).not.toThrow();
    expect(() =>
      assertRetentionCanExecute({ days: 90, mode: "execute" }),
    ).toThrow(/confirm/);
    expect(() =>
      assertRetentionCanExecute({
        days: 90,
        mode: "execute",
        confirm: retentionExecuteConfirmation,
      }),
    ).not.toThrow();
  });
});
