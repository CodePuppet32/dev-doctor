ALTER TABLE "audit_logs"
  ADD COLUMN "request_id" TEXT;

CREATE INDEX "audit_logs_org_request_idx"
  ON "audit_logs" ("org_id", "request_id");
