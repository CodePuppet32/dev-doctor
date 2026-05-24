import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { CheckRunStore } from "../../lib/store.js";
import { toErrorResponse } from "../../lib/errors.js";
import {
  canManageProjectTokens,
  canManageProjects,
  canReadProject,
  projectTokenScopes,
  requireAuthenticated,
} from "../../lib/authz.js";
import { enforceRateLimit } from "../../lib/rate-limit.js";
import {
  generateProjectToken,
  hashToken,
  tokenLastFour,
  tokenPrefix,
} from "../../lib/token-security.js";

const createProjectSchema = z.object({
  name: z.string().min(1),
  slug: z
    .string()
    .min(1)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
});

const createProjectTokenSchema = z.object({
  name: z.string().min(1).max(120),
  scopes: z.array(z.enum(projectTokenScopes)).default(["check_run:write"]),
  expiresAt: z.string().datetime().nullable().optional(),
});

export async function registerProjectRoutes(
  app: FastifyInstance,
  store: CheckRunStore,
): Promise<void> {
  app.get<{ Params: { orgId: string } }>(
    "/v1/orgs/:orgId/projects",
    async (request, reply) => {
      if (!requireAuthenticated(request, reply)) {
        return;
      }
      if (!canReadProject(request.authContext, request.params.orgId, "*")) {
        return reply.status(403).send(
          toErrorResponse({
            code: "FORBIDDEN",
            message: "You do not have access to this resource.",
            requestId: request.id,
          }),
        );
      }
      return { projects: await store.listProjects(request.params.orgId) };
    },
  );

  app.post<{ Params: { orgId: string } }>(
    "/v1/orgs/:orgId/projects",
    async (request, reply) => {
      if (!requireAuthenticated(request, reply)) {
        return;
      }
      if (!canManageProjects(request.authContext, request.params.orgId)) {
        await store.createAuditLog({
          orgId: request.params.orgId,
          actorUserId:
            request.authContext.actor_type === "user"
              ? request.authContext.actor_id
              : null,
          actorType: request.authContext.actor_type,
          actorId: request.authContext.actor_id,
          authMethod: request.authContext.auth_method,
          action: "access.forbidden",
          targetType: "project",
          metadata: { reason: "missing_projects_manage" },
          requestId: request.id,
        });
        return reply.status(403).send(
          toErrorResponse({
            code: "FORBIDDEN",
            message: "You do not have access to this resource.",
            requestId: request.id,
          }),
        );
      }
      const body = createProjectSchema.parse(request.body);
      const project = await store.createProject(request.params.orgId, {
        name: body.name,
        slug: body.slug ?? body.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      });
      if (!project) {
        return reply.status(404).send(
          toErrorResponse({
            code: "ORG_NOT_FOUND",
            message: "Organization was not found or you do not have access.",
            requestId: request.id,
          }),
        );
      }
      await store.createAuditLog({
        orgId: request.params.orgId,
        projectId: project.id,
        actorUserId:
          request.authContext.actor_type === "user"
            ? request.authContext.actor_id
            : null,
        actorType: request.authContext.actor_type,
        actorId: request.authContext.actor_id,
        authMethod: request.authContext.auth_method,
        action: "project.created",
        targetType: "project",
        targetId: project.id,
        metadata: { slug: project.slug },
        requestId: request.id,
      });
      return reply.status(201).send({ project });
    },
  );

  app.get<{ Params: { orgId: string; projectId: string } }>(
    "/v1/orgs/:orgId/projects/:projectId",
    async (request, reply) => {
      if (!requireAuthenticated(request, reply)) {
        return;
      }
      if (
        !canReadProject(
          request.authContext,
          request.params.orgId,
          request.params.projectId,
        )
      ) {
        return reply.status(403).send(
          toErrorResponse({
            code: "FORBIDDEN",
            message: "You do not have access to this resource.",
            requestId: request.id,
          }),
        );
      }
      const project = await store.getProject(
        request.params.orgId,
        request.params.projectId,
      );
      if (!project) {
        return reply.status(404).send(
          toErrorResponse({
            code: "PROJECT_NOT_FOUND",
            message: "Project was not found or you do not have access.",
            requestId: request.id,
          }),
        );
      }
      return { project };
    },
  );

  app.post<{ Params: { orgId: string; projectId: string } }>(
    "/v1/orgs/:orgId/projects/:projectId/tokens",
    async (request, reply) => {
      if (!requireAuthenticated(request, reply)) {
        return;
      }
      if (
        !canManageProjectTokens(
          request.authContext,
          request.params.orgId,
          request.params.projectId,
        )
      ) {
        await auditForbiddenProjectTokenManage(store, request);
        return reply.status(403).send(
          toErrorResponse({
            code: "FORBIDDEN",
            message: "You do not have access to this resource.",
            requestId: request.id,
          }),
        );
      }
      if (
        !(await enforceRateLimit(request, reply, {
          bucket: "project-token-create",
          key: `${request.params.orgId}:${request.authContext.actor_id}`,
          limit: 30,
          windowMs: 60_000,
        }))
      ) {
        return;
      }
      const body = createProjectTokenSchema.parse(request.body);
      const token = generateProjectToken();
      const record = await store.createProjectToken(
        request.params.orgId,
        request.params.projectId,
        {
          name: body.name,
          tokenHash: hashToken(token),
          prefix: tokenPrefix(token),
          lastFour: tokenLastFour(token),
          scopes: body.scopes,
          expiresAt: body.expiresAt ?? null,
          createdByUserId:
            request.authContext.actor_type === "user"
              ? request.authContext.actor_id
              : null,
        },
      );
      if (!record) {
        return reply.status(404).send(
          toErrorResponse({
            code: "PROJECT_NOT_FOUND",
            message: "Project was not found or you do not have access.",
            requestId: request.id,
          }),
        );
      }
      await store.createAuditLog({
        orgId: request.params.orgId,
        projectId: request.params.projectId,
        actorUserId:
          request.authContext.actor_type === "user"
            ? request.authContext.actor_id
            : null,
        actorType: request.authContext.actor_type,
        actorId: request.authContext.actor_id,
        authMethod: request.authContext.auth_method,
        action: "project_token.created",
        targetType: "project_token",
        targetId: record.id,
        metadata: { prefix: record.prefix, scopes: record.scopes },
        requestId: request.id,
      });
      return reply.status(201).send({
        token: {
          ...sanitizeProjectToken(record),
          token,
        },
      });
    },
  );

  app.get<{ Params: { orgId: string; projectId: string } }>(
    "/v1/orgs/:orgId/projects/:projectId/tokens",
    async (request, reply) => {
      if (!requireAuthenticated(request, reply)) {
        return;
      }
      if (
        !canManageProjectTokens(
          request.authContext,
          request.params.orgId,
          request.params.projectId,
        )
      ) {
        await auditForbiddenProjectTokenManage(store, request);
        return reply.status(403).send(
          toErrorResponse({
            code: "FORBIDDEN",
            message: "You do not have access to this resource.",
            requestId: request.id,
          }),
        );
      }
      const tokens = await store.listProjectTokens(
        request.params.orgId,
        request.params.projectId,
      );
      if (!tokens) {
        return reply.status(404).send(
          toErrorResponse({
            code: "PROJECT_NOT_FOUND",
            message: "Project was not found or you do not have access.",
            requestId: request.id,
          }),
        );
      }
      return { tokens: tokens.map(sanitizeProjectToken) };
    },
  );

  app.delete<{ Params: { orgId: string; projectId: string; tokenId: string } }>(
    "/v1/orgs/:orgId/projects/:projectId/tokens/:tokenId",
    async (request, reply) => {
      if (!requireAuthenticated(request, reply)) {
        return;
      }
      if (
        !canManageProjectTokens(
          request.authContext,
          request.params.orgId,
          request.params.projectId,
        )
      ) {
        await auditForbiddenProjectTokenManage(store, request);
        return reply.status(403).send(
          toErrorResponse({
            code: "FORBIDDEN",
            message: "You do not have access to this resource.",
            requestId: request.id,
          }),
        );
      }
      const token = await store.revokeProjectToken(
        request.params.orgId,
        request.params.projectId,
        request.params.tokenId,
      );
      if (!token) {
        return reply.status(404).send(
          toErrorResponse({
            code: "TOKEN_NOT_FOUND",
            message: "Project token was not found.",
            requestId: request.id,
          }),
        );
      }
      await store.createAuditLog({
        orgId: request.params.orgId,
        projectId: request.params.projectId,
        actorUserId:
          request.authContext.actor_type === "user"
            ? request.authContext.actor_id
            : null,
        actorType: request.authContext.actor_type,
        actorId: request.authContext.actor_id,
        authMethod: request.authContext.auth_method,
        action: "project_token.revoked",
        targetType: "project_token",
        targetId: token.id,
        metadata: { prefix: token.prefix },
        requestId: request.id,
      });
      return { token: sanitizeProjectToken(token) };
    },
  );
}

