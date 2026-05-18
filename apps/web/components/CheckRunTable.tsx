import Link from "next/link";
import type { CheckRun } from "@/lib/api";

export function CheckRunTable({
  runs,
  orgId,
  projectId,
  filtered,
}: {
  runs: CheckRun[];
  orgId: string;
  projectId: string;
  filtered?: boolean;
}) {
  if (runs.length === 0) {
    return (
      <section className="card">
        <h3>Recent Runs</h3>
        <p className="muted">
          {filtered
            ? "No sanitized check runs match the selected filters."
            : "No sanitized check runs have been uploaded yet."}
        </p>
      </section>
    );
  }
  return (
    <table className="table">
      <thead>
        <tr>
          <th>Run</th>
          <th>Type</th>
          <th>Status</th>
          <th>Summary</th>
          <th>Profile</th>
          <th>Created</th>
        </tr>
      </thead>
      <tbody>
        {runs.map((run) => (
          <tr key={run.id}>
            <td>
              <Link
                href={`/orgs/${orgId}/projects/${projectId}/runs/${encodeURIComponent(
                  run.run_id,
                )}`}
              >
                {run.run_id}
              </Link>
            </td>
            <td>{run.run_type}</td>
            <td className={statusClass(run.status)}>{run.status}</td>
            <td>
              {run.summary.pass ?? 0} pass - {run.summary.fail ?? 0} fail -{" "}
              {run.summary.error ?? 0} error
            </td>
            <td>{run.profile_name ?? "default"}</td>
            <td>{formatDate(run.created_at)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function statusClass(status: string): string {
  if (status === "pass") return "status-pass";
  if (status === "fail" || status === "error") return "status-fail";
  return "status-warning";
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

