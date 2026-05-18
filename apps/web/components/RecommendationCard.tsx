import type { TopFailure } from "@/lib/api";

export function RecommendationCard({ failures }: { failures: TopFailure[] }) {
  return (
    <section className="card">
      <h3>Recommended Actions</h3>
      {failures.length === 0 ? (
        <p className="muted">
          Recommendations appear after recurring failures.
        </p>
      ) : (
        <ul className="stacked-list">
          {failures.slice(0, 4).map((failure) => (
            <li key={failure.checkId}>{failure.recommendation}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
