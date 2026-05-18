import { CheckRunTable } from "@/components/CheckRunTable";
import { apiGet, type CheckRun } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function RunsPage({
  params,
}: {
  params: { orgId: string; projectId: string };
}) {
  const data = await apiGet<{ checkRuns: CheckRun[] }>(
    `/v1/orgs/${params.orgId}/projects/${params.projectId}/check-runs`,
  );
  const runs = data?.checkRuns ?? [];
  return (
    <>
      <h2 className="page-title">Check Runs</h2>
      <p className="page-subtitle">
        Sanitized runs for {params.projectId} in {params.orgId}.
      </p>
      <div className="filter-row" aria-label="Run filters">
        {["provider", "severity", "status", "run type", "profile"].map(
          (filter) => (
            <span className="filter-chip" key={filter}>
              {filter}
            </span>
          ),
        )}
      </div>
      <CheckRunTable
        runs={runs}
        orgId={params.orgId}
        projectId={params.projectId}
      />
    </>
  );
}
