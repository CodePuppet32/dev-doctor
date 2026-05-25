import { createHash } from "node:crypto";
import type { FastifyReply, FastifyRequest } from "fastify";
import { toErrorResponse } from "./errors.js";
import { recordAlertableEvent, sendOperationalAlert } from "./alerts.js";
import { incrementMetric } from "./metrics.js";

interface Bucket {
  count: number;
  resetAt: number;
}

export interface RateLimitCheck {
  bucket: string;
  key: string;
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds?: number;
}

export interface RateLimiter {
  readonly backend: "memory" | "redis";
  check(input: RateLimitCheck): Promise<RateLimitResult>;
  close?(): Promise<void>;
}

export interface RedisCommandClient {
  incr(key: string): Promise<number>;
  pexpire(key: string, milliseconds: number): Promise<unknown>;
  pttl(key: string): Promise<number>;
  quit?(): Promise<unknown>;
}

export interface RedisRateLimiterOptions {
  namespace?: string;
  client?: RedisCommandClient;
}

export class MemoryRateLimiter implements RateLimiter {
  readonly backend = "memory" as const;
  private readonly buckets = new Map<string, Bucket>();

  async check(input: RateLimitCheck): Promise<RateLimitResult> {
    const now = Date.now();
    const key = rateLimitStorageKey(input.bucket, input.key);
    const current = this.buckets.get(key);
    if (!current || current.resetAt <= now) {
      this.buckets.set(key, { count: 1, resetAt: now + input.windowMs });
      return { allowed: true };
    }
    current.count += 1;
    if (current.count <= input.limit) {
      return { allowed: true };
    }
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }
}

export class RedisRateLimiter implements RateLimiter {
  readonly backend = "redis" as const;
  private readonly namespace: string;
  private client?: RedisCommandClient;
  private readonly redisUrl: string;

  constructor(redisUrl: string, options: RedisRateLimiterOptions = {}) {
    this.namespace = options.namespace ?? "devdoctor:rate-limit";
    this.redisUrl = redisUrl;
    this.client = options.client;
  }

  async check(input: RateLimitCheck): Promise<RateLimitResult> {
    const key = `${this.namespace}:${rateLimitStorageKey(
      input.bucket,
      input.key,
    )}`;
    const client = await this.getClient();
    const count = await client.incr(key);
    if (count === 1) {
      await client.pexpire(key, input.windowMs);
    }
    if (count <= input.limit) {
      return { allowed: true };
    }
    const ttl = await client.pttl(key);
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil(Math.max(ttl, 1000) / 1000)),
    };
  }

  async close(): Promise<void> {
    await this.client?.quit?.();
  }

  private async getClient(): Promise<RedisCommandClient> {
    if (this.client) {
      return this.client;
    }
    const Redis = await loadIoredis();
    this.client = new Redis(this.redisUrl, {
      enableOfflineQueue: false,
      lazyConnect: true,
      maxRetriesPerRequest: 1,
    }) as RedisCommandClient;
    return this.client;
  }
}

let activeRateLimiter: RateLimiter | null = null;

export function setRateLimiterForTests(limiter: RateLimiter): void {
  activeRateLimiter = limiter;
}

export async function resetRateLimiterForTests(): Promise<void> {
  await closeRateLimiter();
}

export async function closeRateLimiter(): Promise<void> {
  await activeRateLimiter?.close?.();
  activeRateLimiter = null;
}

export function createRedisRateLimiter(
  client: RedisCommandClient,
  namespace = "test:rate-limit",
): RedisRateLimiter {
  return new RedisRateLimiter("redis://localhost:6379", { client, namespace });
}

export function assertRateLimitStartupSafety(): void {
  const backend = process.env.DEVDOCTOR_RATE_LIMIT_BACKEND;
  const requiresDistributedLimiter =
    process.env.NODE_ENV === "production" ||
    process.env.DEVDOCTOR_HOSTED_BETA === "true" ||
    backend === "redis";
  const memoryOverride =
    process.env.DEVDOCTOR_ALLOW_IN_MEMORY_RATE_LIMIT === "1";

  if (backend && backend !== "memory" && backend !== "redis") {
    throw new Error(
      `Unsupported DEVDOCTOR_RATE_LIMIT_BACKEND value: ${backend}`,
    );
  }
  if (backend === "redis" && !process.env.REDIS_URL) {
    throw new Error("DEVDOCTOR_RATE_LIMIT_BACKEND=redis requires REDIS_URL.");
  }
  if (requiresDistributedLimiter && backend === "memory" && !memoryOverride) {
    throw new Error(
      "Refusing to start with in-memory rate limits in production/hosted mode. Set REDIS_URL or DEVDOCTOR_ALLOW_IN_MEMORY_RATE_LIMIT=1 for an explicit isolated exception.",
    );
  }
  if (requiresDistributedLimiter && !process.env.REDIS_URL && !memoryOverride) {
    throw new Error(
      "REDIS_URL is required for production/hosted distributed rate limiting. Set DEVDOCTOR_ALLOW_IN_MEMORY_RATE_LIMIT=1 only for an explicitly isolated beta exception.",
    );
  }
}

