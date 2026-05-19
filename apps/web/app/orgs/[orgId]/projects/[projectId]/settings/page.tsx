import { ProjectTokenManager } from "@/components/ProjectTokenManager";
import { type AsyncPageParams } from "@/lib/next";

export default async function ProjectSettingsPage({
  params,
}: {
  params: AsyncPageParams<{ orgId: string; projectId: string }>;
}) {
  const { orgId, projectId } = await params;
  return (
    <>
      <h2 className="page-title">Project Settings</h2>
      <p className="page-subtitle">
        Manage beta upload tokens for {projectId}.
      </p>
      <ProjectTokenManager orgId={orgId} projectId={projectId} />
    </>
  );
}
