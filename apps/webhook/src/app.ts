import Fastify, { type FastifyInstance } from "fastify";
import {
  assertGitHubWebhookSecretSafety,
  githubWebhookEnabled,
  registerGitHubWebhook,
} from "./github/receiver.js";
import { registerStripeWebhook } from "./stripe/receiver.js";

export async function createWebhookApp(): Promise<FastifyInstance> {
  assertGitHubWebhookSecretSafety();
  const app = Fastify({ logger: false });
  app.get("/health", async () => ({ ok: true, service: "webhook" }));
  if (githubWebhookEnabled()) {
    await registerGitHubWebhook(app);
  }
  await registerStripeWebhook(app);
  return app;
}
