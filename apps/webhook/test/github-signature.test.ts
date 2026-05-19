import { describe, expect, it } from "vitest";
import { createWebhookApp } from "../src/app.js";
import {
  signGitHubPayload,
  verifyGitHubSignature,
} from "../src/github/verify-signature.js";

describe("GitHub signature verification", () => {
  it("accepts a valid signature", () => {
    const payload = JSON.stringify({ action: "opened" });
    const signature = signGitHubPayload("secret", payload);
    expect(
      verifyGitHubSignature({ secret: "secret", payload, signature }),
    ).toBe(true);
  });

  it("rejects an invalid signature", () => {
    const payload = JSON.stringify({ action: "opened" });
    expect(
      verifyGitHubSignature({
        secret: "secret",
        payload,
        signature: "sha256=bad",
      }),
    ).toBe(false);
  });

  it("fails closed in production without a GitHub webhook secret", async () => {
    const previousNodeEnv = process.env.NODE_ENV;
    const previousSecret = process.env.WEBHOOK_GITHUB_SECRET;
    process.env.NODE_ENV = "production";
    delete process.env.WEBHOOK_GITHUB_SECRET;
    await expect(createWebhookApp()).rejects.toThrow(/WEBHOOK_GITHUB_SECRET/);
    process.env.WEBHOOK_GITHUB_SECRET = "devdoctor-local";
    await expect(createWebhookApp()).rejects.toThrow(/local GitHub webhook/);
    if (previousNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = previousNodeEnv;
    }
    if (previousSecret === undefined) {
      delete process.env.WEBHOOK_GITHUB_SECRET;
    } else {
      process.env.WEBHOOK_GITHUB_SECRET = previousSecret;
    }
  });

  it("rejects missing and invalid GitHub signatures at the route", async () => {
    const previousSecret = process.env.WEBHOOK_GITHUB_SECRET;
    process.env.WEBHOOK_GITHUB_SECRET = "test-secret";
    const app = await createWebhookApp();
    const missing = await app.inject({
      method: "POST",
      url: "/webhooks/github",
      payload: { action: "opened" },
    });
    expect(missing.statusCode).toBe(401);

    const invalid = await app.inject({
      method: "POST",
      url: "/webhooks/github",
      headers: { "x-hub-signature-256": "sha256=bad" },
      payload: { action: "opened" },
    });
    expect(invalid.statusCode).toBe(401);
    await app.close();
    if (previousSecret === undefined) {
      delete process.env.WEBHOOK_GITHUB_SECRET;
    } else {
      process.env.WEBHOOK_GITHUB_SECRET = previousSecret;
    }
  });

  it("keeps the Stripe webhook disabled until signature verification exists", async () => {
    const app = await createWebhookApp();
    const response = await app.inject({
      method: "POST",
      url: "/webhooks/stripe",
      payload: { type: "checkout.session.completed" },
    });
    expect(response.statusCode).toBe(501);
    expect(response.json<{ disabled: boolean }>().disabled).toBe(true);
    await app.close();
  });
});
