const terminalRows = [
  { status: "command", label: "$ devdoctor check --no-upload" },
  { status: "pass", label: "Node 20.11 matches .nvmrc" },
  { status: "pass", label: "Python 3.12 virtualenv detected" },
  { status: "fail", label: "DATABASE_URL missing from .env" },
  { status: "warn", label: "Postgres unavailable on localhost:5432" },
  { status: "plan", label: "Fix plan ready: 2 actions require consent" },
];

export function MockTerminal({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`mock-terminal ${compact ? "compact" : ""}`}>
      <div className="mock-window-bar" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className="terminal-body" aria-label="DevDoctor CLI check output">
        {terminalRows.map((row) => (
          <div className={`terminal-row ${row.status}`} key={row.label}>
            <span className="terminal-status">{statusLabel(row.status)}</span>
            <span>{row.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function statusLabel(status: string): string {
  if (status === "pass") return "PASS";
  if (status === "fail") return "FAIL";
  if (status === "warn") return "WARN";
  if (status === "plan") return "PLAN";
  return "";
}
