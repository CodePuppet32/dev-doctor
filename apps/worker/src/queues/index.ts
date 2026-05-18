import { Queue, Worker } from "bullmq";
import { processCheckRunRollup } from "./check-run-rollups.js";
import { processGitHubEvent } from "./github-events.js";
import { processSlackDigest } from "./slack-digests.js";

export const queueNames = [
  "check-run-rollups",
  "github-events",
  "slack-digests",
] as const;

export interface QueueHandle {
  name: (typeof queueNames)[number];
  queue: Queue;
  worker: Worker;
}

export function registerQueues(redisUrl: string): QueueHandle[] {
  const connection = { url: redisUrl };
  return [
    {
      name: "check-run-rollups",
      queue: new Queue("check-run-rollups", { connection }),
      worker: new Worker("check-run-rollups", processCheckRunRollup, {
        connection,
      }),
    },
    {
      name: "github-events",
      queue: new Queue("github-events", { connection }),
      worker: new Worker("github-events", processGitHubEvent, { connection }),
    },
    {
      name: "slack-digests",
      queue: new Queue("slack-digests", { connection }),
      worker: new Worker("slack-digests", processSlackDigest, { connection }),
    },
  ];
}
