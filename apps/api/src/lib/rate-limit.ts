import type { FastifyReply, FastifyRequest } from "fastify";
import { toErrorResponse } from "./errors.js";

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export function enforceRateLimit(
  request: FastifyRequest,
  reply: FastifyReply,
  input: {
    bucket: string;
    key?: string;
    limit: number;
    windowMs: number;
  },
): boolean {
  const now = Date.now();
  const key = `${input.bucket}:${input.key ?? request.ip}`;
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + input.windowMs });
    return true;
  }
  current.count += 1;
  if (current.count <= input.limit) {
    return true;
  }
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((current.resetAt - now) / 1000),
  );
  void reply.header("retry-after", String(retryAfterSeconds));
  void reply.status(429).send(
    toErrorResponse({
      code: "RATE_LIMITED",
      message: "Too many requests. Try again shortly.",
      requestId: request.id,
    }),
  );
  return false;
}
