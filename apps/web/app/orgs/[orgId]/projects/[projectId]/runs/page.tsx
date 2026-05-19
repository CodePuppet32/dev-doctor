import { CheckRunTable } from "@/components/CheckRunTable";
import { RunFilters, type RunFilterValues } from "@/components/RunFilters";
import { apiGet, appendQuery, type CheckRun } from "@/lib/api";
import { type AsyncPageParams, type AsyncPageSearchParams } from "@/lib/next";

export const dynamic = "force-dynamic";

export default async function RunsPage({
  params,
  searchParams,
}: {
  params: AsyncPageParams<{ orgId: string; projectId: string }>;
  searchParams: AsyncPageSearchParams<RunFilterValues>;
}) {
  const [{ orgId, projectId }, filtersInput] = await Promise.all([
    params,
    searchParams,
  ]);
  const filters = normalizeFilters(filtersInput);
  const data = await apiGet<{ checkRuns: CheckRun[] }>(
    appendQuery(
      `/v1/orgs/${orgId}/projects/${projectId}/check-runs`,
      filters,
    ),
  );
  const runs = data?.checkRuns ?? [];
  return (
    <>
      <h2 className="page-title">Check Runs</h2>
      <p className="page-subtitle">
        Sanitized runs for {projectId} in {orgId}.
      </p>
      <RunFilters values={filtersInput} />
      <CheckRunTable
        runs={runs}
        orgId={orgId}
        projectId={projectId}
        filtered={hasFilters(filters)}
      />
    </>
  );
}

function normalizeFilters(
  values: RunFilterValues,
): Record<string, string | undefined> {
  return {
    provider_id: values.provider_id,
    status: values.status,
    severity: values.severity,
    run_type: values.run_type,
    profile: values.profile,
    branch: values.branch,
    from: asDateTime(values.from, "start"),
    to: asDateTime(values.to, "end"),
  };
}

function asDateTime(value: string | undefined, edge: "start" | "end") {
  if (!value) {
    return undefined;
  }
  if (value.includes("T")) {
    return value;
  }
  return edge === "start" ? `${value}T00:00:00.000Z` : `${value}T23:59:59.999Z`;
}

function hasFilters(values: Record<string, string | undefined>): boolean {
  return Object.values(values).some(Boolean);
}
