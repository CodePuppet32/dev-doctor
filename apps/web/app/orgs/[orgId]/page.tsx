import Link from "next/link";
import { MetricCard } from "@/components/MetricCard";
import { ProjectHealthCard } from "@/components/ProjectHealthCard";
import { TopFailuresList } from "@/components/TopFailuresList";
import { PrivacyNotice } from "@/components/PrivacyNotice";
import { apiGet, type OrgDashboard } from "@/lib/api";
import { type AsyncPageParams } from "@/lib/next";

export const dynamic = "force-dynamic";

export default async function OrgPage({
  params,
}: {
  params: AsyncPageParams<{ orgId: string }>;
}) {
  const { orgId } = await params;
  const data = await apiGet<{ dashboard: OrgDashboard }>(
    `/v1/orgs/${orgId}/dashboard`,
  );
  const dashboard = data?.dashboard;
  return (
    <>
      <PrivacyNotice />
      <h2 className="page-title">Org {orgId}</h2>
      <p className="page-subtitle">
        Team-level setup health and recurring blockers.
      </p>
      {!dashboard ? (
        <section className="card">
          <h3>No dashboard data</h3>
          <p className="muted">
            Seed an organization or upload a sanitized check run to populate
            team setup health.
          </p>
        </section>
      ) : (
        <>
          <div className="grid">
            <MetricCard
              label="Total projects"
              value={String(dashboard.totalProjects)}
            />
            <ProjectHealthCard
              label="Average setup health"
              value={
                dashboard.averageSetupHealth === null
                  ? "Not enough data"
                  : `${dashboard.averageSetupHealth}/100`
              }
              status={
                dashboard.averageSetupHealth === null
                  ? "unknown"
                  : dashboard.averageSetupHealth >= 85
                    ? "pass"
                    : dashboard.averageSetupHealth >= 60
                      ? "warning"
                      : "fail"
              }
            />
            <ProjectHealthCard
              label="Projects with recent failures"
              value={String(dashboard.projectsWithRecentFailures)}
              status={
                dashboard.projectsWithRecentFailures === 0 ? "pass" : "warning"
              }
            />
          </div>
          <p>
            <Link href={`/orgs/${orgId}/projects`}>View projects</Link>
          </p>
          <TopFailuresList failures={dashboard.topFailures} />
        </>
      )}
    </>
  );
}
