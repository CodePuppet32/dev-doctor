import type { FastifyInstance } from "fastify";

export async function registerStripeWebhook(
  app: FastifyInstance,
): Promise<void> {
  app.post("/webhooks/stripe", async (_request, reply) =>
    reply.status(501).send({
      accepted: false,
      disabled: true,
      error: { code: "STRIPE_WEBHOOK_DISABLED" },
    }),
  );
}
