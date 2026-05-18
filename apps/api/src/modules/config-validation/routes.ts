import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { parseAndValidateConfig } from "@devdoctor/config-schema";
import { canValidateConfig, requireAuthenticated } from "../../lib/authz.js";
import { toErrorResponse } from "../../lib/errors.js";

const validateConfigSchema = z.object({
  config: z.string().min(1),
});

export async function registerConfigValidationRoutes(
  app: FastifyInstance,
): Promise<void> {
  app.post<{ Params: { orgId: string; projectId: string } }>(
    "/v1/orgs/:orgId/projects/:projectId/config/validate",
    async (request, reply) => {
      if (!requireAuthenticated(request, reply)) {
        return;
      }
      if (
        !canValidateConfig(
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
      const body = validateConfigSchema.parse(request.body);
      const config = parseAndValidateConfig(body.config);
      return {
        valid: true,
        project: {
          name: config.project.name,
          version: config.version,
        },
      };
    },
  );
}
