import Fastify, { type FastifyInstance } from "fastify";
import { authContextPlugin, type AuthMode } from "./plugins/auth-context.js";
import { registerOrgRoutes } from "./modules/orgs/routes.js";
import { registerProjectRoutes } from "./modules/projects/routes.js";
import { registerCheckRunRoutes } from "./modules/check-runs/routes.js";
import { registerConfigValidationRoutes } from "./modules/config-validation/routes.js";
import { registerAuthRoutes } from "./modules/auth/routes.js";
import { registerSlackRoutes } from "./modules/slack/routes.js";
import { createDefaultStore, type CheckRunStore } from "./lib/store.js";
import { toErrorResponse } from "./lib/errors.js";
import { assertProductionAuthSafety, assertProductionEnv } from "./lib/ops.js";
import { betaOpenApiContract } from "./lib/openapi.js";
import { closeRateLimiter } from "./lib/rate-limit.js";

export async function createApp(
  options: { store?: CheckRunStore; authMode?: AuthMode } = {},
): Promise<FastifyInstance> {
  assertProductionAuthSafety(options.authMode);
  assertProductionEnv();
  const app = Fastify({
    logger: false,
    genReqId: (request) =>
      String(request.headers["x-request-id"] ?? crypto.randomUUID()),
  });
  const store = options.store ?? createDefaultStore();

  app.setErrorHandler((error, request, reply) => {
    const statusCode = "statusCode" in error ? Number(error.statusCode) : 500;
    void reply.status(statusCode >= 400 ? statusCode : 500).send(
      toErrorResponse({
        code: statusCode === 400 ? "BAD_REQUEST" : "INTERNAL_ERROR",
        message: error.message,
        requestId: request.id,
      }),
    );
  });

  app.addHook("onRequest", async (request, reply) => {
    void reply.header("x-request-id", request.id);
  });

  await authContextPlugin(app, { store, authMode: options.authMode });

  app.get("/health", async () => ({ ok: true, service: "api" }));
  app.get("/ready", async (_request, reply) => {
    try {
      return {
        ok: true,
        dependencies: await store.readiness?.(),
      };
    } catch (error) {
      return reply.status(503).send({
        ok: false,
        dependencies: { persistence: "unavailable" },
        error: error instanceof Error ? error.message : "readiness failed",
      });
    }
  });
  app.get("/openapi.json", async () => betaOpenApiContract);

  await registerAuthRoutes(app, store);
  await registerOrgRoutes(app, store);
  await registerProjectRoutes(app, store);
  await registerCheckRunRoutes(app, store);
  await registerSlackRoutes(app, store);
  await registerConfigValidationRoutes(app);

  app.addHook("onClose", async () => {
    await store.close?.();
    await closeRateLimiter();
  });

  return app;
}
