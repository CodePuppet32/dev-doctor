import { registerQueues } from "./queues/index.js";

const handles = registerQueues(
  process.env.REDIS_URL ?? "redis://localhost:6379",
);
console.log(
  JSON.stringify({
    service: "worker",
    status: "started",
    queues: handles.map((handle) => handle.name),
  }),
);
