import type { FastifyInstance } from "fastify";
import { verifyGitHubSignature } from "./verify-signature.js";
import { buildGitHubWebhookJob } from "./handlers.js";

const seenDeliveries = new Set<string>();
const localGitHubWebhookSecret = "devdoctor-local";

export function githubWebhookEnabled(): boolean {
  return process.env.WEBHOOK_GITHUB_ENABLED !== "false";
}

export function githubWebhookSecret(): string {
  return process.env.WEBHOOK_GITHUB_SECRET ?? localGitHubWebhookSecret;
}

export function assertGitHubWebhookSecretSafety(): void {
  if (!githubWebhookEnabled()) {
    return;
  }
  if (
    process.env.NODE_ENV === "production" &&
    !process.env.WEBHOOK_GITHUB_SECRET
  ) {
    throw new Error(
      "WEBHOOK_GITHUB_SECRET is required in production when GitHub webhooks are enabled.",
    );
  }
  if (
    process.env.NODE_ENV === "production" &&
    process.env.WEBHOOK_GITHUB_SECRET === localGitHubWebhookSecret
  ) {
    throw new Error(
      "Refusing to start with the local GitHub webhook secret in production.",
    );
  }
}

export async function registerGitHubWebhook(
  app: FastifyInstance,
): Promise<void> {
  app.post("/webhooks/github", async (request, reply) => {
    const payload = JSON.stringify(request.body ?? {});
    const secret = githubWebhookSecret();
    const signature = request.headers["x-hub-signature-256"];
    if (
      !verifyGitHubSignature({
        secret,
        payload,
        signature: typeof signature === "string" ? signature : undefined,
      })
    ) {
      return reply.status(401).send({ error: { code: "INVALID_SIGNATURE" } });
    }

    const deliveryId = String(request.headers["x-github-delivery"] ?? "");
    const event = String(request.headers["x-github-event"] ?? "unknown");
    if (deliveryId && seenDeliveries.has(deliveryId)) {
      return reply.status(202).send({ accepted: true, duplicate: true });
    }
    if (deliveryId) {
      seenDeliveries.add(deliveryId);
    }

    return reply.status(202).send({
      accepted: true,
      duplicate: false,
      job: buildGitHubWebhookJob({ deliveryId, event }),
    });
  });
}
