import type { FastifyInstance } from "fastify";
import type { CheckRunStore } from "../../lib/store.js";
import {
  generateSlackDigestContent,
  type DigestProject,
} from "../../lib/slack-digest.js";
import { toErrorResponse } from "../../lib/errors.js";
import {
  canReadOrg,
  canSendSlackDigest,
  requireAuthenticated,
} from "../../lib/authz.js";
import { enforceRateLimit } from "../../lib/rate-limit.js";
import { incrementMetric } from "../../lib/metrics.js";
import { sendOperationalAlert } from "../../lib/alerts.js";

export async function registerSlackRoutes(
  app: FastifyInstance,
  store: CheckRunStore,
): Promise<void> {
  app.get<{ Params: { orgId: string } }>(
    "/v1/orgs/:orgId/slack/digest/preview",
    async (request, reply) => {
      if (!requireAuthenticated(request, reply)) {
        return;
      }
      if (!canReadOrg(request.authContext, request.params.orgId)) {
        return forbidden(request, reply);
      }
      const digest = await buildSlackDigest(store, request.params.orgId);
      if (!digest) {
        incrementMetric("devdoctor_slack_digest_preview_total", {
          result: "org_not_found",
        });
        return reply.status(404).send(
          toErrorResponse({
            code: "ORG_NOT_FOUND",
            message: "Organization was not found or you do not have access.",
            requestId: request.id,
          }),
        );
      }
      incrementMetric("devdoctor_slack_digest_preview_total", {
        result: "success",
      });
      return {
        digest,
        delivery: publicSlackDeliveryState(slackDeliveryState()),
      };
    },
  );

  app.post<{ Params: { orgId: string } }>(
    "/v1/orgs/:orgId/slack/digest/send",
    async (request, reply) => {
      if (!requireAuthenticated(request, reply)) {
        return;
      }
      if (!canSendSlackDigest(request.authContext, request.params.orgId)) {
        return forbidden(request, reply);
      }
      if (
        !(await enforceRateLimit(request, reply, {
          bucket: "slack-digest-send",
          key: `${request.params.orgId}:${request.authContext.actor_id}`,
          limit: 10,
          windowMs: 60_000,
        }))
      ) {
        return;
      }
      const delivery = slackDeliveryState();
      if (!delivery.enabled) {
        incrementMetric("devdoctor_slack_digest_send_total", {
          result: "disabled",
          mode: "disabled",
        });
        return reply.status(409).send(
          toErrorResponse({
            code: "SLACK_DELIVERY_DISABLED",
            message:
              "Slack digest delivery is disabled. Enable it explicitly before sending.",
            requestId: request.id,
          }),
        );
      }
      const digest = await buildSlackDigest(store, request.params.orgId);
      if (!digest) {
        incrementMetric("devdoctor_slack_digest_send_total", {
          result: "org_not_found",
          mode: delivery.mode,
        });
        return reply.status(404).send(
          toErrorResponse({
            code: "ORG_NOT_FOUND",
            message: "Organization was not found or you do not have access.",
            requestId: request.id,
          }),
        );
      }

      let sendResult: { mode: "mock" | "webhook"; status: number };
      try {
        sendResult = await sendSlackDigest(digest, delivery);
      } catch (error) {
        incrementMetric("devdoctor_slack_digest_send_total", {
          result: "failure",
          mode: delivery.mode,
        });
        await sendOperationalAlert({
          event: "slack_digest_send_failure",
          severity: "warning",
          source: "api.slack_digest",
          message: "Slack digest delivery failed.",
          metadata: {
            mode: delivery.mode,
            error: error instanceof Error ? error.message : String(error),
          },
        });
        throw error;
      }
      incrementMetric("devdoctor_slack_digest_send_total", {
        result: "success",
        mode: sendResult.mode,
      });
      await store.createAuditLog({
        orgId: request.params.orgId,
        actorUserId:
          request.authContext.actor_type === "user"
            ? request.authContext.actor_id
            : null,
        actorType: request.authContext.actor_type,
        actorId: request.authContext.actor_id,
        authMethod: request.authContext.auth_method,
        action: "slack_digest.sent",
        targetType: "slack_digest",
        metadata: {
          mode: sendResult.mode,
          status: sendResult.status,
          blockCount: digest.blocks.length,
        },
        requestId: request.id,
      });
      return { ok: true, delivery: sendResult };
    },
  );
}

