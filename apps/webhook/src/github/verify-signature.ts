import { createHmac, timingSafeEqual } from "node:crypto";

export function signGitHubPayload(secret: string, payload: string): string {
  return `sha256=${createHmac("sha256", secret).update(payload).digest("hex")}`;
}

export function verifyGitHubSignature(input: {
  secret: string;
  payload: string;
  signature: string | undefined;
}): boolean {
  if (!input.signature?.startsWith("sha256=")) {
    return false;
  }
  const expected = signGitHubPayload(input.secret, input.payload);
  const expectedBuffer = Buffer.from(expected, "utf8");
  const receivedBuffer = Buffer.from(input.signature, "utf8");
  if (expectedBuffer.length !== receivedBuffer.length) {
    return false;
  }
  return timingSafeEqual(expectedBuffer, receivedBuffer);
}
