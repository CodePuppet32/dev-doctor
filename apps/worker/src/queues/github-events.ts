import type { NoopJob } from "./check-run-rollups.js";

export async function processGitHubEvent(
  job: NoopJob<{ deliveryId?: string }>,
): Promise<{ ok: true; deliveryId: string | null }> {
  return {
    ok: true,
    deliveryId: job.data.deliveryId ?? null,
  };
}
