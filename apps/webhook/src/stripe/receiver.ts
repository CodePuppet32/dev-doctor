import type { FastifyInstance } from "fastify";

export async function registerStripeWebhook(
  app: FastifyInstance,
): Promise<void> {
  app.post("/webhooks/stripe", async (_request, reply) =>
    reply.status(202).send({ accepted: true, deferred: true }),
  );
}
