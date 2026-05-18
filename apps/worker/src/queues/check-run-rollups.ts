export interface NoopJob<TData = unknown> {
  name: string;
  data: TData;
}

export async function processCheckRunRollup(
  job: NoopJob<{ runId?: string }>,
): Promise<{ ok: true; runId: string | null }> {
  return {
    ok: true,
    runId: job.data.runId ?? null,
  };
}
