import { describe, expect, it } from "vitest";
import { DevDoctorApiClient } from "../src/index.js";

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
});
