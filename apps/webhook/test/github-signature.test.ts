import { describe, expect, it } from "vitest";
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
});
