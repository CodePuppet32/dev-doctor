import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { CheckRunStore } from "../../lib/store.js";
import { toErrorResponse } from "../../lib/errors.js";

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
  app.get("/v1/orgs", async () => ({
    organizations: await store.listOrganizations(),
  }));

  app.post("/v1/orgs", async (request, reply) => {
    const body = createOrgSchema.parse(request.body);
    const organization = await store.createOrganization({
      name: body.name,
      slug: body.slug ?? body.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    });
    return reply.status(201).send({ organization });
  });

  app.get<{ Params: { orgId: string } }>(
    "/v1/orgs/:orgId",
    async (request, reply) => {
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
}