async function buildSlackDigest(store: CheckRunStore, orgId: string) {
  const org = await store.getOrganization(orgId);
  if (!org) {
    return null;
  }
  const dashboard = await store.orgDashboard(orgId);
  if (!dashboard) {
    return null;
  }
  const projects = await projectDigestItems(store, orgId);
  return generateSlackDigestContent({
    orgName: org.name,
    dashboardUrl: `${webUrl()}/orgs/${orgId}`,
    averageHealth: dashboard.averageSetupHealth,
    totalProjects: dashboard.totalProjects,
    projectsWithRecentFailures: dashboard.projectsWithRecentFailures,
    topFailures: dashboard.topFailures.map((failure) => ({
      checkId: failure.checkId,
      message: failure.recommendation,
      count: failure.count,
    })),
    projects,
  });
}

async function projectDigestItems(
  store: CheckRunStore,
  orgId: string,
): Promise<DigestProject[]> {
  const projects = await store.listProjects(orgId);
  return Promise.all(
    projects.slice(0, 10).map(async (project) => {
      const health = await store.projectHealth(orgId, project.id);
      return {
        name: project.name,
        healthScore: health?.score ?? null,
        status: health?.status ?? "unknown",
        dashboardUrl: `${webUrl()}/orgs/${orgId}/projects/${project.id}`,
        trend: trendFromHealth(health?.status),
      };
    }),
  );
}

function trendFromHealth(
  status: "healthy" | "warning" | "failing" | "unknown" | undefined,
): "improving" | "worsening" | "stable" {
  if (status === "healthy") {
    return "improving";
  }
  if (status === "warning" || status === "failing") {
    return "worsening";
  }
  return "stable";
}

function slackDeliveryState():
  | { enabled: false; mode: "disabled" }
  | {
      enabled: true;
      mode: "webhook" | "mock";
      webhookUrl?: string;
    } {
  if (process.env.DEVDOCTOR_SLACK_MOCK_SEND === "true") {
    return { enabled: true, mode: "mock" };
  }
  if (
    process.env.DEVDOCTOR_SLACK_DELIVERY_ENABLED !== "true" ||
    !process.env.DEVDOCTOR_SLACK_WEBHOOK_URL
  ) {
    return { enabled: false, mode: "disabled" };
  }
  return {
    enabled: true,
    mode: "webhook",
    webhookUrl: process.env.DEVDOCTOR_SLACK_WEBHOOK_URL,
  };
}

function publicSlackDeliveryState(
  delivery: ReturnType<typeof slackDeliveryState>,
) {
  return {
    enabled: delivery.enabled,
    mode: delivery.mode,
  };
}

async function sendSlackDigest(
  digest: { text: string; blocks: Array<Record<string, unknown>> },
  delivery: ReturnType<typeof slackDeliveryState>,
): Promise<{ mode: "mock" | "webhook"; status: number }> {
  if (!delivery.enabled) {
    throw new Error("Slack delivery is disabled");
  }
  if (delivery.mode === "mock") {
    return { mode: "mock", status: 200 };
  }
  const response = await fetch(delivery.webhookUrl!, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(digest),
  });
  if (!response.ok) {
    throw new Error(`Slack webhook returned HTTP ${response.status}`);
  }
  return { mode: "webhook", status: response.status };
}

function forbidden(
  request: { id: string },
  reply: { status(statusCode: number): { send(payload: unknown): unknown } },
) {
  return reply.status(403).send(
    toErrorResponse({
      code: "FORBIDDEN",
      message: "You do not have access to this resource.",
      requestId: request.id,
    }),
  );
}

function webUrl(): string {
  return (process.env.DEVDOCTOR_WEB_URL ?? "http://localhost:3000").replace(
    /\/$/,
    "",
  );
}
