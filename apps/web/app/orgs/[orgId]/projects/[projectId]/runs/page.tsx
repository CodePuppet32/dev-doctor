import { CheckRunTable } from "@/components/CheckRunTable";
import { RunFilters, type RunFilterValues } from "@/components/RunFilters";
import { apiGet, appendQuery, type CheckRun } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function RunsPage({
  params,
  searchParams,
}: {
  params: { orgId: string; projectId: string };
  searchParams: RunFilterValues;
}) {
  const filters = normalizeFilters(searchParams);
  const data = await apiGet<{ checkRuns: CheckRun[] }>(
    appendQuery(
      `/v1/orgs/${params.orgId}/projects/${params.projectId}/check-runs`,
      filters,
    ),
  );
  const runs = data?.checkRuns ?? [];
  return (
    <>
      <h2 className="page-title">Check Runs</h2>
      <p className="page-subtitle">
        Sanitized runs for {params.projectId} in {params.orgId}.
      </p>
      <RunFilters values={searchParams} />
      <CheckRunTable
        runs={runs}
        orgId={params.orgId}
        projectId={params.projectId}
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
