import { createWebhookApp } from "./app.js";

const app = await createWebhookApp();
const port = Number(process.env.PORT ?? 4100);
const host = process.env.HOST ?? "0.0.0.0";
console.log(
  JSON.stringify({
    service: "webhook",
    status: "starting",
    environment: process.env.NODE_ENV ?? "development",
  }),
);
await app.listen({
  port,
  host,
});
console.log(
  JSON.stringify({ service: "webhook", status: "started", port, host }),
);
