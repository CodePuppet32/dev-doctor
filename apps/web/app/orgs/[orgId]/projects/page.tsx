import Link from "next/link";
import { StackBadges } from "@/components/StackBadges";
import { apiGet, type Health, type Project } from "@/lib/api";
import { type AsyncPageParams } from "@/lib/next";

export const dynamic = "force-dynamic";

export default async function ProjectsPage({
  params,
}: {
  params: AsyncPageParams<{ orgId: string }>;
}) {
  const { orgId } = await params;
  const data = await apiGet<{ projects: Project[] }>(
    `/v1/orgs/${orgId}/projects`,
  );
  const projects = data?.projects ?? [];
  const rows = await Promise.all(
    projects.map(async (project) => ({
      project,
      health: (
        await apiGet<{ health: Health }>(
          `/v1/orgs/${orgId}/projects/${project.id}/health`,
        )
      )?.health,
    })),
  );
  return (
    <>
      <h2 className="page-title">Projects</h2>
      <p className="page-subtitle">
        Organization {orgId} project readiness.
      </p>
      {rows.length === 0 ? (
        <section className="card">
          <h3>No projects</h3>
          <p className="muted">Seed a project or upload a check run.</p>
        </section>
      ) : (
        <div className="project-list">
          {rows.map(({ project, health }) => (
            <section className="card" key={project.id}>
              <div className="card-header">
                <div>
                  <h3>
                    <Link href={`/orgs/${orgId}/projects/${project.id}`}>
                      {project.name}
                    </Link>
                  </h3>
                  <p className="muted">{project.slug}</p>
                </div>
                <div className={`pill ${healthStatusClass(health?.status)}`}>
                  {health?.label ?? "Not enough data"}
                </div>
              </div>
              <StackBadges stacks={health?.stackTags ?? []} />
              <p className="muted">
                Top failure: {health?.topFailures[0]?.checkId ?? "none"}
              </p>
            </section>
          ))}
        </div>
      )}
    </>
  );
}

function healthStatusClass(status?: Health["status"]): string {
  if (status === "healthy") return "status-pass";
  if (status === "failing") return "status-fail";
  if (status === "warning") return "status-warning";
  return "status-muted";
}
