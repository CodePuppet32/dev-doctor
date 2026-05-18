export interface RedisPluginOptions {
  redisUrl: string;
}

export function redisPluginConfig(): RedisPluginOptions {
  return {
    redisUrl: process.env.REDIS_URL ?? "redis://localhost:6379",
  };
}
