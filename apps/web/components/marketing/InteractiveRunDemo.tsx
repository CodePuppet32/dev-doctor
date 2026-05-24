"use client";

import { useEffect, useMemo, useState } from "react";
import { MarketingIcon } from "./MarketingIcon";
import { StackBadge } from "./StackBadge";

const mockRunRows = [
  { status: "command", label: "$ devdoctor check --profile api --no-upload" },
  { status: "plan", label: "Loaded .devdoctor.yml profile api" },
  {
    status: "plan",
    label:
      "Detected providers: node, python, docker, env, postgres, redis, git",
  },
  { status: "pass", label: "Node 20.11 matches .nvmrc" },
  { status: "pass", label: "pnpm lockfile and node_modules are present" },
  { status: "pass", label: "Python 3.12 virtualenv detected at .venv" },
  {
    status: "warn",
    label: "Docker is running, but postgres service is not healthy",
  },
  { status: "fail", label: "DATABASE_URL is required but missing from .env" },
  {
    status: "warn",
    label: "Redis is configured but localhost:6379 is unavailable",
  },
  {
    status: "plan",
    label:
      "Fix plan ready: create .env from example, start postgres, verify redis",
  },
  {
    status: "plan",
    label:
      "2 actions require consent. Upload skipped because --no-upload wins.",
  },
];

export function InteractiveRunDemo({ compact = false }: { compact?: boolean }) {
  const [running, setRunning] = useState(false);
  const [visibleRows, setVisibleRows] = useState(6);
  const completed = visibleRows >= mockRunRows.length;
  const rows = useMemo(() => mockRunRows.slice(0, visibleRows), [visibleRows]);

  useEffect(() => {
    if (!running || completed) {
      if (completed) {
        setRunning(false);
      }
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setVisibleRows((count) => Math.min(count + 1, mockRunRows.length));
    }, 420);

    return () => window.clearTimeout(timer);
  }, [completed, running, visibleRows]);

  function runCheck() {
    setVisibleRows(1);
    setRunning(true);
  }

  return (
    <div
      className={`interactive-run mock-terminal ${compact ? "compact" : ""}`}
      id="interactive-run"
    >
      <div className="mock-window-bar run-demo-bar">
        <span aria-hidden="true" />
        <span aria-hidden="true" />
        <span aria-hidden="true" />
        <div className="run-demo-title">
          <strong>Live mocked check</strong>
          <small>Local-only demo data</small>
        </div>
        <button
          className="run-demo-button"
          disabled={running}
          onClick={runCheck}
          type="button"
        >
          <MarketingIcon name={running ? "activity" : "terminal"} />
          {running ? "Running..." : completed ? "Run again" : "Run check"}
        </button>
      </div>
      <div className="run-summary-grid" aria-label="Mock run summary">
        <div>
          <span>Setup health</span>
          <strong>
            {completed ? "78/100" : running ? "Checking" : "84/100"}
          </strong>
        </div>
        <div>
          <span>Upload</span>
          <strong>No upload</strong>
        </div>
        <div>
          <span>Consent</span>
          <strong>{completed ? "2 actions" : "Pending"}</strong>
        </div>
      </div>
      <div
        aria-label="Interactive DevDoctor CLI check output"
        aria-live="polite"
        className="terminal-body"
      >
        {rows.map((row) => (
          <div className={`terminal-row ${row.status}`} key={row.label}>
            <span className="terminal-status">{statusLabel(row.status)}</span>
            <span>{row.label}</span>
          </div>
        ))}
        {running ? (
          <div className="terminal-row pending">
            <span className="terminal-status">RUN</span>
            <span className="terminal-cursor">
              Collecting sanitized evidence
            </span>
          </div>
        ) : null}
      </div>
      <div className="run-demo-footer">
        <StackBadge tone="good">No env values</StackBadge>
        <StackBadge tone="warning">Consent required</StackBadge>
        <StackBadge tone="accent">Provider-based</StackBadge>
      </div>
    </div>
  );
}

function statusLabel(status: string): string {
  if (status === "pass") return "PASS";
  if (status === "fail") return "FAIL";
  if (status === "warn") return "WARN";
  if (status === "plan") return "PLAN";
  if (status === "pending") return "RUN";
  return "";
}
