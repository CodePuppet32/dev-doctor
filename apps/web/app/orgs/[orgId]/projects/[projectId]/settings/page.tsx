import { ProjectTokenManager } from "@/components/ProjectTokenManager";

export default function ProjectSettingsPage({
  params,
}: {
  params: { orgId: string; projectId: string };
}) {
  return (
    <>
      <h2 className="page-title">Project Settings</h2>
      <p className="page-subtitle">
        Manage beta upload tokens for {params.projectId}.
      </p>
      <ProjectTokenManager orgId={params.orgId} projectId={params.projectId} />
    </>
  );
}

