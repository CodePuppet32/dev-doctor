#!/usr/bin/env node

const args = new Set(process.argv.slice(2));
const dryRun =
  args.has("--dry-run") || process.env.DEVDOCTOR_ALERT_DRY_RUN === "1";
const enabled = process.env.DEVDOCTOR_ALERTS_ENABLED === "true";
const webhookUrl = process.env.DEVDOCTOR_ALERT_WEBHOOK_URL;

const payload = {
  service: "devdoctor",
  event: "test_alert",
  severity: process.env.DEVDOCTOR_ALERT_TEST_SEVERITY ?? "warning",
  source: "scripts.send-test-alert",
  message: "DevDoctor operational alert test.",
  metadata: {
    mode: dryRun ? "dry-run" : "webhook",
  },
  createdAt: new Date().toISOString(),
};

if (!enabled && !dryRun) {
  console.error(
    "DEVDOCTOR_ALERTS_ENABLED=true is required unless --dry-run is used.",
  );
  process.exit(2);
}

if (!webhookUrl && !dryRun) {
  console.error(
    "DEVDOCTOR_ALERT_WEBHOOK_URL is required unless --dry-run is used.",
  );
  process.exit(2);
}

if (dryRun) {
  console.log(JSON.stringify({ ok: true, dryRun: true, payload }, null, 2));
  process.exit(0);
}

const response = await fetch(webhookUrl, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(payload),
});

if (!response.ok) {
  console.error(`Alert webhook returned HTTP ${response.status}.`);
  process.exit(1);
}

console.log("DevDoctor test alert sent.");
