import type { FastifyPluginAsync } from "fastify";
import {
  anonymousAuthContext,
  developmentAuthContext,
  type AuthContext,
  type Role,
} from "../lib/authz.js";
import type { CheckRunStore } from "../lib/store.js";
import { hashToken } from "../lib/token-security.js";
import { toErrorResponse } from "../lib/errors.js";
import { enforceRateLimit } from "../lib/rate-limit.js";
import { incrementMetric } from "../lib/metrics.js";
import { recordAlertableEvent } from "../lib/alerts.js";

declare module "fastify" {
  interface FastifyRequest {
    authContext: AuthContext;
  }
}

export type AuthMode = "disabled" | "development";

export interface AuthContextPluginOptions {
  store: CheckRunStore;
  authMode?: AuthMode;
}

export const authContextPlugin: FastifyPluginAsync<
  AuthContextPluginOptions
> = async (app, options) => {
  const authMode = resolveAuthMode(options.authMode);

  app.addHook("preHandler", async (request, reply) => {
    const bearer = bearerToken(request.headers.authorization);
    if (!bearer) {
      request.authContext =
        authMode === "development"
          ? developmentAuthContext(request.id)
          : anonymousAuthContext(request.id);
      if (
        authMode === "development" &&
        process.env.DEVDOCTOR_AUDIT_DEVELOPMENT_AUTH_ORG_ID
      ) {
        await options.store.createAuditLog({
          orgId: process.env.DEVDOCTOR_AUDIT_DEVELOPMENT_AUTH_ORG_ID,
          actorType: "development",
          actorId: "dev-user",
          authMethod: "development",
          action: "development_auth.used",
          targetType: "auth",
          metadata: {},
          requestId: request.id,
        });
      }
      return;
    }

    const tokenHash = hashToken(bearer);
    const projectToken = await options.store.findProjectTokenByHash(tokenHash);
    if (projectToken) {
      if (projectToken.revoked_at || isExpired(projectToken.expires_at)) {
        incrementMetric("devdoctor_project_token_validations_total", {
          result: projectToken.revoked_at ? "revoked" : "expired",
        });
        incrementMetric("devdoctor_auth_failures_total", {
          reason: projectToken.revoked_at ? "revoked_token" : "expired_token",
        });
        await auditAuthFailure(options.store, {
          orgId: projectToken.org_id,
          projectId: projectToken.project_id,
          actorType: "project_token",
          actorId: projectToken.id,
          authMethod: "project_token",
          reason: projectToken.revoked_at ? "revoked" : "expired",
          requestId: request.id,
        });
        await options.store.createAuditLog({
          orgId: projectToken.org_id,
          projectId: projectToken.project_id,
          actorType: "project_token",
          actorId: projectToken.id,
          authMethod: "project_token",
          action: "project_token.failed_auth",
          targetType: "project_token",
          targetId: projectToken.id,
          metadata: {
            reason: projectToken.revoked_at ? "revoked" : "expired",
            tokenPrefix: projectToken.prefix,
          },
          requestId: request.id,
        });
        void reply.status(401).send(
          toErrorResponse({
            code: "UNAUTHORIZED",
            message: "Authentication is required.",
            requestId: request.id,
          }),
        );
        return;
      }
      await options.store.recordProjectTokenUse(projectToken.id);
      incrementMetric("devdoctor_project_token_validations_total", {
        result: "accepted",
      });
      request.authContext = {
        actor_type: "project_token",
        actor_id: projectToken.id,
        org_id: projectToken.org_id,
        project_id: projectToken.project_id,
        scopes: projectToken.scopes,
        request_id: request.id,
        auth_method: "project_token",
        memberships: [],
        token_id: projectToken.id,
        token_prefix: projectToken.prefix,
      };
      return;
    }

    const session = await options.store.findCliSessionByHash(tokenHash);
    if (session) {
      if (session.revoked_at || isExpired(session.expires_at)) {
        void reply.status(401).send(
          toErrorResponse({
            code: "UNAUTHORIZED",
            message: "Authentication is required.",
            requestId: request.id,
          }),
        );
        return;
      }
      const user = await options.store.getUser(session.user_id);
      if (!user) {
        void reply.status(401).send(
          toErrorResponse({
            code: "UNAUTHORIZED",
            message: "Authentication is required.",
            requestId: request.id,
          }),
        );
        return;
      }
      const memberships = await options.store.listUserMemberships(user.id);
      await options.store.recordCliSessionUse(session.id);
      request.authContext = {
        actor_type: "user",
        actor_id: user.id,
        scopes: session.scopes,
        request_id: request.id,
        auth_method: "cli_session",
        memberships: memberships.map((membership) => ({
          org_id: membership.org_id,
          role: membership.role as Role,
        })),
        token_id: session.id,
        token_prefix: session.prefix,
      };
      return;
    }

    if (
      !(await enforceRateLimit(request, reply, {
        bucket: "auth-token-failure",
        limit: 60,
        windowMs: 60_000,
      }))
    ) {
      return;
    }
    incrementMetric("devdoctor_auth_failures_total", {
      reason: "unknown_token",
    });
    void recordAlertableEvent({
      event: "auth_failure_spike",
      severity: "warning",
      source: "api.auth",
      message:
        "Unknown-token authentication failures reached the alert threshold.",
      metadata: { reason: "unknown_token" },
    });
    void reply.status(401).send(
      toErrorResponse({
        code: "UNAUTHORIZED",
        message: "Authentication is required.",
        requestId: request.id,
      }),
    );
  });
};

function bearerToken(value: string | undefined): string | null {
  if (!value) {
    return null;
  }
  const [scheme, token] = value.split(/\s+/, 2);
  if (!scheme || scheme.toLowerCase() !== "bearer" || !token) {
    return null;
  }
  return token.trim();
}

function isExpired(value: string | null | undefined): boolean {
  return Boolean(value && Date.parse(value) <= Date.now());
}

function resolveAuthMode(option: AuthMode | undefined): AuthMode {
  const mode = option ?? process.env.DEVDOCTOR_AUTH_MODE;
  if (
    mode === "development" &&
    process.env.NODE_ENV === "production" &&
    process.env.DEVDOCTOR_ALLOW_DEVELOPMENT_AUTH_IN_PRODUCTION !== "1"
  ) {
    return "disabled";
  }
  return mode === "development" ? "development" : "disabled";
}

async function auditAuthFailure(
  store: CheckRunStore,
  input: {
    orgId: string;
    projectId?: string | null;
    actorType: string;
    actorId?: string | null;
    authMethod?: string | null;
    reason: string;
    requestId?: string | null;
  },
): Promise<void> {
  await store.createAuditLog({
    orgId: input.orgId,
    projectId: input.projectId,
    actorType: input.actorType,
    actorId: input.actorId,
    authMethod: input.authMethod,
    action: "auth.failure",
    targetType: "auth",
    metadata: { reason: input.reason },
    requestId: input.requestId,
  });
}
