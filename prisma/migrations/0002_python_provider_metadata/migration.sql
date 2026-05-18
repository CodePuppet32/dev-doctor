ALTER TABLE "check_runs"
  ADD COLUMN "profile_name" TEXT,
  ADD COLUMN "redacted_project_root" TEXT,
  ADD COLUMN "ecosystem_metadata" JSONB;

ALTER TABLE "check_results"
  ADD COLUMN "provider_id" TEXT,
  ADD COLUMN "provider_type" TEXT,
  ADD COLUMN "rule_pack_id" TEXT,
  ADD COLUMN "capabilities" JSONB;

CREATE INDEX "check_results_provider_idx"
  ON "check_results" ("org_id", "project_id", "provider_id", "created_at");
