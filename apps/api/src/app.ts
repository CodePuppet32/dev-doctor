import Fastify, { type FastifyInstance } from "fastify";
import { authContextPlugin, type AuthMode } from "./plugins/auth-context.js";
import { registerOrgRoutes } from "./modules/orgs/routes.js";
import { registerProjectRoutes } from "./modules/projects/routes.js";
import { registerCheckRunRoutes } from "./modules/check-runs/routes.js";
import { registerConfigValidationRoutes } from "./modules/config-validation/routes.js";
import { registerAuthRoutes } from "./modules/auth/routes.js";
import { registerSlackRoutes } from "./modules/slack/routes.js";
import { createDefaultStore, type CheckRunStore } from "./lib/store.js";
import { toSafeErrorResponse } from "./lib/errors.js";
import { assertProductionAuthSafety, assertProductionEnv } from "./lib/ops.js";
import { betaOpenApiContract } from "./lib/openapi.js";
import { closeRateLimiter } from "./lib/rate-limit.js";
import { sendOperationalAlert } from "./lib/alerts.js";
import {
  incrementMetric,
  isMetricsRequestAllowed,
  observeRequestMetric,
  renderPrometheusMetrics,
  routeGroupFromUrl,
} from "./lib/metrics.js";

declare module "fastify" {
  interface FastifyRequest {
    metricsStartedAt?: number;
  }
}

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
    const safe = toSafeErrorResponse(error, request.id);
    void reply.status(safe.statusCode).send(safe.body);
  });

  app.addHook("onRequest", async (request, reply) => {
    request.metricsStartedAt = performance.now();
    void reply.header("x-request-id", request.id);
  });

  app.addHook("onResponse", async (request, reply) => {
    observeRequestMetric({
      routeGroup: routeGroupFromUrl(request.url),
      method: request.method,
      statusCode: reply.statusCode,
      durationMs: performance.now() - (request.metricsStartedAt ?? 0),
    });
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
      incrementMetric("devdoctor_database_readiness_failures_total");
      await sendOperationalAlert({
        event: "db_readiness_failure",
        severity: "critical",
        source: "api.ready",
        message: "Database readiness failed.",
        metadata: {
          error: error instanceof Error ? error.message : String(error),
        },
      });
      return reply.status(503).send({
        ok: false,
        dependencies: { persistence: "unavailable" },
        error: "Service is not ready.",
      });
    }
  });
  app.get("/openapi.json", async () => betaOpenApiContract);
  app.get("/metrics", async (request, reply) => {
    if (
      !isMetricsRequestAllowed({
        authorization: request.headers.authorization,
        nodeEnv: process.env.NODE_ENV,
        hostedBeta: process.env.DEVDOCTOR_HOSTED_BETA,
        token: process.env.DEVDOCTOR_METRICS_TOKEN,
        allowUnauthenticated:
          process.env.DEVDOCTOR_METRICS_ALLOW_UNAUTHENTICATED,
      })
    ) {
      incrementMetric("devdoctor_metrics_access_denied_total");
      return reply.status(404).send({ error: "not found" });
    }
    return reply
      .type("text/plain; version=0.0.4; charset=utf-8")
      .send(renderPrometheusMetrics());
  });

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
