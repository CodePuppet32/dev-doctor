import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { CheckRunStore } from "../../lib/store.js";
import { toErrorResponse } from "../../lib/errors.js";
import {
  canReadAuditLogs,
  canManageMembers,
  canReadOrg,
  requireAuthenticated,
} from "../../lib/authz.js";

const createOrgSchema = z.object({
  name: z.string().min(1),
  slug: z
    .string()
    .min(1)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
});

export async function registerOrgRoutes(
  app: FastifyInstance,
  store: CheckRunStore,
): Promise<void> {
  app.get("/v1/orgs", async (request, reply) => {
    if (!requireAuthenticated(request, reply)) {
      return;
    }
    const organizations = await store.listOrganizations();
    if (request.authContext.actor_type === "development") {
      return { organizations };
    }
    const allowed = new Set(
      request.authContext.memberships.map((membership) => membership.org_id),
    );
    return {
      organizations: organizations.filter((org) => allowed.has(org.org_id)),
    };
  });

  app.post("/v1/orgs", async (request, reply) => {
    if (!requireAuthenticated(request, reply)) {
      return;
    }
    if (request.authContext.actor_type !== "development") {
      await store.createAuditLog({
        orgId: request.authContext.memberships[0]?.org_id ?? "unknown",
        actorType: request.authContext.actor_type,
        actorId: request.authContext.actor_id,
        authMethod: request.authContext.auth_method,
        action: "access.forbidden",
        targetType: "organization",
        metadata: { reason: "org_create_requires_development_auth" },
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
    const body = createOrgSchema.parse(request.body);
    const organization = await store.createOrganization({
      name: body.name,
      slug: body.slug ?? body.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    });
    await store.createAuditLog({
      orgId: organization.id,
      actorType: request.authContext.actor_type,
      actorId: request.authContext.actor_id,
      authMethod: request.authContext.auth_method,
      action: "organization.created",
      targetType: "organization",
      targetId: organization.id,
      metadata: { slug: organization.slug },
      requestId: request.id,
    });
    return reply.status(201).send({ organization });
  });

  app.get<{ Params: { orgId: string } }>(
    "/v1/orgs/:orgId",
    async (request, reply) => {
      if (!requireAuthenticated(request, reply)) {
        return;
      }
      if (!canReadOrg(request.authContext, request.params.orgId)) {
        return reply.status(403).send(
          toErrorResponse({
            code: "FORBIDDEN",
            message: "You do not have access to this resource.",
            requestId: request.id,
          }),
        );
      }
      const organization = await store.getOrganization(request.params.orgId);
      if (!organization) {
        return reply.status(404).send(
          toErrorResponse({
            code: "ORG_NOT_FOUND",
            message: "Organization was not found or you do not have access.",
            requestId: request.id,
          }),
        );
      }
      return { organization };
    },
  );

  app.get<{ Params: { orgId: string } }>(
    "/v1/orgs/:orgId/members",
    async (request, reply) => {
      if (!requireAuthenticated(request, reply)) {
        return;
      }
      if (!canManageMembers(request.authContext, request.params.orgId)) {
        return reply.status(403).send(
          toErrorResponse({
            code: "FORBIDDEN",
            message: "You do not have access to this resource.",
            requestId: request.id,
          }),
        );
      }
      const members = await store.listOrgMembers(request.params.orgId);
      if (!members) {
        return reply.status(404).send(
          toErrorResponse({
            code: "ORG_NOT_FOUND",
            message: "Organization was not found or you do not have access.",
            requestId: request.id,
          }),
        );
      }
      return {
        members: members.map((member) => ({
          id: member.id,
          userId: member.user_id,
          email: member.user?.email,
          role: member.role,
          createdAt: member.created_at,
        })),
      };
    },
  );

  app.get<{ Params: { orgId: string } }>(
    "/v1/orgs/:orgId/audit-logs",
    async (request, reply) => {
      if (!requireAuthenticated(request, reply)) {
        return;
      }
      if (!canReadAuditLogs(request.authContext, request.params.orgId)) {
        await store.createAuditLog({
          orgId: request.params.orgId,
          actorType: request.authContext.actor_type,
          actorId: request.authContext.actor_id,
          authMethod: request.authContext.auth_method,
          action: "access.forbidden",
          targetType: "audit_log",
          metadata: { reason: "missing_audit_log_read" },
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
      const logs = await store.listAuditLogs(request.params.orgId);
      if (!logs) {
        return reply.status(404).send(
          toErrorResponse({
            code: "ORG_NOT_FOUND",
            message: "Organization was not found or you do not have access.",
            requestId: request.id,
          }),
        );
      }
      return {
        auditLogs: logs.map((log) => ({
          id: log.id,
          orgId: log.org_id,
          projectId: log.project_id,
          actorType: log.actor_type,
          actorId: log.actor_id,
          authMethod: log.auth_method,
          action: log.action,
          targetType: log.target_type,
          targetId: log.target_id,
          metadata: log.metadata,
          requestId: log.request_id,
          createdAt: log.created_at,
        })),
      };
    },
  );
}
