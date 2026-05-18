import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { CheckRunStore } from "../../lib/store.js";
import { toErrorResponse } from "../../lib/errors.js";

const createProjectSchema = z.object({
  name: z.string().min(1),
  slug: z
    .string()
    .min(1)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
});

export async function registerProjectRoutes(
  app: FastifyInstance,
  store: CheckRunStore,
): Promise<void> {
  app.get<{ Params: { orgId: string } }>(
    "/v1/orgs/:orgId/projects",
    async (request) => ({
      projects: await store.listProjects(request.params.orgId),
    }),
  );

  app.post<{ Params: { orgId: string } }>(
    "/v1/orgs/:orgId/projects",
    async (request, reply) => {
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
      return reply.status(201).send({ project });
    },
  );

  app.get<{ Params: { orgId: string; projectId: string } }>(
    "/v1/orgs/:orgId/projects/:projectId",
    async (request, reply) => {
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
}
