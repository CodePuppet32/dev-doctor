import { apiBaseUrl } from "@/lib/api";

export function UploadInstructions({
  orgId,
  projectId,
}: {
  orgId: string;
  projectId: string;
}) {
  return (
    <section className="card">
      <h3>Upload From CLI</h3>
      <p className="muted">
        Uploads are optional and sanitized. Env values, DSNs, tokens, raw
        output, and blocked evidence are rejected.
      </p>
      <pre className="code-block">{`export DEVDOCTOR_API_URL=${apiBaseUrl()}
export DEVDOCTOR_ORG_ID=${orgId}
export DEVDOCTOR_PROJECT_ID=${projectId}
export DEVDOCTOR_PROJECT_TOKEN=dev-local-token
devdoctor check --upload`}</pre>
    </section>
  );
}