export function currentRateLimitBackend(): "memory" | "redis" {
  return resolveRateLimiter().backend;
}

export async function enforceRateLimit(
  request: FastifyRequest,
  reply: FastifyReply,
  input: {
    bucket: string;
    key?: string;
    limit: number;
    windowMs: number;
  },
): Promise<boolean> {
  try {
    const result = await resolveRateLimiter().check({
      bucket: input.bucket,
      key: input.key ?? request.ip,
      limit: input.limit,
      windowMs: input.windowMs,
    });
    if (result.allowed) {
      return true;
    }
    incrementMetric("devdoctor_rate_limited_requests_total", {
      bucket: input.bucket,
    });
    void recordAlertableEvent({
      event: "rate_limit_spike",
      severity: "warning",
      source: "api.rate_limit",
      message: "Rate-limit threshold was reached.",
      metadata: { bucket: input.bucket },
    });
    void reply.header(
      "retry-after",
      String(result.retryAfterSeconds ?? Math.ceil(input.windowMs / 1000)),
    );
    void reply.status(429).send(
      toErrorResponse({
        code: "RATE_LIMITED",
        message: "Too many requests. Try again shortly.",
        requestId: request.id,
      }),
    );
    return false;
  } catch (error) {
    if (shouldFailClosedOnLimiterError()) {
      incrementMetric("devdoctor_rate_limiter_failures_total", {
        backend: activeRateLimiter?.backend ?? "unknown",
      });
      void sendOperationalAlert({
        event: "redis_readiness_failure",
        severity: "critical",
        source: "api.rate_limit",
        message: "Rate limiter backend is unavailable.",
        metadata: {
          backend: activeRateLimiter?.backend ?? "unknown",
          error: error instanceof Error ? error.message : String(error),
        },
      });
      void reply.status(503).send(
        toErrorResponse({
          code: "RATE_LIMITER_UNAVAILABLE",
          message: "Rate limiter is unavailable.",
          requestId: request.id,
        }),
      );
      return false;
    }
    console.warn(
      `DevDoctor rate limiter unavailable; allowing local request. backend=${activeRateLimiter?.backend ?? "memory"} error=${error instanceof Error ? error.message : "unknown"}`,
    );
    return true;
  }
}

export function rateLimitStorageKey(bucket: string, key: string): string {
  const safeBucket = bucket.replace(/[^a-zA-Z0-9:_-]/g, "_").slice(0, 80);
  const digest = createHash("sha256")
    .update(bucket)
    .update("\0")
    .update(key)
    .digest("hex")
    .slice(0, 40);
  return `${safeBucket}:${digest}`;
}

function resolveRateLimiter(): RateLimiter {
  if (activeRateLimiter) {
    return activeRateLimiter;
  }
  assertRateLimitStartupSafety();
  if (shouldUseRedisLimiter()) {
    activeRateLimiter = new RedisRateLimiter(process.env.REDIS_URL!);
    return activeRateLimiter;
  }
  activeRateLimiter = new MemoryRateLimiter();
  return activeRateLimiter;
}

function shouldUseRedisLimiter(): boolean {
  if (process.env.DEVDOCTOR_RATE_LIMIT_BACKEND === "redis") {
    return true;
  }
  if (process.env.NODE_ENV === "test") {
    return false;
  }
  return Boolean(
    process.env.REDIS_URL &&
      (process.env.NODE_ENV === "production" ||
        process.env.DEVDOCTOR_HOSTED_BETA === "true"),
  );
}

function shouldFailClosedOnLimiterError(): boolean {
  return (
    process.env.NODE_ENV === "production" ||
    process.env.DEVDOCTOR_HOSTED_BETA === "true" ||
    process.env.DEVDOCTOR_RATE_LIMIT_BACKEND === "redis"
  );
}

async function loadIoredis(): Promise<
  new (url: string, options: Record<string, unknown>) => RedisCommandClient
> {
  const importer = new Function("specifier", "return import(specifier)") as (
    specifier: string,
  ) => Promise<{ default: unknown }>;
  const module = await importer("ioredis");
  return module.default as new (
    url: string,
    options: Record<string, unknown>,
  ) => RedisCommandClient;
}
