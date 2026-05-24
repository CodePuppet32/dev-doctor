import { StackBadge } from "./StackBadge";

const failures = ["env.required", "postgres.ready", "python.venv.exists"];

export function MockDashboard({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`mock-dashboard ${compact ? "compact" : ""}`}>
      <div className="mock-dashboard-header">
        <div>
          <p>Team setup health</p>
          <strong>84/100</strong>
        </div>
        <span className="health-ring" aria-label="Setup health score 84 of 100">
          84
        </span>
      </div>
      <div className="health-track" aria-hidden="true">
        <span />
      </div>
      <div className="dashboard-grid-mini">
        <div>
          <span>Projects</span>
          <strong>18</strong>
        </div>
        <div>
          <span>Recent runs</span>
          <strong>241</strong>
        </div>
      </div>
      <div className="mock-failures">
        <p>Top failures</p>
        {failures.map((failure, index) => (
          <div key={failure}>
            <span>{failure}</span>
            <span>{index === 0 ? "38%" : index === 1 ? "24%" : "17%"}</span>
          </div>
        ))}
      </div>
      <div className="mock-stack-row" aria-label="Supported stack badges">
        <StackBadge tone="accent">Node</StackBadge>
        <StackBadge tone="accent">Python</StackBadge>
        <StackBadge tone="accent">Docker</StackBadge>
        <StackBadge tone="accent">Redis</StackBadge>
      </div>
    </div>
  );
}
