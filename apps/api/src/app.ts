import Fastify, { type FastifyInstance } from "fastify";
import { authContextPlugin, type AuthMode } from "./plugins/auth-context.js";
import { registerOrgRoutes } from "./modules/orgs/routes.js";
import { registerProjectRoutes } from "./modules/projects/routes.js";
import { registerCheckRunRoutes } from "./modules/check-runs/routes.js";
import { registerConfigValidationRoutes } from "./modules/config-validation/routes.js";
import { registerAuthRoutes } from "./modules/auth/routes.js";
import { createDefaultStore, type CheckRunStore } from "./lib/store.js";
import { toErrorResponse } from "./lib/errors.js";
import { assertProductionAuthSafety, assertProductionEnv } from "./lib/ops.js";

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
  app.get("/openapi.json", async () => ({
    openapi: "3.1.0",
    info: { title: "DevDoctor API", version: "0.1.0" },
    paths: {
      "/health": { get: { summary: "API liveness" } },
      "/ready": { get: { summary: "API readiness and persistence status" } },
      "/v1/auth/whoami": { get: { summary: "Current authenticated actor" } },
      "/v1/auth/beta-login": {
        post: { summary: "Controlled beta invite login" },
      },
      "/v1/auth/logout": { post: { summary: "Revoke current CLI session" } },
      "/v1/orgs": {
        get: { summary: "List organizations visible to the actor" },
        post: { summary: "Create an organization" },
      },
      "/v1/orgs/{orgId}/dashboard": {
        get: { summary: "Aggregate organization setup health" },
      },
      "/v1/orgs/{orgId}/projects": {
        get: { summary: "List projects in an organization" },
        post: { summary: "Create a project" },
      },
      "/v1/orgs/{orgId}/projects/{projectId}": {
        get: { summary: "Get project metadata" },
      },
      "/v1/orgs/{orgId}/projects/{projectId}/check-runs": {
        get: { summary: "List sanitized check runs" },
        post: { summary: "Upload a sanitized check run" },
      },
      "/v1/orgs/{orgId}/projects/{projectId}/check-runs/{runId}": {
        get: { summary: "Get one sanitized check run" },
      },
      "/v1/orgs/{orgId}/projects/{projectId}/health": {
        get: { summary: "Project health summary" },
      },
      "/v1/orgs/{orgId}/projects/{projectId}/top-failures": {
        get: { summary: "Project top recurring failures" },
      },
      "/v1/orgs/{orgId}/projects/{projectId}/tokens": {
        get: { summary: "List project tokens without plaintext values" },
        post: { summary: "Create a scoped project token" },
      },
      "/v1/orgs/{orgId}/projects/{projectId}/tokens/{tokenId}": {
        delete: { summary: "Revoke a project token" },
      },
    },
  }));

  await registerAuthRoutes(app, store);
  await registerOrgRoutes(app, store);
  await registerProjectRoutes(app, store);
  await registerCheckRunRoutes(app, store);
  await registerConfigValidationRoutes(app);

  app.addHook("onClose", async () => {
    await store.close?.();
  });

  return app;
}
