import { redactErrorMessage } from "./errors.js";

export type AlertSeverity = "info" | "warning" | "critical";

export interface OperationalAlert {
  event: string;
  severity: AlertSeverity;
  source: string;
  message: string;
  metadata?: Record<string, unknown>;
}

const severityRank: Record<AlertSeverity, number> = {
  info: 0,
  warning: 1,
  critical: 2,
};
const eventCounters = new Map<
  string,
  { count: number; windowStartedAt: number }
>();

export async function sendOperationalAlert(
  alert: OperationalAlert,
): Promise<boolean> {
  const config = alertConfig();
  if (!config.enabled) {
    return false;
  }
  if (severityRank[alert.severity] < severityRank[config.minSeverity]) {
    return false;
  }
  if (!config.webhookUrl) {
    console.warn(
      "DevDoctor alerts enabled but DEVDOCTOR_ALERT_WEBHOOK_URL is not set.",
    );
    return false;
  }
  const payload = buildAlertPayload(alert);
  try {
    const response = await fetch(config.webhookUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      console.warn(
        `DevDoctor alert webhook returned HTTP ${response.status}. event=${payload.event}`,
      );
      return false;
    }
    return true;
  } catch (error) {
    console.warn(
      `DevDoctor alert webhook failed. event=${payload.event} error=${redactErrorMessage(
        error instanceof Error ? error.message : String(error),
      )}`,
    );
    return false;
  }
}

export function buildAlertPayload(alert: OperationalAlert) {
  return {
    service: "devdoctor",
    event: sanitizeIdentifier(alert.event),
    severity: alert.severity,
    source: sanitizeIdentifier(alert.source),
    message: redactErrorMessage(alert.message),
    metadata: redactMetadata(alert.metadata ?? {}),
    createdAt: new Date().toISOString(),
  };
}

export async function recordAlertableEvent(
  alert: OperationalAlert,
  options: { threshold?: number; windowMs?: number } = {},
): Promise<boolean> {
  const threshold =
    options.threshold ?? Number(process.env.DEVDOCTOR_ALERTS_THRESHOLD ?? "10");
  const windowMs = options.windowMs ?? 60_000;
  const key = `${alert.source}:${alert.event}`;
  const now = Date.now();
  const current = eventCounters.get(key);
  const next =
    !current || current.windowStartedAt + windowMs <= now
      ? { count: 1, windowStartedAt: now }
      : { count: current.count + 1, windowStartedAt: current.windowStartedAt };
  eventCounters.set(key, next);
  if (next.count < threshold) {
    return false;
  }
  eventCounters.set(key, { count: 0, windowStartedAt: now });
  return sendOperationalAlert({
    ...alert,
    message: `${alert.message} Threshold ${threshold} reached in ${Math.round(
      windowMs / 1000,
    )} seconds.`,
    metadata: { ...(alert.metadata ?? {}), threshold },
  });
}

export function resetAlertCountersForTests(): void {
  eventCounters.clear();
}

function alertConfig(): {
  enabled: boolean;
  webhookUrl?: string;
  minSeverity: AlertSeverity;
} {
  return {
    enabled: process.env.DEVDOCTOR_ALERTS_ENABLED === "true",
    webhookUrl: process.env.DEVDOCTOR_ALERT_WEBHOOK_URL,
    minSeverity: parseSeverity(
      process.env.DEVDOCTOR_ALERTS_MIN_SEVERITY ?? "warning",
    ),
  };
}

function parseSeverity(value: string): AlertSeverity {
  return value === "info" || value === "critical" ? value : "warning";
}

function sanitizeIdentifier(value: string): string {
  return value.replace(/[^a-zA-Z0-9:_./-]/g, "_").slice(0, 100);
}

function redactMetadata(
  value: Record<string, unknown>,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      sanitizeIdentifier(key),
      redactValue(key, item),
    ]),
  );
}

function redactValue(key: string, value: unknown): unknown {
  if (
    /token|secret|password|passwd|dsn|database_url|redis_url|api_key/i.test(key)
  ) {
    return "[redacted]";
  }
  if (typeof value === "string") {
    return redactErrorMessage(value);
  }
  if (
    typeof value === "number" ||
    typeof value === "boolean" ||
    value === null
  ) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.slice(0, 10).map((item) => redactValue(key, item));
  }
  if (value && typeof value === "object") {
    return redactMetadata(value as Record<string, unknown>);
  }
  return String(value);
}
