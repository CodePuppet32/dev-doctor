import type { CheckResult } from "@/lib/api";

export function CheckResultList({ results }: { results: CheckResult[] }) {
  if (results.length === 0) {
    return <p className="muted">No check results were stored for this run.</p>;
  }
  const groups = groupBy(
    results,
    (result) => result.provider_id ?? "unattributed",
  );
  return (
    <div className="result-groups">
      {Object.entries(groups).map(([provider, items]) => (
        <section className="card" key={provider}>
          <h3>{provider}</h3>
          <div className="result-list">
            {items.map((result) => (
              <article className="result-row" key={result.id}>
                <div>
                  <strong>{result.check_id}</strong>
                  <p>{result.message}</p>
                  <span className="muted">
                    {result.category} · {result.severity}
                    {result.fix_available
                      ? ` · fix risk: ${result.fix_risk ?? "classified"}`
                      : ""}
                  </span>
                </div>
                <span className={statusClass(result.status)}>
                  {result.status}
                </span>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function groupBy<T>(
  values: T[],
  keyFn: (value: T) => string,
): Record<string, T[]> {
  return values.reduce<Record<string, T[]>>((groups, value) => {
    const key = keyFn(value);
    groups[key] = groups[key] ?? [];
    groups[key].push(value);
    return groups;
  }, {});
}

function statusClass(status: string): string {
  if (status === "pass") return "status-pass";
  if (status === "fail" || status === "error") return "status-fail";
  return "status-warning";
}
