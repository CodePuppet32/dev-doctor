import { PrivacyNotice } from "@/components/PrivacyNotice";
import { apiGet, type AuditLog } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ orgId: string }>;
}) {
  const { orgId } = await params;
  const auditData = await apiGet<{ auditLogs: AuditLog[] }>(
    `/v1/orgs/${orgId}/audit-logs`,
  );
  const auditLogs = auditData?.auditLogs ?? [];
  return (
    <>
      <h2 className="page-title">Settings</h2>
      <p className="page-subtitle">
        Organization {orgId} privacy and telemetry posture.
      </p>
      <PrivacyNotice />
      <section className="card">
        <h3>Upload Policy</h3>
        <p>
          Uploads are disabled by default. Env values, raw command output, and
          blocked evidence are never displayed here.
        </p>
        <p className="muted">
          Beta uploads use scoped project tokens or CLI device login with
          org/project authorization.
        </p>
      </section>
      <section className="card" style={{ marginTop: 16 }}>
        <h3>Project Token</h3>
        <p className="muted">
          Create a local demo token through the seed script or use a temporary
          DEVDOCTOR_PROJECT_TOKEN value for local beta demos.
        </p>
      </section>
      <section className="card" style={{ marginTop: 16 }}>
        <h3>Audit Logs</h3>
        {auditLogs.length === 0 ? (
          <p className="muted">No audit events available for this org.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Action</th>
                <th>Actor</th>
                <th>Target</th>
                <th>Request</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.slice(0, 25).map((event) => (
                <tr key={event.id}>
                  <td>{new Date(event.createdAt).toLocaleString()}</td>
                  <td>{event.action}</td>
                  <td>{event.actorType}</td>
                  <td>{event.targetType}</td>
                  <td>{event.requestId ?? "unknown"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
