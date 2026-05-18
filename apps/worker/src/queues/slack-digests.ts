import type { NoopJob } from "./check-run-rollups.js";

export async function processSlackDigest(
  job: NoopJob<{ orgId?: string }>,
): Promise<{ ok: true; orgId: string | null }> {
  return {
    ok: true,
    orgId: job.data.orgId ?? null,
  };
}
