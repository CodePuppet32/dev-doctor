import { registerQueues } from "./queues/index.js";

const handles = registerQueues(
  process.env.REDIS_URL ?? "redis://localhost:6379",
);
console.log(
  JSON.stringify({
    service: "worker",
    status: "started",
    environment: process.env.NODE_ENV ?? "development",
    redisConfigured: Boolean(process.env.REDIS_URL),
    queues: handles.map((handle) => handle.name),
  }),
);
