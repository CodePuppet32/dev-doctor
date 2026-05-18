import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { parseAndValidateConfig } from "@devdoctor/config-schema";

const validateConfigSchema = z.object({
  config: z.string().min(1),
});

export async function registerConfigValidationRoutes(
  app: FastifyInstance,
): Promise<void> {
  app.post<{ Params: { orgId: string; projectId: string } }>(
    "/v1/orgs/:orgId/projects/:projectId/config/validate",
    async (request) => {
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
