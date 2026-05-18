import { createApp } from "./app.js";
import { startupInfo } from "./lib/ops.js";

const app = await createApp();
const port = Number(process.env.PORT ?? 4000);
const host = process.env.HOST ?? "0.0.0.0";

console.log(JSON.stringify({ ...startupInfo("api"), status: "starting" }));
await app.listen({ port, host });
console.log(JSON.stringify({ service: "api", status: "started", port, host }));
