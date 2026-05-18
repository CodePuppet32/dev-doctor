export interface DbPluginOptions {
  databaseUrl: string;
}

// Placeholder for a Prisma client plugin. Route tests use an in-memory store so
// the API contract can be exercised without requiring a local PostgreSQL boot.
export function dbPluginConfig(): DbPluginOptions {
  return {
    databaseUrl: process.env.DATABASE_URL ?? "",
  };
}
