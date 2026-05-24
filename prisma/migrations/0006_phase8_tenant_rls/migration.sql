CREATE SCHEMA IF NOT EXISTS app;

CREATE OR REPLACE FUNCTION app.current_org_id()
RETURNS uuid
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(current_setting('app.current_org_id', true), '')::uuid
$$;

CREATE OR REPLACE FUNCTION app.is_service_context()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT current_setting('app.service_context', true) = 'true'
$$;

CREATE OR REPLACE FUNCTION app.tenant_matches(row_org_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT app.is_service_context() OR row_org_id = app.current_org_id()
$$;

DO $$
DECLARE
  table_name text;
  tables text[] := ARRAY[
    'organizations',
    'memberships',
    'projects',
    'project_tokens',
    'cli_device_codes',
    'check_runs',
    'check_results',
    'project_stack_tags',
    'project_configs',
    'check_definitions',
    'org_provider_policies',
    'org_rule_pack_installations',
    'github_installations',
    'slack_installations',
    'audit_logs'
  ];
BEGIN
  FOREACH table_name IN ARRAY tables LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', table_name);
  END LOOP;
END $$;

DROP POLICY IF EXISTS tenant_isolation_organizations ON organizations;
CREATE POLICY tenant_isolation_organizations
  ON organizations
  FOR ALL
  USING (app.tenant_matches(org_id))
  WITH CHECK (app.tenant_matches(org_id));

DROP POLICY IF EXISTS tenant_isolation_memberships ON memberships;
CREATE POLICY tenant_isolation_memberships
  ON memberships
  FOR ALL
  USING (app.tenant_matches(org_id))
  WITH CHECK (app.tenant_matches(org_id));

DROP POLICY IF EXISTS tenant_isolation_projects ON projects;
CREATE POLICY tenant_isolation_projects
  ON projects
  FOR ALL
  USING (app.tenant_matches(org_id))
  WITH CHECK (app.tenant_matches(org_id));

DROP POLICY IF EXISTS tenant_isolation_project_tokens ON project_tokens;
CREATE POLICY tenant_isolation_project_tokens
  ON project_tokens
  FOR ALL
  USING (app.tenant_matches(org_id))
  WITH CHECK (app.tenant_matches(org_id));

DROP POLICY IF EXISTS tenant_isolation_cli_device_codes ON cli_device_codes;
CREATE POLICY tenant_isolation_cli_device_codes
  ON cli_device_codes
  FOR ALL
  USING (org_id IS NULL OR app.tenant_matches(org_id))
  WITH CHECK (org_id IS NULL OR app.tenant_matches(org_id));

DROP POLICY IF EXISTS tenant_isolation_check_runs ON check_runs;
CREATE POLICY tenant_isolation_check_runs
  ON check_runs
  FOR ALL
  USING (app.tenant_matches(org_id))
  WITH CHECK (app.tenant_matches(org_id));

DROP POLICY IF EXISTS tenant_isolation_check_results ON check_results;
CREATE POLICY tenant_isolation_check_results
  ON check_results
  FOR ALL
  USING (app.tenant_matches(org_id))
  WITH CHECK (app.tenant_matches(org_id));

DROP POLICY IF EXISTS tenant_isolation_project_stack_tags ON project_stack_tags;
CREATE POLICY tenant_isolation_project_stack_tags
  ON project_stack_tags
  FOR ALL
  USING (app.tenant_matches(org_id))
  WITH CHECK (app.tenant_matches(org_id));

DROP POLICY IF EXISTS tenant_isolation_project_configs ON project_configs;
CREATE POLICY tenant_isolation_project_configs
  ON project_configs
  FOR ALL
  USING (app.tenant_matches(org_id))
  WITH CHECK (app.tenant_matches(org_id));

DROP POLICY IF EXISTS tenant_isolation_check_definitions ON check_definitions;
CREATE POLICY tenant_isolation_check_definitions
  ON check_definitions
  FOR ALL
  USING (app.tenant_matches(org_id))
  WITH CHECK (app.tenant_matches(org_id));

DROP POLICY IF EXISTS tenant_isolation_org_provider_policies ON org_provider_policies;
CREATE POLICY tenant_isolation_org_provider_policies
  ON org_provider_policies
  FOR ALL
  USING (app.tenant_matches(org_id))
  WITH CHECK (app.tenant_matches(org_id));

DROP POLICY IF EXISTS tenant_isolation_org_rule_pack_installations ON org_rule_pack_installations;
CREATE POLICY tenant_isolation_org_rule_pack_installations
  ON org_rule_pack_installations
  FOR ALL
  USING (app.tenant_matches(org_id))
  WITH CHECK (app.tenant_matches(org_id));

DROP POLICY IF EXISTS tenant_isolation_github_installations ON github_installations;
CREATE POLICY tenant_isolation_github_installations
  ON github_installations
  FOR ALL
  USING (app.tenant_matches(org_id))
  WITH CHECK (app.tenant_matches(org_id));

DROP POLICY IF EXISTS tenant_isolation_slack_installations ON slack_installations;
CREATE POLICY tenant_isolation_slack_installations
  ON slack_installations
  FOR ALL
  USING (app.tenant_matches(org_id))
  WITH CHECK (app.tenant_matches(org_id));

DROP POLICY IF EXISTS tenant_isolation_audit_logs ON audit_logs;
CREATE POLICY tenant_isolation_audit_logs
  ON audit_logs
  FOR ALL
  USING (app.tenant_matches(org_id))
  WITH CHECK (app.tenant_matches(org_id));

COMMENT ON FUNCTION app.current_org_id() IS
  'Tenant RLS context. Set app.current_org_id inside a transaction before using a non-owner app role.';

COMMENT ON FUNCTION app.is_service_context() IS
  'Internal service bypass switch for audited migrations/jobs that intentionally cross tenant boundaries.';
