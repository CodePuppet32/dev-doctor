import { assertTokenHashSecretSafety } from "./token-security.js";
import {
  assertRateLimitStartupSafety,
  currentRateLimitBackend,
} from "./rate-limit.js";

export function startupInfo(service: string): Record<string, unknown> {
  const authMode = process.env.DEVDOCTOR_AUTH_MODE ?? "disabled";
  return {
    service,
    environment: process.env.NODE_ENV ?? "development",
    authMode,
    databaseConfigured: Boolean(process.env.DATABASE_URL),
    redisConfigured: Boolean(process.env.REDIS_URL),
    rateLimitBackend: currentRateLimitBackend(),
    webUrl: process.env.DEVDOCTOR_WEB_URL ?? "http://localhost:3000",
    apiUrl: process.env.DEVDOCTOR_API_URL ?? "http://localhost:4000",
    developmentAuthWarning:
      authMode === "development"
        ? "development auth is enabled; do not use this as a production default"
        : undefined,
  };
}

export function assertProductionAuthSafety(authMode?: string): void {
  const mode = authMode ?? process.env.DEVDOCTOR_AUTH_MODE ?? "disabled";
  if (
    process.env.NODE_ENV === "production" &&
    mode === "development" &&
    process.env.DEVDOCTOR_ALLOW_DEVELOPMENT_AUTH_IN_PRODUCTION !== "1"
  ) {
    throw new Error(
      "Refusing to start with DEVDOCTOR_AUTH_MODE=development in production. Set DEVDOCTOR_ALLOW_DEVELOPMENT_AUTH_IN_PRODUCTION=1 only for an explicitly isolated beta environment.",
    );
  }
}

export function assertProductionEnv(): void {
  assertTokenHashSecretSafety();
  assertRateLimitStartupSafety();
  if (process.env.NODE_ENV !== "production") {
    return;
  }
  const required = [
    "DATABASE_URL",
    "DEVDOCTOR_AUTH_MODE",
    "DEVDOCTOR_WEB_URL",
    "DEVDOCTOR_API_URL",
    "TOKEN_HASH_SECRET",
  ];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(
      `Missing required production environment variables: ${missing.join(", ")}`,
    );
  }
}

export const defaultRetentionDays = Number(
  process.env.DEVDOCTOR_CHECK_RUN_RETENTION_DAYS ?? 90,
);
