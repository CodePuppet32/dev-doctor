interface ProjectHealthCardProps {
  label: string;
  value: string;
  status: "pass" | "fail" | "warning" | "unknown";
  detail?: string;
}

export function ProjectHealthCard({
  label,
  value,
  status,
  detail,
}: ProjectHealthCardProps) {
  const className =
    status === "pass"
      ? "status-pass"
      : status === "fail"
        ? "status-fail"
        : status === "warning"
          ? "status-warning"
          : "status-muted";
  return (
    <section className="card">
      <div>{label}</div>
      <div className={`metric ${className}`}>{value}</div>
      {detail ? <p className="card-detail">{detail}</p> : null}
    </section>
  );
}
