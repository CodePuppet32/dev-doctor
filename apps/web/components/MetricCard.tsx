export function MetricCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <section className="card">
      <div>{label}</div>
      <div className="metric">{value}</div>
      {detail ? <p className="card-detail">{detail}</p> : null}
    </section>
  );
}
