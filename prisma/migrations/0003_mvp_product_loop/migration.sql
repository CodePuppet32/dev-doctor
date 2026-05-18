ALTER TABLE "check_runs"
  ADD COLUMN "run_type" TEXT NOT NULL DEFAULT 'check',
  ADD COLUMN "status" TEXT NOT NULL DEFAULT 'unknown',
  ADD COLUMN "branch" TEXT,
  ADD COLUMN "commit_sha" TEXT,
  ADD COLUMN "cli_version" TEXT,
  ADD COLUMN "os" TEXT,
  ADD COLUMN "arch" TEXT,
  ADD COLUMN "duration_ms" INTEGER,
  ADD COLUMN "summary" JSONB,
  ADD COLUMN "providers" JSONB,
  ADD COLUMN "rule_packs" JSONB,
  ADD COLUMN "capabilities" JSONB,
  ADD COLUMN "stack_tags" JSONB;

ALTER TABLE "check_results"
  ADD COLUMN "category" TEXT NOT NULL DEFAULT 'general',
  ADD COLUMN "duration_ms" INTEGER,
  ADD COLUMN "fix_available" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "fix_risk" TEXT;

CREATE TABLE "project_stack_tags" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "org_id" UUID NOT NULL REFERENCES "organizations"("org_id") ON DELETE CASCADE,
  "project_id" UUID NOT NULL REFERENCES "projects"("id") ON DELETE CASCADE,
  "tag" TEXT NOT NULL,
  "source" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE ("org_id", "project_id", "tag", "source")
);

CREATE INDEX "project_stack_tags_org_project_tag_idx"
  ON "project_stack_tags" ("org_id", "project_id", "tag");

ALTER TABLE "project_stack_tags" ENABLE ROW LEVEL SECURITY;
