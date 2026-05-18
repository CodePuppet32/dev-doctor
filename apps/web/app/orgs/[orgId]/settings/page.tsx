import { PrivacyNotice } from "@/components/PrivacyNotice";

export default function SettingsPage({
  params,
}: {
  params: { orgId: string };
}) {
  return (
    <>
      <h2 className="page-title">Settings</h2>
      <p className="page-subtitle">
        Organization {params.orgId} privacy and telemetry posture.
      </p>
      <PrivacyNotice />
      <section className="card">
        <h3>Upload Policy</h3>
        <p>
          Uploads are disabled by default. Env values, raw command output, and
          blocked evidence are never displayed here.
        </p>
        <p className="muted">
          Development uploads use DEVDOCTOR_PROJECT_TOKEN with org/project
          scope. OAuth/device login remains future work.
        </p>
      </section>
      <section className="card" style={{ marginTop: 16 }}>
        <h3>Project Token</h3>
        <p className="muted">
          Create a local demo token through the seed script or use a temporary
          DEVDOCTOR_PROJECT_TOKEN value for local MVP demos.
        </p>
      </section>
    </>
  );
}
