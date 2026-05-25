type Labels = Record<string, string | number | boolean | null | undefined>;

interface MetricSample {
  name: string;
  labels: Record<string, string>;
  value: number;
}

const counters = new Map<string, MetricSample>();
const safeLabelValue = /^[a-zA-Z0-9:_./-]{1,80}$/;

export function incrementMetric(
  name: string,
  labels: Labels = {},
  amount = 1,
): void {
  const sample = metricSample(name, labels);
  const existing = counters.get(sampleKey(sample.name, sample.labels));
  if (existing) {
    existing.value += amount;
    return;
  }
  sample.value = amount;
  counters.set(sampleKey(sample.name, sample.labels), sample);
}

export function observeRequestMetric(input: {
  routeGroup: string;
  method: string;
  statusCode: number;
  durationMs: number;
}): void {
  const labels = {
    route_group: input.routeGroup,
    method: input.method.toUpperCase(),
    status_class: `${Math.floor(input.statusCode / 100)}xx`,
  };
  incrementMetric("devdoctor_api_requests_total", labels);
  incrementMetric(
    "devdoctor_api_request_duration_ms_sum",
    labels,
    Math.max(0, Math.round(input.durationMs)),
  );
  incrementMetric("devdoctor_api_request_duration_ms_count", labels);
}

export function renderPrometheusMetrics(): string {
  return Array.from(counters.values())
    .sort((left, right) =>
      sampleKey(left.name, left.labels).localeCompare(
        sampleKey(right.name, right.labels),
      ),
    )
    .map((sample) => {
      const labels = Object.entries(sample.labels)
        .map(([key, value]) => `${key}="${value}"`)
        .join(",");
      return `${sample.name}${labels ? `{${labels}}` : ""} ${sample.value}`;
    })
    .join("\n")
    .concat("\n");
}

export function resetMetricsForTests(): void {
  counters.clear();
}

export function isMetricsRequestAllowed(input: {
  authorization?: string;
  nodeEnv?: string;
  hostedBeta?: string;
  token?: string;
  allowUnauthenticated?: string;
}): boolean {
  const hosted = input.nodeEnv === "production" || input.hostedBeta === "true";
  if (!hosted) {
    return true;
  }
  if (input.allowUnauthenticated === "1") {
    return true;
  }
  if (!input.token) {
    return false;
  }
  return input.authorization === `Bearer ${input.token}`;
}

export function routeGroupFromUrl(url: string): string {
  const path = url.split("?")[0] ?? url;
  if (path === "/health") return "health";
  if (path === "/ready") return "ready";
  if (path === "/metrics") return "metrics";
  if (path === "/openapi.json") return "openapi";
  if (path.startsWith("/v1/auth/")) return "auth";
  if (path.includes("/check-runs")) return "check_runs";
  if (path.includes("/slack/digest")) return "slack_digest";
  if (path.includes("/tokens")) return "project_tokens";
  if (path.includes("/audit-logs")) return "audit_logs";
  if (path.includes("/projects")) return "projects";
  if (path.startsWith("/v1/orgs")) return "orgs";
  return "other";
}

function metricSample(name: string, labels: Labels): MetricSample {
  return {
    name: sanitizeMetricName(name),
    labels: Object.fromEntries(
      Object.entries(labels)
        .map(([key, value]) => [
          sanitizeLabelName(key),
          sanitizeLabelValue(value),
        ])
        .filter((entry): entry is [string, string] => entry[1] !== ""),
    ),
    value: 0,
  };
}

function sampleKey(name: string, labels: Record<string, string>): string {
  return `${name}:${JSON.stringify(Object.entries(labels).sort())}`;
}

function sanitizeMetricName(value: string): string {
  return value.replace(/[^a-zA-Z0-9_:]/g, "_").slice(0, 120);
}

function sanitizeLabelName(value: string): string {
  return value.replace(/[^a-zA-Z0-9_]/g, "_").slice(0, 80);
}

function sanitizeLabelValue(value: Labels[string]): string {
  if (value === null || value === undefined) {
    return "";
  }
  const raw = String(value);
  return safeLabelValue.test(raw) ? raw : "redacted";
}
