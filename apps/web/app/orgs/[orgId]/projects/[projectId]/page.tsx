import { CheckRunTable } from "@/components/CheckRunTable";
import { ProjectHealthCard } from "@/components/ProjectHealthCard";
import { RecommendationCard } from "@/components/RecommendationCard";
import { StackBadges } from "@/components/StackBadges";
import { TopFailuresList } from "@/components/TopFailuresList";
import { UploadInstructions } from "@/components/UploadInstructions";
import { apiGet, type Health, type Project } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({
  params,
}: {
  params: { orgId: string; projectId: string };
}) {
  const [projectData, healthData] = await Promise.all([
    apiGet<{ project: Project }>(
      `/v1/orgs/${params.orgId}/projects/${params.projectId}`,
    ),
    apiGet<{ health: Health }>(
      `/v1/orgs/${params.orgId}/projects/${params.projectId}/health`,
    ),
  ]);
  const project = projectData?.project;
  const health = healthData?.health;
  return (
    <>
      <h2 className="page-title">
        Project {project?.name ?? params.projectId}
      </h2>
      <p className="page-subtitle">
        Org {params.orgId} setup checks, trends, and current failure profile.
      </p>
      <StackBadges
        stacks={health?.stackTags ?? []}
        orgId={params.orgId}
        projectId={params.projectId}
      />
      <div className="grid">
        <ProjectHealthCard
          label="Setup health"
          value={health?.label ?? "Not enough data"}
          status={healthStatus(health?.status)}
          detail="Recent failing checks reduce this score; no data is not treated as healthy."
        />
        <ProjectHealthCard
          label="Latest run"
          value={health?.recentRuns[0]?.status ?? "unknown"}
          status={runStatus(health?.recentRuns[0]?.status)}
        />
        <ProjectHealthCard
          label="Time to green"
          value="Not enough data"
          status="unknown"
          detail="Defined for beta; shown only when enough privacy-safe history exists."
        />
      </div>
      <CheckRunTable
        runs={health?.recentRuns ?? []}
        orgId={params.orgId}
        projectId={params.projectId}
      />
      <TopFailuresList failures={health?.topFailures ?? []} />
      <RecommendationCard failures={health?.topFailures ?? []} />
      <UploadInstructions orgId={params.orgId} projectId={params.projectId} />
    </>
  );
}

function healthStatus(
  status?: Health["status"],
): "pass" | "fail" | "warning" | "unknown" {
  if (status === "healthy") return "pass";
  if (status === "failing") return "fail";
  if (status === "warning") return "warning";
  return "unknown";
}

function runStatus(status?: string): "pass" | "fail" | "warning" | "unknown" {
  if (status === "pass") return "pass";
  if (status === "fail" || status === "error") return "fail";
  if (status) return "warning";
  return "unknown";
}
