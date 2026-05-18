export interface MetricRun {
  id: string;
  runId: string;
  runType: string;
  status: string;
  profileName?: string | null;
  startedAt: string;
  completedAt: string;
  createdAt: string;
  summary: Record<string, number>;
  providers: string[];
  stackTags: string[];
}

export interface MetricResult {
  runInternalId?: string;
  checkId: string;
  providerId?: string | null;
  category?: string | null;
  status: string;
  severity: string;
}

export interface TopFailure {
  checkId: string;
  providerId?: string | null;
  category?: string | null;
  severity: string;
  count: number;
  recommendation: string;
}

export interface HealthSummary {
  score: number | null;
  status: "healthy" | "warning" | "failing" | "unknown";
  label: string;
  recentRuns: MetricRun[];
  topFailures: TopFailure[];
  stackTags: string[];
}

export function summarizeResults(
  results: Array<{ status: string }>,
): Record<string, number> {
  const summary: Record<string, number> = {
    pass: 0,
    fail: 0,
    skip: 0,
    error: 0,
    not_applicable: 0,
  };
  for (const result of results) {
    summary[result.status] = (summary[result.status] ?? 0) + 1;
  }
  return summary;
}

export function deriveRunStatus(results: Array<{ status: string }>): string {
  if (results.some((result) => result.status === "error")) {
    return "error";
  }
  if (results.some((result) => result.status === "fail")) {
    return "fail";
  }
  if (results.length === 0) {
    return "unknown";
  }
  return "pass";
}

export function calculateProjectHealth(
  runs: MetricRun[],
  results: MetricResult[],
  stackTags: string[],
): HealthSummary {
  const recentRuns = runs.slice(0, 20);
  if (recentRuns.length === 0) {
    return {
      score: null,
      status: "unknown",
      label: "Not enough data",
      recentRuns,
      topFailures: [],
      stackTags,
    };
  }

  const recentRunIds = new Set(recentRuns.map((run) => run.id));
  const recentResults = results.filter((result) =>
    result.runInternalId ? recentRunIds.has(result.runInternalId) : true,
  );
  const penalty = recentResults.reduce((total, result) => {
    if (result.status !== "fail" && result.status !== "error") {
      return total;
    }
    return total + severityPenalty(result.severity);
  }, 0);
  const score = Math.max(0, Math.round(100 - penalty / recentRuns.length));
  const status = score >= 85 ? "healthy" : score >= 60 ? "warning" : "failing";
  return {
    score,
    status,
    label: `${score}/100`,
    recentRuns,
    topFailures: topFailures(recentResults),
    stackTags,
  };
}

export function topFailures(results: MetricResult[], limit = 5): TopFailure[] {
  const groups = new Map<string, TopFailure>();
  for (const result of results) {
    if (result.status !== "fail" && result.status !== "error") {
      continue;
    }
    const key = [
      result.checkId,
      result.providerId ?? "",
      result.category ?? "",
      result.severity,
    ].join("|");
    const current =
      groups.get(key) ??
      ({
        checkId: result.checkId,
        providerId: result.providerId,
        category: result.category,
        severity: result.severity,
        count: 0,
        recommendation: recommendationFor(result.checkId),
      } satisfies TopFailure);
    current.count += 1;
    groups.set(key, current);
  }
  return Array.from(groups.values())
    .sort((a, b) => b.count - a.count || a.checkId.localeCompare(b.checkId))
    .slice(0, limit);
}

export function stackTagsFromPayload(payload: {
  providers?: Array<{ id: string }>;
  ecosystem?: Record<string, unknown>;
  results?: Array<{
    checkId: string;
    providerId?: string;
    evidence?: Array<{ key: string; value: unknown }>;
  }>;
}): string[] {
  const tags = new Set<string>();
  for (const provider of payload.providers ?? []) {
    addProviderTag(tags, provider.id);
  }
  const python = payload.ecosystem?.python;
  if (python && typeof python === "object" && !Array.isArray(python)) {
    tags.add("Python");
    const record = python as Record<string, unknown>;
    if (typeof record.packageManager === "string") {
      tags.add(managerTag(record.packageManager));
    }
    if (Array.isArray(record.frameworks)) {
      for (const framework of record.frameworks) {
        if (typeof framework === "string") {
          tags.add(frameworkTag(framework));
        }
      }
    }
  }
  for (const result of payload.results ?? []) {
    addProviderTag(tags, result.providerId ?? "");
    for (const evidence of result.evidence ?? []) {
      if (
        evidence.key === "package_manager_detected" &&
        typeof evidence.value === "string"
      ) {
        tags.add(managerTag(evidence.value));
      }
      if (evidence.key.endsWith("_detected") && evidence.value === true) {
        const framework = evidence.key.replace(/_detected$/, "");
        if (["django", "fastapi", "flask"].includes(framework)) {
          tags.add(frameworkTag(framework));
        }
      }
    }
    if (result.checkId.startsWith("python.")) {
      tags.add("Python");
    }
  }
  return Array.from(tags).filter(Boolean).sort();
}

export function recommendationFor(checkId: string): string {
  if (checkId === "env.required") {
    return "Update .env.example or document required local secrets.";
  }
  if (checkId === "python.version") {
    return "Add or update .python-version, requires-python, or mise/asdf config.";
  }
  if (checkId === "python.venv.exists") {
    return "Add onboarding instructions for creating .venv.";
  }
  if (checkId === "docker.running") {
    return "Document Docker Desktop or Colima setup.";
  }
  if (checkId === "postgres.ready") {
    return "Check Docker Compose service name, healthcheck, and port mapping.";
  }
  if (checkId === "node.version") {
    return "Add .nvmrc, .node-version, or package.json engines.";
  }
  if (
    checkId === "package_manager.detected" ||
    checkId === "python.package_manager.detected"
  ) {
    return "Commit the expected lockfile or package manager metadata.";
  }
  return "Review the failing check and add deterministic onboarding guidance.";
}

function severityPenalty(severity: string): number {
  switch (severity) {
    case "critical":
      return 24;
    case "error":
      return 14;
    case "warning":
      return 6;
    default:
      return 2;
  }
}

function addProviderTag(tags: Set<string>, providerId: string): void {
  switch (providerId) {
    case "node":
      tags.add("Node");
      return;
    case "package_managers":
      return;
    case "docker_compose":
      tags.add("Docker Compose");
      return;
    case "postgres":
      tags.add("Postgres");
      return;
    case "redis":
      tags.add("Redis");
      return;
    case "env_files":
      tags.add("env files");
      return;
    case "git":
      tags.add("Git");
      return;
    case "python_runtime":
    case "python_environment":
    case "python_package_manager":
    case "pyproject":
    case "python_quality":
    case "python_framework":
    case "python_migrations":
    case "python_workspace":
      tags.add("Python");
      return;
  }
}

function managerTag(value: string): string {
  const normalized = value.toLowerCase();
  if (normalized === "uv") return "uv";
  if (normalized === "poetry") return "Poetry";
  if (normalized === "pip" || normalized === "pip_tools") return "pip";
  if (normalized === "pnpm") return "pnpm";
  if (normalized === "npm") return "npm";
  if (normalized === "yarn") return "yarn";
  if (normalized === "pdm") return "PDM";
  if (normalized === "hatch") return "Hatch";
  if (normalized === "conda" || normalized === "mamba") return normalized;
  return value;
}

function frameworkTag(value: string): string {
  if (value === "django") return "Django";
  if (value === "fastapi") return "FastAPI";
  if (value === "flask") return "Flask";
  return value;
}
