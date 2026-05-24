import { createHmac, randomBytes } from "node:crypto";

export const DEFAULT_HASH_SECRET = "devdoctor-local-beta-token-hash-secret";

export function tokenHashSecret(): string {
  const configured = process.env.TOKEN_HASH_SECRET;
  if (configured) {
    return configured;
  }
  if (process.env.NODE_ENV === "test") {
    return DEFAULT_HASH_SECRET;
  }
  throw new Error(
    "TOKEN_HASH_SECRET is required outside NODE_ENV=test. Use an explicit local development secret or a generated production secret.",
  );
}

export function assertTokenHashSecretSafety(): void {
  const configured = process.env.TOKEN_HASH_SECRET;
  if (process.env.NODE_ENV === "test" && !configured) {
    return;
  }
  if (!configured) {
    throw new Error(
      "TOKEN_HASH_SECRET is required outside NODE_ENV=test. Changing it revokes existing CLI sessions and project tokens.",
    );
  }
  if (configured === DEFAULT_HASH_SECRET) {
    throw new Error(
      "Refusing to start with the built-in TOKEN_HASH_SECRET. Set a deployment-specific secret.",
    );
  }
}

export function hashToken(token: string): string {
  return createHmac("sha256", tokenHashSecret()).update(token).digest("hex");
}

export function generateProjectToken(): string {
  return `ddp_${randomBytes(32).toString("base64url")}`;
}

export function generateCliToken(): string {
  return `ddc_${randomBytes(32).toString("base64url")}`;
}

export function generateDeviceCode(): string {
  return randomBytes(32).toString("base64url");
}

export function generateUserCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (const byte of randomBytes(8)) {
    out += alphabet[byte % alphabet.length];
  }
  return `${out.slice(0, 4)}-${out.slice(4)}`;
}

export function normalizeUserCode(value: string): string {
  return value.trim().toUpperCase().replace(/\s+/g, "").replace("-", "");
}

export function tokenPrefix(token: string): string {
  return token.slice(0, 12);
}

export function tokenLastFour(token: string): string {
  return token.slice(-4);
}