async function auditForbiddenProjectTokenManage(
  store: CheckRunStore,
  request: {
    id: string;
    params: { orgId: string; projectId: string };
    authContext: {
      actor_type: string;
      actor_id: string;
      auth_method?: string | null;
    };
  },
): Promise<void> {
  await store.createAuditLog({
    orgId: request.params.orgId,
    projectId: request.params.projectId,
    actorUserId:
      request.authContext.actor_type === "user"
        ? request.authContext.actor_id
        : null,
    actorType: request.authContext.actor_type,
    actorId: request.authContext.actor_id,
    authMethod: request.authContext.auth_method,
    action: "access.forbidden",
    targetType: "project_token",
    metadata: { reason: "missing_project_token_manage" },
    requestId: request.id,
  });
}

function sanitizeProjectToken(token: {
  id: string;
  name: string;
  prefix: string;
  last_four: string;
  scopes: string[];
  expires_at?: string | null;
  revoked_at?: string | null;
  last_used_at?: string | null;
  created_at: string;
}) {
  return {
    id: token.id,
    name: token.name,
    prefix: token.prefix,
    lastFour: token.last_four,
    scopes: token.scopes,
    expiresAt: token.expires_at ?? null,
    revokedAt: token.revoked_at ?? null,
    lastUsedAt: token.last_used_at ?? null,
    createdAt: token.created_at,
  };
}
