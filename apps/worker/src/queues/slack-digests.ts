import type { NoopJob } from "./check-run-rollups.js";
import {
  generateSlackDigestContent,
  type SlackDigestContent,
} from "./slack-digest-content.js";

export async function processSlackDigest(
  job: NoopJob<{ orgId?: string; orgName?: string }>,
): Promise<{ ok: true; orgId: string | null; preview: SlackDigestContent }> {
  return {
    ok: true,
    orgId: job.data.orgId ?? null,
    preview: generateSlackDigestContent({
      orgName: job.data.orgName ?? "DevDoctor pilot org",
      averageHealth: null,
      totalProjects: 0,
      projectsWithRecentFailures: 0,
      topFailures: [],
      projects: [],
    }),
  };
}
