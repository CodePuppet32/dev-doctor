export function startupInfo(service: string): Record<string, unknown> {
  const authMode = process.env.DEVDOCTOR_AUTH_MODE ?? "disabled";
  return {
    service,
    environment: process.env.NODE_ENV ?? "development",
    authMode,
    databaseConfigured: Boolean(process.env.DATABASE_URL),
    redisConfigured: Boolean(process.env.REDIS_URL),
    webUrl: process.env.DEVDOCTOR_WEB_URL ?? "http://localhost:3000",
    apiUrl: process.env.DEVDOCTOR_API_URL ?? "http://localhost:4000",
    developmentAuthWarning:
      authMode === "development"
        ? "development auth is enabled; do not use this as a production default"
        : undefined,
  };
}

export const defaultRetentionDays = Number(
  process.env.DEVDOCTOR_CHECK_RUN_RETENTION_DAYS ?? 90,
);

