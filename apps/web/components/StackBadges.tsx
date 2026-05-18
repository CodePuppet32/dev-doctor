import Link from "next/link";

export function StackBadges({
  stacks,
  orgId,
  projectId,
}: {
  stacks: string[];
  orgId?: string;
  projectId?: string;
}) {
  if (stacks.length === 0) {
    return <p className="muted">No stack tags yet.</p>;
  }
  return (
    <div className="badge-row" aria-label="Detected stack">
      {stacks.map((stack) =>
        orgId && projectId ? (
          <Link
            className="stack-badge"
            href={`/orgs/${orgId}/projects/${projectId}/runs?provider_id=${encodeURIComponent(
              providerFromStack(stack),
            )}`}
            key={stack}
          >
            {stack}
          </Link>
        ) : (
          <span className="stack-badge" key={stack}>
            {stack}
          </span>
        ),
      )}
    </div>
  );
}

function providerFromStack(stack: string): string {
  const normalized = stack.toLowerCase();
  if (normalized === "node") return "node";
  if (normalized === "docker compose") return "docker_compose";
  if (normalized === "postgres") return "postgres";
  if (normalized === "redis") return "redis";
  if (normalized === "git") return "git";
  if (normalized === "python") return "python_runtime";
  if (normalized === "env files") return "env_files";
  return "";
}
