import { describe, expect, it } from "vitest";
import { DevDoctorApiClient } from "../src/index.js";
import { betaOpenApiContract } from "../../../apps/api/src/lib/openapi.js";

describe("DevDoctorApiClient", () => {
  it("uses org-scoped project check-run ingestion paths", async () => {
    let capturedUrl = "";
    const client = new DevDoctorApiClient({
      baseUrl: "https://api.example.test/",
      fetchImpl: (async (url) => {
        capturedUrl = String(url);
        return new Response(null, { status: 202 });
      }) as typeof fetch,
    });

    await client.uploadCheckRun("org_1", "proj_1", {
      runId: "run_1",
      source: "cli",
      projectSlug: "payments",
      configVersion: 1,
      startedAt: "2026-01-01T00:00:00.000Z",
      completedAt: "2026-01-01T00:00:01.000Z",
      results: [],
    });

    expect(capturedUrl).toBe(
      "https://api.example.test/v1/orgs/org_1/projects/proj_1/check-runs",
    );
  });

  it("only calls beta endpoints documented in OpenAPI", async () => {
    const captured: Array<{ method: string; path: string }> = [];
    const client = new DevDoctorApiClient({
      baseUrl: "https://api.example.test",
      token: "ddc_test",
      fetchImpl: (async (url, init) => {
        captured.push({
          method: String(init?.method ?? "GET"),
          path: new URL(String(url)).pathname,
        });
        return new Response(null, { status: 200 });
      }) as typeof fetch,
    });

    await client.health();
    await client.me();
    await client.listProjects("org_1");
    await client.listCheckRuns("org_1", "proj_1");
    await client.getCheckRun("org_1", "proj_1", "run_1");
    await client.projectHealth("org_1", "proj_1");
    await client.topFailures("org_1", "proj_1");
    await client.stack("org_1", "proj_1");
    await client.listProjectTokens("org_1", "proj_1");
    await client.createProjectToken("org_1", "proj_1", {
      name: "ci",
      scopes: ["check_run:write"],
    });
    await client.revokeProjectToken("org_1", "proj_1", "token_1");
    await client.previewSlackDigest("org_1");
    await client.sendSlackDigest("org_1");
    await client.listAuditLogs("org_1");

    const documented = Object.keys(betaOpenApiContract.paths).map((path) =>
      path
        .replace("{orgId}", "org_1")
        .replace("{projectId}", "proj_1")
        .replace("{runId}", "run_1")
        .replace("{tokenId}", "token_1"),
    );
    for (const request of captured) {
      expect(documented).toContain(request.path);
    }
  });

  it("keeps OpenAPI valid JSON and covers API client paths", () => {
    const parsed = JSON.parse(JSON.stringify(betaOpenApiContract)) as {
      paths: Record<string, unknown>;
    };
    for (const path of [
      "/health",
      "/v1/auth/whoami",
      "/v1/orgs/{orgId}/projects",
      "/v1/orgs/{orgId}/projects/{projectId}/check-runs",
      "/v1/orgs/{orgId}/projects/{projectId}/check-runs/{runId}",
      "/v1/orgs/{orgId}/projects/{projectId}/health",
      "/v1/orgs/{orgId}/projects/{projectId}/top-failures",
      "/v1/orgs/{orgId}/projects/{projectId}/stack",
      "/v1/orgs/{orgId}/projects/{projectId}/tokens",
      "/v1/orgs/{orgId}/projects/{projectId}/tokens/{tokenId}",
      "/v1/orgs/{orgId}/slack/digest/preview",
      "/v1/orgs/{orgId}/slack/digest/send",
      "/v1/orgs/{orgId}/audit-logs",
    ]) {
      expect(parsed.paths[path]).toBeTruthy();
    }
    expect(JSON.stringify(parsed)).not.toMatch(
      /billing|kubernetes|remote-execution|auto-fix/i,
    );
  });
});
