import Fastify, { type FastifyInstance } from "fastify";
import { registerGitHubWebhook } from "./github/receiver.js";
import { registerStripeWebhook } from "./stripe/receiver.js";

export async function createWebhookApp(): Promise<FastifyInstance> {
  const app = Fastify({ logger: false });
  app.get("/health", async () => ({ ok: true, service: "webhook" }));
  await registerGitHubWebhook(app);
  await registerStripeWebhook(app);
  return app;
}
