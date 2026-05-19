import { ProjectTokenManager } from "@/components/ProjectTokenManager";

export default async function ProjectSettingsPage({
  params,
}: {
  params: Promise<{ orgId: string; projectId: string }>;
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
