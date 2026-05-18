import type { TopFailure } from "@/lib/api";

export function TopFailuresList({ failures }: { failures: TopFailure[] }) {
  return (
    <section className="card" style={{ marginTop: 16 }}>
      <h3>Top Failures</h3>
      {failures.length === 0 ? (
        <p className="muted">No recurring failures yet.</p>
      ) : (
        <ol className="stacked-list">
          {failures.map((failure) => (
            <li key={`${failure.checkId}-${failure.providerId ?? "none"}`}>
              <strong>{failure.checkId}</strong>
              <span>
                {failure.count} recent failure{failure.count === 1 ? "" : "s"}{" "}
                - {failure.providerId ?? "unattributed"} - {failure.severity}
              </span>
              <p>{failure.recommendation}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

