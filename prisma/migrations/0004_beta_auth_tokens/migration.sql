ALTER TABLE "audit_logs"
  ADD COLUMN "project_id" UUID,
  ADD COLUMN "actor_type" TEXT NOT NULL DEFAULT 'user',
  ADD COLUMN "actor_id" TEXT,
  ADD COLUMN "auth_method" TEXT;

CREATE TABLE "project_tokens" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "org_id" UUID NOT NULL REFERENCES "organizations"("org_id") ON DELETE CASCADE,
  "project_id" UUID NOT NULL REFERENCES "projects"("id") ON DELETE CASCADE,
  "name" TEXT NOT NULL,
  "token_hash" TEXT NOT NULL UNIQUE,
  "prefix" TEXT NOT NULL,
  "last_four" TEXT NOT NULL,
  "scopes" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "expires_at" TIMESTAMPTZ,
  "revoked_at" TIMESTAMPTZ,
  "last_used_at" TIMESTAMPTZ,
  "created_by_user_id" UUID REFERENCES "users"("id") ON DELETE SET NULL,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "cli_device_codes" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "device_code_hash" TEXT NOT NULL UNIQUE,
  "user_code_hash" TEXT NOT NULL UNIQUE,
  "user_code_prefix" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "user_id" UUID REFERENCES "users"("id") ON DELETE SET NULL,
  "org_id" UUID,
  "expires_at" TIMESTAMPTZ NOT NULL,
  "interval_seconds" INTEGER NOT NULL DEFAULT 5,
  "last_polled_at" TIMESTAMPTZ,
  "approved_at" TIMESTAMPTZ,
  "consumed_at" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "cli_sessions" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "token_hash" TEXT NOT NULL UNIQUE,
  "prefix" TEXT NOT NULL,
  "scopes" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "expires_at" TIMESTAMPTZ NOT NULL,
  "revoked_at" TIMESTAMPTZ,
  "last_used_at" TIMESTAMPTZ,
  "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX "project_tokens_org_project_created_idx"
  ON "project_tokens" ("org_id", "project_id", "created_at");

CREATE INDEX "cli_device_codes_status_expires_idx"
  ON "cli_device_codes" ("status", "expires_at");

CREATE INDEX "cli_sessions_user_expires_idx"
  ON "cli_sessions" ("user_id", "expires_at");

CREATE INDEX "audit_logs_org_project_created_idx"
  ON "audit_logs" ("org_id", "project_id", "created_at");

ALTER TABLE "project_tokens" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "cli_device_codes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "cli_sessions" ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE "project_tokens" IS 'Project-scoped upload/read tokens. Only token hashes are stored.';
COMMENT ON TABLE "cli_device_codes" IS 'Short-lived beta CLI device login state. Codes are stored hashed.';
COMMENT ON TABLE "cli_sessions" IS 'Scoped CLI sessions issued by the beta device login flow. Tokens are stored hashed.';

