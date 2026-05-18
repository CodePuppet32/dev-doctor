import { createWebhookApp } from "./app.js";

const app = await createWebhookApp();
await app.listen({
  port: Number(process.env.PORT ?? 4100),
  host: process.env.HOST ?? "0.0.0.0",
});
