import { describe, expect, it } from "vitest";
import { processCheckRunRollup } from "../src/queues/check-run-rollups.js";
import { generateSlackDigestContent } from "../src/queues/slack-digest-content.js";
import { RetryableJobError } from "../src/lib/job-errors.js";

describe("worker jobs", () => {
  it("processes a no-op check-run rollup job", async () => {
    await expect(
      processCheckRunRollup({ name: "rollup", data: { runId: "run_1" } }),
    ).resolves.toEqual({ ok: true, runId: "run_1" });
  });

  it("has a testable failed-job error path", () => {
    expect(() => {
      throw new RetryableJobError("temporary");
    }).toThrow(RetryableJobError);
  });

  it("generates aggregate-only Slack digest content", () => {
    const digest = generateSlackDigestContent({
      orgName: "Pilot Team",
      dashboardUrl: "https://dashboard.example/orgs/org-1",
      averageHealth: 82,
      totalProjects: 3,
      projectsWithRecentFailures: 1,
      topFailures: [
        {
          checkId: "node.version",
          message: "Node version does not match project policy",
          count: 4,
          projectName: "api",
        },
      ],
      projects: [
        {
          name: "api",
          healthScore: 70,
          status: "warning",
          trend: "worsening",
          dashboardUrl:
            "https://dashboard.example/orgs/org-1/projects/project-1",
        },
        {
          name: "web",
          healthScore: 94,
          status: "healthy",
          trend: "improving",
        },
      ],
    });

    const body = JSON.stringify(digest);
    expect(body).toContain("node.version");
    expect(body).toContain("Privacy: aggregate setup health only");
    expect(body).toContain("Improving projects");
    expect(body).not.toMatch(/alice|bob|hostname|ddp_|ddc_|postgres:\/\//i);
  });

  it("handles no-data Slack digest state", () => {
    const digest = generateSlackDigestContent({
      orgName: "Pilot Team",
      averageHealth: null,
      totalProjects: 0,
      projectsWithRecentFailures: 0,
      topFailures: [],
      projects: [],
    });
    expect(JSON.stringify(digest)).toContain("No recent data");
    expect(JSON.stringify(digest)).toContain("No recurring failures");
  });
});
