import { CheckResultList } from "@/components/CheckResultList";
import { PrivacyNotice } from "@/components/PrivacyNotice";
import { StackBadges } from "@/components/StackBadges";
import { apiGet, type CheckRun } from "@/lib/api";
import { type AsyncPageParams } from "@/lib/next";

export const dynamic = "force-dynamic";

export default async function RunDetailPage({
  params,
}: {
  params: AsyncPageParams<{ orgId: string; projectId: string; runId: string }>;
}) {
  const { orgId, projectId, runId } = await params;
  const data = await apiGet<{ checkRun: CheckRun }>(
    `/v1/orgs/${orgId}/projects/${projectId}/check-runs/${runId}`,
  );
  const run = data?.checkRun;
  return (
    <>
      <PrivacyNotice />
      <h2 className="page-title">Run {runId}</h2>
      <p className="page-subtitle">
        Sanitized check results grouped by provider and category.
      </p>
      {!run ? (
        <section className="card">
          <h3>Run not found</h3>
          <p className="muted">
            The check run may not have been uploaded or the project scope is
            different.
          </p>
        </section>
      ) : (
        <>
          <div className="grid">
            <section className="card">
              <h3>Summary</h3>
              <p>
                {run.summary.pass ?? 0} pass · {run.summary.fail ?? 0} fail ·{" "}
                {run.summary.error ?? 0} error
              </p>
              <p className="muted">
                {run.run_type} · {run.profile_name ?? "default"} ·{" "}
                {run.duration_ms ?? 0} ms
              </p>
            </section>
            <section className="card">
              <h3>Collected</h3>
              <p className="muted">
                CLI version and OS/arch metadata are allowed. Env values, DSNs,
                tokens, raw command output, and blocked evidence are not stored.
              </p>
            </section>
          </div>
          <StackBadges stacks={run.stack_tags ?? []} />
          <CheckResultList results={run.results ?? []} />
        </>
      )}
    </>
  );
}
