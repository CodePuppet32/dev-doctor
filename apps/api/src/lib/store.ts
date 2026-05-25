import { PrismaClient, type Prisma } from "@prisma/client";
import type { CheckRunPayload } from "@devdoctor/shared-types";
import {
  calculateProjectHealth,
  deriveRunStatus,
  stackTagsFromPayload,
  summarizeResults,
  topFailures,
  type HealthSummary,
  type MetricResult,
  type MetricRun,
  type TopFailure,
} from "./health.js";

export interface OrganizationRecord {
  id: string;
  org_id: string;
  name: string;
  slug: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectRecord {
  id: string;
  org_id: string;
  name: string;
  slug: string;
  created_at: string;
  updated_at: string;
}

export interface UserRecord {
  id: string;
  email: string;
  display_name?: string | null;
  created_at: string;
  updated_at: string;
}

export interface MembershipRecord {
  id: string;
  org_id: string;
  user_id: string;
  role: string;
  created_at: string;
  updated_at: string;
  user?: UserRecord;
}

export interface ProjectTokenRecord {
  id: string;
  org_id: string;
  project_id: string;
  name: string;
  token_hash: string;
  prefix: string;
  last_four: string;
  scopes: string[];
  expires_at?: string | null;
  revoked_at?: string | null;
  last_used_at?: string | null;
  created_by_user_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CliDeviceCodeRecord {
  id: string;
  device_code_hash: string;
  user_code_hash: string;
  user_code_prefix: string;
  status: "pending" | "approved" | "consumed";
  user_id?: string | null;
  org_id?: string | null;
  expires_at: string;
  interval_seconds: number;
  last_polled_at?: string | null;
  approved_at?: string | null;
  consumed_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CliSessionRecord {
  id: string;
  user_id: string;
  token_hash: string;
  prefix: string;
  scopes: string[];
  expires_at: string;
  revoked_at?: string | null;
  last_used_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuditLogRecord {
  id: string;
  org_id: string;
  project_id?: string | null;
  actor_user_id?: string | null;
  actor_type: string;
  actor_id?: string | null;
  auth_method?: string | null;
  action: string;
  target_type: string;
  target_id?: string | null;
  metadata: Record<string, unknown>;
  request_id?: string | null;
  created_at: string;
}

export interface CheckRunQuery {
  providerId?: string;
  status?: string;
  severity?: string;
  runType?: string;
  profile?: string;
  branch?: string;
  category?: string;
  from?: string;
  to?: string;
  limit?: number;
  sort?: "created_at_asc" | "created_at_desc";
}

export interface CheckRunRecord {
  id: string;
  org_id: string;
  project_id: string;
  run_id: string;
  run_type: string;
  status: string;
  project_slug: string;
  profile_name?: string | null;
  branch?: string | null;
  commit_sha?: string | null;
  cli_version?: string | null;
  os?: string | null;
  arch?: string | null;
  duration_ms?: number | null;
  summary: Record<string, number>;
  providers: unknown[];
  rule_packs: unknown[];
  capabilities: string[];
  stack_tags: string[];
  ecosystem_metadata?: unknown;
  started_at: string;
  completed_at: string;
  created_at: string;
  results?: CheckResultRecord[];
}

export interface CheckResultRecord {
  id: string;
  check_run_id: string;
  check_id: string;
  provider_id?: string | null;
  provider_type?: string | null;
  rule_pack_id?: string | null;
  category: string;
  status: string;
  severity: string;
  message: string;
  duration_ms?: number | null;
  fix_available: boolean;
  fix_risk?: string | null;
  evidence: unknown[];
  capabilities: string[];
}

export interface OrgDashboard {
  totalProjects: number;
  projectsWithRecentFailures: number;
  averageSetupHealth: number | null;
  topFailures: TopFailure[];
  recentRuns: CheckRunRecord[];
}

export interface CheckRunStore {
  listOrganizations(): Promise<OrganizationRecord[]>;
  createOrganization(input: {
    name: string;
    slug: string;
  }): Promise<OrganizationRecord>;
  getOrganization(orgId: string): Promise<OrganizationRecord | null>;
  listProjects(orgId: string): Promise<ProjectRecord[]>;
  createProject(
    orgId: string,
    input: { name: string; slug: string },
  ): Promise<ProjectRecord | null>;
  getProject(orgId: string, projectId: string): Promise<ProjectRecord | null>;
  createUser(input: {
    email: string;
    displayName?: string;
  }): Promise<UserRecord>;
  upsertUserByEmail(input: {
    email: string;
    displayName?: string;
  }): Promise<UserRecord>;
  getUser(userId: string): Promise<UserRecord | null>;
  listUserMemberships(userId: string): Promise<MembershipRecord[]>;
  listOrgMembers(orgId: string): Promise<MembershipRecord[] | null>;
  upsertMembership(input: {
    orgId: string;
    userId: string;
    role: string;
  }): Promise<MembershipRecord | null>;
  createProjectToken(
    orgId: string,
    projectId: string,
    input: {
      name: string;
      tokenHash: string;
      prefix: string;
      lastFour: string;
      scopes: string[];
      expiresAt?: string | null;
      createdByUserId?: string | null;
    },
  ): Promise<ProjectTokenRecord | null>;
  listProjectTokens(
    orgId: string,
    projectId: string,
  ): Promise<ProjectTokenRecord[] | null>;
  findProjectTokenByHash(tokenHash: string): Promise<ProjectTokenRecord | null>;
  recordProjectTokenUse(tokenId: string): Promise<void>;
  revokeProjectToken(
    orgId: string,
    projectId: string,
    tokenId: string,
  ): Promise<ProjectTokenRecord | null>;
  createCliDeviceCode(input: {
    deviceCodeHash: string;
    userCodeHash: string;
    userCodePrefix: string;
    expiresAt: string;
    intervalSeconds: number;
  }): Promise<CliDeviceCodeRecord>;
  findCliDeviceCodeByDeviceHash(
    deviceCodeHash: string,
  ): Promise<CliDeviceCodeRecord | null>;
  findCliDeviceCodeByUserHash(
    userCodeHash: string,
  ): Promise<CliDeviceCodeRecord | null>;
  markCliDeviceCodePolled(id: string): Promise<CliDeviceCodeRecord | null>;
  approveCliDeviceCode(input: {
    id: string;
    userId: string;
    orgId?: string | null;
  }): Promise<CliDeviceCodeRecord | null>;
  consumeCliDeviceCode(id: string): Promise<CliDeviceCodeRecord | null>;
  createCliSession(input: {
    userId: string;
    tokenHash: string;
    prefix: string;
    scopes: string[];
    expiresAt: string;
  }): Promise<CliSessionRecord>;
  findCliSessionByHash(tokenHash: string): Promise<CliSessionRecord | null>;
  recordCliSessionUse(sessionId: string): Promise<void>;
  revokeCliSession(sessionId: string): Promise<CliSessionRecord | null>;
  createAuditLog(input: {
    orgId: string;
    projectId?: string | null;
    actorUserId?: string | null;
    actorType: string;
    actorId?: string | null;
    authMethod?: string | null;
    action: string;
    targetType: string;
    targetId?: string | null;
    metadata?: Record<string, unknown>;
    requestId?: string | null;
  }): Promise<AuditLogRecord | null>;
  listAuditLogs(orgId: string): Promise<AuditLogRecord[] | null>;
  createCheckRun(
    orgId: string,
    projectId: string,
    payload: CheckRunPayload,
  ): Promise<{ checkRun: CheckRunRecord; idempotent: boolean } | null>;
  listCheckRuns(
    orgId: string,
    projectId: string,
    query?: CheckRunQuery,
  ): Promise<CheckRunRecord[]>;
  getCheckRun(
    orgId: string,
    projectId: string,
    runId: string,
  ): Promise<CheckRunRecord | null>;
  projectHealth(
    orgId: string,
    projectId: string,
    query?: CheckRunQuery,
  ): Promise<HealthSummary | null>;
  projectTopFailures(
    orgId: string,
    projectId: string,
    query?: CheckRunQuery,
  ): Promise<TopFailure[] | null>;
  projectStack(orgId: string, projectId: string): Promise<string[] | null>;
  orgDashboard(orgId: string): Promise<OrgDashboard | null>;
  readiness?(): Promise<Record<string, string>>;
  close?(): Promise<void>;
}

export type MemoryStore = CheckRunStore;

export function createDefaultStore(): CheckRunStore {
  const storeMode =
    process.env.DEVDOCTOR_STORE ?? process.env.DEVDOCTOR_API_STORE;
  const requiresPersistence =
    process.env.NODE_ENV === "production" ||
    process.env.DEVDOCTOR_REQUIRE_PERSISTENCE === "true" ||
    process.env.DEVDOCTOR_HOSTED_BETA === "true";

  if (process.env.NODE_ENV === "test") {
    return createMemoryStore();
  }
  if (storeMode === "memory") {
    if (requiresPersistence) {
      throw new Error(
        "Refusing to use the memory store when persistence is required.",
      );
    }
    console.warn(
      "DevDoctor API is using the in-memory store. Data, tokens, and audit logs will be lost on restart.",
    );
    return createMemoryStore();
  }
  if (storeMode && storeMode !== "prisma") {
    throw new Error(`Unsupported DEVDOCTOR_STORE value: ${storeMode}`);
  }
  if (!process.env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is required unless NODE_ENV=test or DEVDOCTOR_STORE=memory is explicitly set outside production.",
    );
  }
  assertRuntimeDatabaseUrlSafety();
  return createPrismaStore();
}

export function assertRuntimeDatabaseUrlSafety(): void {
  const requiresNonOwnerRole =
    process.env.NODE_ENV === "production" ||
    process.env.DEVDOCTOR_HOSTED_BETA === "true";
  if (!requiresNonOwnerRole) {
    return;
  }
  if (process.env.DEVDOCTOR_ALLOW_OWNER_DATABASE_URL_IN_PRODUCTION === "1") {
    return;
  }
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    return;
  }
  const runtime = parseDatabaseUrl(databaseUrl, "DATABASE_URL");
  const blockedRuntimeUsers = new Set([
    "postgres",
    "root",
    "admin",
    "rdsadmin",
    "supabase_admin",
    "neondb_owner",
    "devdoctor_owner",
    "devdoctor_migrate",
  ]);
  if (blockedRuntimeUsers.has(runtime.username.toLowerCase())) {
    throw new Error(
      "DATABASE_URL appears to use an owner/admin database role. Hosted or production runtime must use a non-owner app role.",
    );
  }
  if (process.env.DATABASE_URL_MIGRATE) {
    const migrate = parseDatabaseUrl(
      process.env.DATABASE_URL_MIGRATE,
      "DATABASE_URL_MIGRATE",
    );
    if (
      runtime.username === migrate.username ||
      runtime.normalizedUrl === migrate.normalizedUrl
    ) {
      throw new Error(
        "DATABASE_URL must be a separate non-owner app role and must not match DATABASE_URL_MIGRATE.",
      );
    }
  }
}

function parseDatabaseUrl(
  value: string,
  envName: string,
): { username: string; normalizedUrl: string } {
  try {
    const url = new URL(value);
    const normalized = new URL(value);
    normalized.password = "";
    return {
      username: decodeURIComponent(url.username),
      normalizedUrl: normalized.toString(),
    };
  } catch {
    throw new Error(`${envName} must be a valid PostgreSQL URL.`);
  }
}

export function createPrismaStore(prisma = new PrismaClient()): CheckRunStore {
  return new PrismaStore(prisma);
}

export function createMemoryStore(): MemoryStore {
  return new InMemoryStore();
}

export function nowIso(): string {
  return new Date().toISOString();
}

class InMemoryStore implements CheckRunStore {
  private readonly organizations = new Map<string, OrganizationRecord>();
  private readonly projects = new Map<string, ProjectRecord>();
  private readonly checkRuns = new Map<string, CheckRunRecord>();
  private readonly users = new Map<string, UserRecord>();
  private readonly memberships = new Map<string, MembershipRecord>();
  private readonly projectTokens = new Map<string, ProjectTokenRecord>();
  private readonly deviceCodes = new Map<string, CliDeviceCodeRecord>();
  private readonly cliSessions = new Map<string, CliSessionRecord>();
  private readonly auditLogs = new Map<string, AuditLogRecord>();

  async listOrganizations(): Promise<OrganizationRecord[]> {
    return Array.from(this.organizations.values());
  }

  async createOrganization(input: {
    name: string;
    slug: string;
  }): Promise<OrganizationRecord> {
    const id = crypto.randomUUID();
    const timestamp = nowIso();
    const organization = {
      id,
      org_id: id,
      name: input.name,
      slug: input.slug,
      created_at: timestamp,
      updated_at: timestamp,
    };
    this.organizations.set(id, organization);
    return organization;
  }

  async getOrganization(orgId: string): Promise<OrganizationRecord | null> {
    return this.organizations.get(orgId) ?? null;
  }

  async listProjects(orgId: string): Promise<ProjectRecord[]> {
    return Array.from(this.projects.values()).filter(
      (project) => project.org_id === orgId,
    );
  }

  async createProject(
    orgId: string,
    input: { name: string; slug: string },
  ): Promise<ProjectRecord | null> {
    if (!this.organizations.has(orgId)) {
      return null;
    }
    const timestamp = nowIso();
    const project = {
      id: crypto.randomUUID(),
      org_id: orgId,
      name: input.name,
      slug: input.slug,
      created_at: timestamp,
      updated_at: timestamp,
    };
    this.projects.set(project.id, project);
    return project;
  }

  async getProject(
    orgId: string,
    projectId: string,
  ): Promise<ProjectRecord | null> {
    const project = this.projects.get(projectId);
    if (!project || project.org_id !== orgId) {
      return null;
    }
    return project;
  }

  async createUser(input: {
    email: string;
    displayName?: string;
  }): Promise<UserRecord> {
    const timestamp = nowIso();
    const user = {
      id: crypto.randomUUID(),
      email: input.email,
      display_name: input.displayName ?? null,
      created_at: timestamp,
      updated_at: timestamp,
    };
    this.users.set(user.id, user);
    return user;
  }

  async upsertUserByEmail(input: {
    email: string;
    displayName?: string;
  }): Promise<UserRecord> {
    const existing = Array.from(this.users.values()).find(
      (user) => user.email === input.email,
    );
    if (existing) {
      if (input.displayName && existing.display_name !== input.displayName) {
        existing.display_name = input.displayName;
        existing.updated_at = nowIso();
      }
      return existing;
    }
    return this.createUser(input);
  }

  async getUser(userId: string): Promise<UserRecord | null> {
    return this.users.get(userId) ?? null;
  }

  async listUserMemberships(userId: string): Promise<MembershipRecord[]> {
    return Array.from(this.memberships.values()).filter(
      (membership) => membership.user_id === userId,
    );
  }

  async listOrgMembers(orgId: string): Promise<MembershipRecord[] | null> {
    if (!(await this.getOrganization(orgId))) {
      return null;
    }
    return Array.from(this.memberships.values())
      .filter((membership) => membership.org_id === orgId)
      .map((membership) => ({
        ...membership,
        user: this.users.get(membership.user_id),
      }));
  }

  async upsertMembership(input: {
    orgId: string;
    userId: string;
    role: string;
  }): Promise<MembershipRecord | null> {
    if (
      !(await this.getOrganization(input.orgId)) ||
      !(await this.getUser(input.userId))
    ) {
      return null;
    }
    const key = `${input.orgId}:${input.userId}`;
    const existing = this.memberships.get(key);
    if (existing) {
      existing.role = input.role;
      existing.updated_at = nowIso();
      return existing;
    }
    const timestamp = nowIso();
    const membership = {
      id: crypto.randomUUID(),
      org_id: input.orgId,
      user_id: input.userId,
      role: input.role,
      created_at: timestamp,
      updated_at: timestamp,
    };
    this.memberships.set(key, membership);
    return membership;
  }

  async createProjectToken(
    orgId: string,
    projectId: string,
    input: {
      name: string;
      tokenHash: string;
      prefix: string;
      lastFour: string;
      scopes: string[];
      expiresAt?: string | null;
      createdByUserId?: string | null;
    },
  ): Promise<ProjectTokenRecord | null> {
    if (!(await this.getProject(orgId, projectId))) {
      return null;
    }
    const timestamp = nowIso();
    const token = {
      id: crypto.randomUUID(),
      org_id: orgId,
      project_id: projectId,
      name: input.name,
      token_hash: input.tokenHash,
      prefix: input.prefix,
      last_four: input.lastFour,
      scopes: input.scopes,
      expires_at: input.expiresAt ?? null,
      revoked_at: null,
      last_used_at: null,
      created_by_user_id: input.createdByUserId ?? null,
      created_at: timestamp,
      updated_at: timestamp,
    };
    this.projectTokens.set(token.id, token);
    return token;
  }

  async listProjectTokens(
    orgId: string,
    projectId: string,
  ): Promise<ProjectTokenRecord[] | null> {
    if (!(await this.getProject(orgId, projectId))) {
      return null;
    }
    return Array.from(this.projectTokens.values())
      .filter(
        (token) => token.org_id === orgId && token.project_id === projectId,
      )
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async findProjectTokenByHash(
    tokenHash: string,
  ): Promise<ProjectTokenRecord | null> {
    return (
      Array.from(this.projectTokens.values()).find(
        (token) => token.token_hash === tokenHash,
      ) ?? null
    );
  }

  async recordProjectTokenUse(tokenId: string): Promise<void> {
    const token = this.projectTokens.get(tokenId);
    if (token) {
      token.last_used_at = nowIso();
      token.updated_at = token.last_used_at;
    }
  }

  async revokeProjectToken(
    orgId: string,
    projectId: string,
    tokenId: string,
  ): Promise<ProjectTokenRecord | null> {
    const token = this.projectTokens.get(tokenId);
    if (!token || token.org_id !== orgId || token.project_id !== projectId) {
      return null;
    }
    token.revoked_at = token.revoked_at ?? nowIso();
    token.updated_at = token.revoked_at;
    return token;
  }

  async createCliDeviceCode(input: {
    deviceCodeHash: string;
    userCodeHash: string;
    userCodePrefix: string;
    expiresAt: string;
    intervalSeconds: number;
  }): Promise<CliDeviceCodeRecord> {
    const timestamp = nowIso();
    const record = {
      id: crypto.randomUUID(),
      device_code_hash: input.deviceCodeHash,
      user_code_hash: input.userCodeHash,
      user_code_prefix: input.userCodePrefix,
      status: "pending" as const,
      user_id: null,
      org_id: null,
      expires_at: input.expiresAt,
      interval_seconds: input.intervalSeconds,
      last_polled_at: null,
      approved_at: null,
      consumed_at: null,
      created_at: timestamp,
      updated_at: timestamp,
    };
    this.deviceCodes.set(record.id, record);
    return record;
  }

  async findCliDeviceCodeByDeviceHash(
    deviceCodeHash: string,
  ): Promise<CliDeviceCodeRecord | null> {
    return (
      Array.from(this.deviceCodes.values()).find(
        (record) => record.device_code_hash === deviceCodeHash,
      ) ?? null
    );
  }

  async findCliDeviceCodeByUserHash(
    userCodeHash: string,
  ): Promise<CliDeviceCodeRecord | null> {
    return (
      Array.from(this.deviceCodes.values()).find(
        (record) => record.user_code_hash === userCodeHash,
      ) ?? null
    );
  }

  async markCliDeviceCodePolled(
    id: string,
  ): Promise<CliDeviceCodeRecord | null> {
    const record = this.deviceCodes.get(id);
    if (!record) {
      return null;
    }
    record.last_polled_at = nowIso();
    record.updated_at = record.last_polled_at;
    return record;
  }

  async approveCliDeviceCode(input: {
    id: string;
    userId: string;
    orgId?: string | null;
  }): Promise<CliDeviceCodeRecord | null> {
    const record = this.deviceCodes.get(input.id);
    if (!record || record.status !== "pending") {
      return null;
    }
    record.status = "approved";
    record.user_id = input.userId;
    record.org_id = input.orgId ?? null;
    record.approved_at = nowIso();
    record.updated_at = record.approved_at;
    return record;
  }

  async consumeCliDeviceCode(id: string): Promise<CliDeviceCodeRecord | null> {
    const record = this.deviceCodes.get(id);
    if (!record || record.status !== "approved") {
      return null;
    }
    record.status = "consumed";
    record.consumed_at = nowIso();
    record.updated_at = record.consumed_at;
    return record;
  }

  async createCliSession(input: {
    userId: string;
    tokenHash: string;
    prefix: string;
    scopes: string[];
    expiresAt: string;
  }): Promise<CliSessionRecord> {
    const timestamp = nowIso();
    const session = {
      id: crypto.randomUUID(),
      user_id: input.userId,
      token_hash: input.tokenHash,
      prefix: input.prefix,
      scopes: input.scopes,
      expires_at: input.expiresAt,
      revoked_at: null,
      last_used_at: null,
      created_at: timestamp,
      updated_at: timestamp,
    };
    this.cliSessions.set(session.id, session);
    return session;
  }

  async findCliSessionByHash(
    tokenHash: string,
  ): Promise<CliSessionRecord | null> {
    return (
      Array.from(this.cliSessions.values()).find(
        (session) => session.token_hash === tokenHash,
      ) ?? null
    );
  }

  async recordCliSessionUse(sessionId: string): Promise<void> {
    const session = this.cliSessions.get(sessionId);
    if (session) {
      session.last_used_at = nowIso();
      session.updated_at = session.last_used_at;
    }
  }

  async revokeCliSession(sessionId: string): Promise<CliSessionRecord | null> {
    const session = this.cliSessions.get(sessionId);
    if (!session) {
      return null;
    }
    session.revoked_at = session.revoked_at ?? nowIso();
    session.updated_at = session.revoked_at;
    return session;
  }

  async createAuditLog(input: {
    orgId: string;
    projectId?: string | null;
    actorUserId?: string | null;
    actorType: string;
    actorId?: string | null;
    authMethod?: string | null;
    action: string;
    targetType: string;
    targetId?: string | null;
    metadata?: Record<string, unknown>;
    requestId?: string | null;
  }): Promise<AuditLogRecord | null> {
    if (!(await this.getOrganization(input.orgId))) {
      return null;
    }
    const record = {
      id: crypto.randomUUID(),
      org_id: input.orgId,
      project_id: input.projectId ?? null,
      actor_user_id: input.actorUserId ?? null,
      actor_type: input.actorType,
      actor_id: input.actorId ?? null,
      auth_method: input.authMethod ?? null,
      action: input.action,
      target_type: input.targetType,
      target_id: input.targetId ?? null,
      metadata: input.metadata ?? {},
      request_id: input.requestId ?? null,
      created_at: nowIso(),
    };
    this.auditLogs.set(record.id, record);
    return record;
  }

  async listAuditLogs(orgId: string): Promise<AuditLogRecord[] | null> {
    if (!(await this.getOrganization(orgId))) {
      return null;
    }
    return Array.from(this.auditLogs.values())
      .filter((record) => record.org_id === orgId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async createCheckRun(
    orgId: string,
    projectId: string,
    payload: CheckRunPayload,
  ): Promise<{ checkRun: CheckRunRecord; idempotent: boolean } | null> {
    const project = await this.getProject(orgId, projectId);
    if (!project) {
      return null;
    }
    const key = `${orgId}:${projectId}:${payload.runId}`;
    const existing = this.checkRuns.get(key);
    if (existing) {
      return { checkRun: existing, idempotent: true };
    }
    const checkRun = buildCheckRunRecord(
      orgId,
      projectId,
      project.slug,
      payload,
    );
    this.checkRuns.set(key, checkRun);
    return { checkRun, idempotent: false };
  }

  async listCheckRuns(
    orgId: string,
    projectId: string,
    query: CheckRunQuery = {},
  ): Promise<CheckRunRecord[]> {
    return Array.from(this.checkRuns.values())
      .filter((run) => run.org_id === orgId && run.project_id === projectId)
      .filter((run) => checkRunMatchesQuery(run, query))
      .sort((a, b) =>
        query.sort === "created_at_asc"
          ? a.created_at.localeCompare(b.created_at)
          : b.created_at.localeCompare(a.created_at),
      )
      .slice(0, query.limit ?? 50);
  }

  async getCheckRun(
    orgId: string,
    projectId: string,
    runId: string,
  ): Promise<CheckRunRecord | null> {
    return (
      Array.from(this.checkRuns.values()).find(
        (run) =>
          run.org_id === orgId &&
          run.project_id === projectId &&
          (run.run_id === runId || run.id === runId),
      ) ?? null
    );
  }

  async projectHealth(
    orgId: string,
    projectId: string,
    query: CheckRunQuery = {},
  ): Promise<HealthSummary | null> {
    if (!(await this.getProject(orgId, projectId))) {
      return null;
    }
    const runs = await this.listCheckRuns(orgId, projectId, query);
    return calculateProjectHealth(
      runs.map(toMetricRun),
      runs.flatMap((run) =>
        (run.results ?? []).map((result) => toMetricResult(run.id, result)),
      ),
      unique(runs.flatMap((run) => run.stack_tags)),
    );
  }

  async projectTopFailures(
    orgId: string,
    projectId: string,
    query: CheckRunQuery = {},
  ): Promise<TopFailure[] | null> {
    if (!(await this.getProject(orgId, projectId))) {
      return null;
    }
    const runs = await this.listCheckRuns(orgId, projectId, query);
    return topFailures(
      runs.flatMap((run) =>
        (run.results ?? []).map((result) => toMetricResult(run.id, result)),
      ),
    );
  }

  async projectStack(
    orgId: string,
    projectId: string,
  ): Promise<string[] | null> {
    if (!(await this.getProject(orgId, projectId))) {
      return null;
    }
    const runs = await this.listCheckRuns(orgId, projectId);
    return unique(runs.flatMap((run) => run.stack_tags));
  }

  async orgDashboard(orgId: string): Promise<OrgDashboard | null> {
    if (!(await this.getOrganization(orgId))) {
      return null;
    }
    const projects = await this.listProjects(orgId);
    const runs = Array.from(this.checkRuns.values()).filter(
      (run) => run.org_id === orgId,
    );
    const health = await Promise.all(
      projects.map((project) => this.projectHealth(orgId, project.id)),
    );
    const scored = health.filter(
      (item): item is HealthSummary => item !== null && item.score !== null,
    );
    const average =
      scored.length === 0
        ? null
        : Math.round(
            scored.reduce((total, item) => total + (item.score ?? 0), 0) /
              scored.length,
          );
    return {
      totalProjects: projects.length,
      projectsWithRecentFailures: health.filter(
        (item) => item?.status === "warning" || item?.status === "failing",
      ).length,
      averageSetupHealth: average,
      topFailures: topFailures(
        runs.flatMap((run) =>
          (run.results ?? []).map((result) => toMetricResult(run.id, result)),
        ),
      ),
      recentRuns: runs
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, 10),
    };
  }

  async readiness(): Promise<Record<string, string>> {
    return { db: "memory" };
  }
}

class PrismaStore implements CheckRunStore {
  constructor(private readonly prisma: PrismaClient) {}

  async close(): Promise<void> {
    await this.prisma.$disconnect();
  }

  private async withOrgContext<T>(
    orgId: string,
    operation: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.current_org_id', ${orgId}, true)`;
      return operation(tx);
    });
  }

  private async withServiceContext<T>(
    operation: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.service_context', 'true', true)`;
      return operation(tx);
    });
  }

  async listOrganizations(): Promise<OrganizationRecord[]> {
    const rows = await this.withServiceContext((tx) => {
      return tx.organization.findMany({
        orderBy: { created_at: "desc" },
      });
    });
    return rows.map(toOrganizationRecord);
  }

  async createOrganization(input: {
    name: string;
    slug: string;
  }): Promise<OrganizationRecord> {
    const row = await this.withServiceContext((tx) => {
      return tx.organization.create({
        data: { name: input.name, slug: input.slug },
      });
    });
    return toOrganizationRecord(row);
  }

  async getOrganization(orgId: string): Promise<OrganizationRecord | null> {
    const row = await this.withOrgContext(orgId, (tx) => {
      return tx.organization.findUnique({
        where: { org_id: orgId },
      });
    });
    return row ? toOrganizationRecord(row) : null;
  }

  async listProjects(orgId: string): Promise<ProjectRecord[]> {
    const rows = await this.withOrgContext(orgId, (tx) => {
      return tx.project.findMany({
        where: { org_id: orgId },
        orderBy: { created_at: "desc" },
      });
    });
    return rows.map(toProjectRecord);
  }

  async createProject(
    orgId: string,
    input: { name: string; slug: string },
  ): Promise<ProjectRecord | null> {
    const row = await this.withOrgContext(orgId, async (tx) => {
      const org = await tx.organization.findUnique({
        where: { org_id: orgId },
      });
      if (!org) {
        return null;
      }
      return tx.project.create({
        data: { org_id: orgId, name: input.name, slug: input.slug },
      });
    });
    return row ? toProjectRecord(row) : null;
  }

  async getProject(
    orgId: string,
    projectId: string,
  ): Promise<ProjectRecord | null> {
    const row = await this.withOrgContext(orgId, (tx) => {
      return tx.project.findFirst({
        where: { id: projectId, org_id: orgId },
      });
    });
    return row ? toProjectRecord(row) : null;
  }

  async createUser(input: {
    email: string;
    displayName?: string;
  }): Promise<UserRecord> {
    const row = await this.prisma.user.create({
      data: { email: input.email, display_name: input.displayName },
    });
    return toUserRecord(row);
  }

  async upsertUserByEmail(input: {
    email: string;
    displayName?: string;
  }): Promise<UserRecord> {
    const row = await this.prisma.user.upsert({
      where: { email: input.email },
      create: { email: input.email, display_name: input.displayName },
      update: input.displayName ? { display_name: input.displayName } : {},
    });
    return toUserRecord(row);
  }

  async getUser(userId: string): Promise<UserRecord | null> {
    const row = await this.prisma.user.findUnique({ where: { id: userId } });
    return row ? toUserRecord(row) : null;
  }

  async listUserMemberships(userId: string): Promise<MembershipRecord[]> {
    const rows = await this.withServiceContext((tx) => {
      return tx.membership.findMany({
        where: { user_id: userId },
      });
    });
    return rows.map(toMembershipRecord);
  }

  async listOrgMembers(orgId: string): Promise<MembershipRecord[] | null> {
    const rows = await this.withOrgContext(orgId, async (tx) => {
      const org = await tx.organization.findUnique({
        where: { org_id: orgId },
      });
      if (!org) {
        return null;
      }
      return tx.membership.findMany({
        where: { org_id: orgId },
        include: { user: true },
        orderBy: { created_at: "asc" },
      });
    });
    return (
      rows?.map((row) => ({
        ...toMembershipRecord(row),
        user: toUserRecord(row.user),
      })) ?? null
    );
  }

  async upsertMembership(input: {
    orgId: string;
    userId: string;
    role: string;
  }): Promise<MembershipRecord | null> {
    const row = await this.withOrgContext(input.orgId, async (tx) => {
      const [org, user] = await Promise.all([
        tx.organization.findUnique({ where: { org_id: input.orgId } }),
        tx.user.findUnique({ where: { id: input.userId } }),
      ]);
      if (!org || !user) {
        return null;
      }
      return tx.membership.upsert({
        where: {
          org_id_user_id: { org_id: input.orgId, user_id: input.userId },
        },
        create: {
          org_id: input.orgId,
          user_id: input.userId,
          role: input.role,
        },
        update: { role: input.role },
      });
    });
    return row ? toMembershipRecord(row) : null;
  }

  async createProjectToken(
    orgId: string,
    projectId: string,
    input: {
      name: string;
      tokenHash: string;
      prefix: string;
      lastFour: string;
      scopes: string[];
      expiresAt?: string | null;
      createdByUserId?: string | null;
    },
  ): Promise<ProjectTokenRecord | null> {
    const row = await this.withOrgContext(orgId, async (tx) => {
      const project = await tx.project.findFirst({
        where: { id: projectId, org_id: orgId },
      });
      if (!project) {
        return null;
      }
      return tx.projectToken.create({
        data: {
          org_id: orgId,
          project_id: projectId,
          name: input.name,
          token_hash: input.tokenHash,
          prefix: input.prefix,
          last_four: input.lastFour,
          scopes: input.scopes as Prisma.InputJsonValue,
          expires_at: input.expiresAt ? new Date(input.expiresAt) : null,
          created_by_user_id: input.createdByUserId ?? null,
        },
      });
    });
    return row ? toProjectTokenRecord(row) : null;
  }

  async listProjectTokens(
    orgId: string,
    projectId: string,
  ): Promise<ProjectTokenRecord[] | null> {
    const rows = await this.withOrgContext(orgId, async (tx) => {
      const project = await tx.project.findFirst({
        where: { id: projectId, org_id: orgId },
      });
      if (!project) {
        return null;
      }
      return tx.projectToken.findMany({
        where: { org_id: orgId, project_id: projectId },
        orderBy: { created_at: "desc" },
      });
    });
    return rows?.map(toProjectTokenRecord) ?? null;
  }

  async findProjectTokenByHash(
    tokenHash: string,
  ): Promise<ProjectTokenRecord | null> {
    const row = await this.withServiceContext((tx) => {
      return tx.projectToken.findUnique({
        where: { token_hash: tokenHash },
      });
    });
    return row ? toProjectTokenRecord(row) : null;
  }

  async recordProjectTokenUse(tokenId: string): Promise<void> {
    await this.withServiceContext(async (tx) => {
      await tx.projectToken.update({
        where: { id: tokenId },
        data: { last_used_at: new Date() },
      });
    });
  }

  async revokeProjectToken(
    orgId: string,
    projectId: string,
    tokenId: string,
  ): Promise<ProjectTokenRecord | null> {
    const row = await this.withOrgContext(orgId, async (tx) => {
      const existing = await tx.projectToken.findFirst({
        where: { id: tokenId, org_id: orgId, project_id: projectId },
      });
      if (!existing) {
        return null;
      }
      return tx.projectToken.update({
        where: { id: tokenId },
        data: { revoked_at: existing.revoked_at ?? new Date() },
      });
    });
    return row ? toProjectTokenRecord(row) : null;
  }

  async createCliDeviceCode(input: {
    deviceCodeHash: string;
    userCodeHash: string;
    userCodePrefix: string;
    expiresAt: string;
    intervalSeconds: number;
  }): Promise<CliDeviceCodeRecord> {
    const row = await this.prisma.cliDeviceCode.create({
      data: {
        device_code_hash: input.deviceCodeHash,
        user_code_hash: input.userCodeHash,
        user_code_prefix: input.userCodePrefix,
        expires_at: new Date(input.expiresAt),
        interval_seconds: input.intervalSeconds,
      },
    });
    return toCliDeviceCodeRecord(row);
  }

  async findCliDeviceCodeByDeviceHash(
    deviceCodeHash: string,
  ): Promise<CliDeviceCodeRecord | null> {
    const row = await this.withServiceContext((tx) => {
      return tx.cliDeviceCode.findUnique({
        where: { device_code_hash: deviceCodeHash },
      });
    });
    return row ? toCliDeviceCodeRecord(row) : null;
  }

  async findCliDeviceCodeByUserHash(
    userCodeHash: string,
  ): Promise<CliDeviceCodeRecord | null> {
    const row = await this.withServiceContext((tx) => {
      return tx.cliDeviceCode.findUnique({
        where: { user_code_hash: userCodeHash },
      });
    });
    return row ? toCliDeviceCodeRecord(row) : null;
  }

  async markCliDeviceCodePolled(
    id: string,
  ): Promise<CliDeviceCodeRecord | null> {
    const row = await this.withServiceContext((tx) => {
      return tx.cliDeviceCode.update({
        where: { id },
        data: { last_polled_at: new Date() },
      });
    });
    return toCliDeviceCodeRecord(row);
  }

  async approveCliDeviceCode(input: {
    id: string;
    userId: string;
    orgId?: string | null;
  }): Promise<CliDeviceCodeRecord | null> {
    const run = input.orgId
      ? <T>(operation: (tx: Prisma.TransactionClient) => Promise<T>) =>
          this.withOrgContext(input.orgId!, operation)
      : <T>(operation: (tx: Prisma.TransactionClient) => Promise<T>) =>
          this.withServiceContext(operation);
    const row = await run(async (tx) => {
      const existing = await tx.cliDeviceCode.findUnique({
        where: { id: input.id },
      });
      if (!existing || existing.status !== "pending") {
        return null;
      }
      return tx.cliDeviceCode.update({
        where: { id: input.id },
        data: {
          status: "approved",
          user_id: input.userId,
          org_id: input.orgId ?? null,
          approved_at: new Date(),
        },
      });
    });
    return row ? toCliDeviceCodeRecord(row) : null;
  }

  async consumeCliDeviceCode(id: string): Promise<CliDeviceCodeRecord | null> {
    const row = await this.withServiceContext(async (tx) => {
      const existing = await tx.cliDeviceCode.findUnique({
        where: { id },
      });
      if (!existing || existing.status !== "approved") {
        return null;
      }
      return tx.cliDeviceCode.update({
        where: { id },
        data: { status: "consumed", consumed_at: new Date() },
      });
    });
    return row ? toCliDeviceCodeRecord(row) : null;
  }

  async createCliSession(input: {
    userId: string;
    tokenHash: string;
    prefix: string;
    scopes: string[];
    expiresAt: string;
  }): Promise<CliSessionRecord> {
    const row = await this.prisma.cliSession.create({
      data: {
        user_id: input.userId,
        token_hash: input.tokenHash,
        prefix: input.prefix,
        scopes: input.scopes as Prisma.InputJsonValue,
        expires_at: new Date(input.expiresAt),
      },
    });
    return toCliSessionRecord(row);
  }

  async findCliSessionByHash(
    tokenHash: string,
  ): Promise<CliSessionRecord | null> {
    const row = await this.prisma.cliSession.findUnique({
      where: { token_hash: tokenHash },
    });
    return row ? toCliSessionRecord(row) : null;
  }

  async recordCliSessionUse(sessionId: string): Promise<void> {
    await this.prisma.cliSession.update({
      where: { id: sessionId },
      data: { last_used_at: new Date() },
    });
  }

  async revokeCliSession(sessionId: string): Promise<CliSessionRecord | null> {
    const existing = await this.prisma.cliSession.findUnique({
      where: { id: sessionId },
    });
    if (!existing) {
      return null;
    }
    const row = await this.prisma.cliSession.update({
      where: { id: sessionId },
      data: { revoked_at: existing.revoked_at ?? new Date() },
    });
    return toCliSessionRecord(row);
  }

  async createAuditLog(input: {
    orgId: string;
    projectId?: string | null;
    actorUserId?: string | null;
    actorType: string;
    actorId?: string | null;
    authMethod?: string | null;
    action: string;
    targetType: string;
    targetId?: string | null;
    metadata?: Record<string, unknown>;
    requestId?: string | null;
  }): Promise<AuditLogRecord | null> {
    if (!isUuid(input.orgId)) {
      return null;
    }
    const row = await this.withOrgContext(input.orgId, async (tx) => {
      const org = await tx.organization.findUnique({
        where: { org_id: input.orgId },
      });
      if (!org) {
        return null;
      }
      return tx.auditLog.create({
        data: {
          org_id: input.orgId,
          project_id: input.projectId ?? null,
          actor_user_id: input.actorUserId ?? null,
          actor_type: input.actorType,
          actor_id: input.actorId ?? null,
          auth_method: input.authMethod ?? null,
          action: input.action,
          target_type: input.targetType,
          target_id: input.targetId ?? null,
          metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
          request_id: input.requestId ?? null,
        },
      });
    });
    return row ? toAuditLogRecord(row) : null;
  }

  async listAuditLogs(orgId: string): Promise<AuditLogRecord[] | null> {
    const rows = await this.withOrgContext(orgId, async (tx) => {
      const org = await tx.organization.findUnique({
        where: { org_id: orgId },
      });
      if (!org) {
        return null;
      }
      return tx.auditLog.findMany({
        where: { org_id: orgId },
        orderBy: { created_at: "desc" },
      });
    });
    return rows?.map(toAuditLogRecord) ?? null;
  }

  async createCheckRun(
    orgId: string,
    projectId: string,
    payload: CheckRunPayload,
  ): Promise<{ checkRun: CheckRunRecord; idempotent: boolean } | null> {
    return this.withOrgContext(orgId, async (tx) => {
      const project = await tx.project.findFirst({
        where: { id: projectId, org_id: orgId },
      });
      if (!project) {
        return null;
      }
      const existing = await tx.checkRun.findUnique({
        where: {
          org_id_project_id_run_id: {
            org_id: orgId,
            project_id: projectId,
            run_id: payload.runId,
          },
        },
        include: { results: true },
      });
      if (existing) {
        return {
          checkRun: toCheckRunRecord(existing, project.slug),
          idempotent: true,
        };
      }

      const stackTags = stackTagsFromPayload(payload);
      const status = deriveRunStatus(payload.results);
      const summary = payload.summary ?? summarizeResults(payload.results);
      const run = await tx.checkRun.create({
        data: {
          org_id: orgId,
          project_id: projectId,
          run_id: payload.runId,
          source: payload.source,
          run_type: payload.runType ?? "check",
          status,
          config_version: payload.configVersion,
          profile_name: payload.profileName,
          branch: payload.branch,
          commit_sha: payload.commitSha,
          cli_version: payload.cliVersion,
          os: payload.os,
          arch: payload.arch,
          duration_ms: payload.durationMs,
          summary: summary as Prisma.InputJsonValue,
          providers: (payload.providers ?? []) as Prisma.InputJsonValue,
          rule_packs: (payload.rulePacks ??
            []) as unknown as Prisma.InputJsonValue,
          capabilities: (payload.capabilities ?? []) as Prisma.InputJsonValue,
          stack_tags: stackTags as Prisma.InputJsonValue,
          ecosystem_metadata: (payload.ecosystem ??
            {}) as Prisma.InputJsonValue,
          started_at: new Date(payload.startedAt),
          completed_at: new Date(payload.completedAt),
        },
      });
      await tx.checkResult.createMany({
        data: payload.results.map((result) => ({
          org_id: orgId,
          project_id: projectId,
          check_run_id: run.id,
          check_id: result.checkId,
          provider_id: result.providerId,
          provider_type: result.providerType,
          rule_pack_id: result.rulePackId,
          capabilities: (result.capabilities ?? []) as Prisma.InputJsonValue,
          category: result.category ?? categoryFromCheckId(result.checkId),
          status: result.status,
          severity: result.severity,
          message: result.message,
          duration_ms: result.durationMs,
          fix_available: result.fixAvailable ?? false,
          fix_risk: result.fixRisk,
          evidence: result.evidence as unknown as Prisma.InputJsonValue,
        })),
      });
      for (const tag of stackTags) {
        await tx.projectStackTag.upsert({
          where: {
            org_id_project_id_tag_source: {
              org_id: orgId,
              project_id: projectId,
              tag,
              source: "check_run",
            },
          },
          create: {
            org_id: orgId,
            project_id: projectId,
            tag,
            source: "check_run",
          },
          update: {},
        });
      }
      const checkRun = await tx.checkRun.findUniqueOrThrow({
        where: { id: run.id },
        include: { results: true },
      });
      return {
        checkRun: toCheckRunRecord(checkRun, project.slug),
        idempotent: false,
      };
    });
  }

  async listCheckRuns(
    orgId: string,
    projectId: string,
    query: CheckRunQuery = {},
  ): Promise<CheckRunRecord[]> {
    return this.withOrgContext(orgId, async (tx) => {
      const project = await tx.project.findFirst({
        where: { id: projectId, org_id: orgId },
      });
      if (!project) {
        return [];
      }
      const rows = await tx.checkRun.findMany({
        where: checkRunPrismaWhere(orgId, projectId, query),
        include: { results: true },
        orderBy: {
          created_at: query.sort === "created_at_asc" ? "asc" : "desc",
        },
        take: query.limit ?? 50,
      });
      return rows.map((row) => toCheckRunRecord(row, project.slug));
    });
  }

  async getCheckRun(
    orgId: string,
    projectId: string,
    runId: string,
  ): Promise<CheckRunRecord | null> {
    return this.withOrgContext(orgId, async (tx) => {
      const project = await tx.project.findFirst({
        where: { id: projectId, org_id: orgId },
      });
      if (!project) {
        return null;
      }
      const row = await tx.checkRun.findFirst({
        where: {
          org_id: orgId,
          project_id: projectId,
          OR: isUuid(runId)
            ? [{ id: runId }, { run_id: runId }]
            : [{ run_id: runId }],
        },
        include: { results: true },
      });
      return row ? toCheckRunRecord(row, project.slug) : null;
    });
  }

  async projectHealth(
    orgId: string,
    projectId: string,
    query: CheckRunQuery = {},
  ): Promise<HealthSummary | null> {
    if (!(await this.getProject(orgId, projectId))) {
      return null;
    }
    const runs = await this.listCheckRuns(orgId, projectId, query);
    return calculateProjectHealth(
      runs.map(toMetricRun),
      runs.flatMap((run) =>
        (run.results ?? []).map((result) => toMetricResult(run.id, result)),
      ),
      unique(runs.flatMap((run) => run.stack_tags)),
    );
  }

  async projectTopFailures(
    orgId: string,
    projectId: string,
    query: CheckRunQuery = {},
  ): Promise<TopFailure[] | null> {
    if (!(await this.getProject(orgId, projectId))) {
      return null;
    }
    const runs = await this.listCheckRuns(orgId, projectId, query);
    return topFailures(
      runs.flatMap((run) =>
        (run.results ?? []).map((result) => toMetricResult(run.id, result)),
      ),
    );
  }

  async projectStack(
    orgId: string,
    projectId: string,
  ): Promise<string[] | null> {
    const tags = await this.withOrgContext(orgId, async (tx) => {
      const project = await tx.project.findFirst({
        where: { id: projectId, org_id: orgId },
      });
      if (!project) {
        return null;
      }
      return tx.projectStackTag.findMany({
        where: { org_id: orgId, project_id: projectId },
        orderBy: { tag: "asc" },
      });
    });
    return tags ? unique(tags.map((tag) => tag.tag)) : null;
  }

  async orgDashboard(orgId: string): Promise<OrgDashboard | null> {
    return this.withOrgContext(orgId, async (tx) => {
      const org = await tx.organization.findUnique({
        where: { org_id: orgId },
      });
      if (!org) {
        return null;
      }
      const projects = await tx.project.findMany({
        where: { org_id: orgId },
        orderBy: { created_at: "desc" },
      });
      const runs = await tx.checkRun.findMany({
        where: { org_id: orgId },
        include: { results: true, project: true },
        orderBy: { created_at: "desc" },
        take: 100,
      });
      const health = projects.map((project) => {
        const projectRuns = runs
          .filter((run) => run.project_id === project.id)
          .map((run) => toCheckRunRecord(run, project.slug));
        return calculateProjectHealth(
          projectRuns.map(toMetricRun),
          projectRuns.flatMap((run) =>
            (run.results ?? []).map((result) => toMetricResult(run.id, result)),
          ),
          unique(projectRuns.flatMap((run) => run.stack_tags)),
        );
      });
      const scored = health.filter(
        (item): item is HealthSummary => item !== null && item.score !== null,
      );
      const average =
        scored.length === 0
          ? null
          : Math.round(
              scored.reduce((total, item) => total + (item.score ?? 0), 0) /
                scored.length,
            );
      return {
        totalProjects: projects.length,
        projectsWithRecentFailures: health.filter(
          (item) => item?.status === "warning" || item?.status === "failing",
        ).length,
        averageSetupHealth: average,
        topFailures: topFailures(
          runs.flatMap((run) =>
            run.results.map((result) =>
              toMetricResult(run.id, toCheckResultRecord(result)),
            ),
          ),
        ),
        recentRuns: runs
          .map((run) => toCheckRunRecord(run, run.project.slug))
          .slice(0, 10),
      };
    });
  }

  async readiness(): Promise<Record<string, string>> {
    const rows = await this.prisma.$queryRaw<Array<{ current_user: string }>>`
      SELECT current_user
    `;
    return {
      db: "ok",
      runtimeDbRole: classifyDatabaseRole(rows[0]?.current_user ?? "unknown"),
    };
  }
}

function buildCheckRunRecord(
  orgId: string,
  projectId: string,
  projectSlug: string,
  payload: CheckRunPayload,
): CheckRunRecord {
  const id = crypto.randomUUID();
  const stackTags = stackTagsFromPayload(payload);
  const summary = payload.summary ?? summarizeResults(payload.results);
  return {
    id,
    org_id: orgId,
    project_id: projectId,
    run_id: payload.runId,
    run_type: payload.runType ?? "check",
    status: deriveRunStatus(payload.results),
    project_slug: projectSlug,
    profile_name: payload.profileName ?? null,
    branch: payload.branch ?? null,
    commit_sha: payload.commitSha ?? null,
    cli_version: payload.cliVersion ?? null,
    os: payload.os ?? null,
    arch: payload.arch ?? null,
    duration_ms: payload.durationMs ?? null,
    summary,
    providers: payload.providers ?? [],
    rule_packs: payload.rulePacks ?? [],
    capabilities: payload.capabilities ?? [],
    stack_tags: stackTags,
    ecosystem_metadata: payload.ecosystem ?? {},
    started_at: payload.startedAt,
    completed_at: payload.completedAt,
    created_at: nowIso(),
    results: payload.results.map((result) => ({
      id: crypto.randomUUID(),
      check_run_id: id,
      check_id: result.checkId,
      provider_id: result.providerId ?? null,
      provider_type: result.providerType ?? null,
      rule_pack_id: result.rulePackId ?? null,
      capabilities: result.capabilities ?? [],
      category: result.category ?? categoryFromCheckId(result.checkId),
      status: result.status,
      severity: result.severity,
      message: result.message,
      duration_ms: result.durationMs ?? null,
      fix_available: result.fixAvailable ?? false,
      fix_risk: result.fixRisk ?? null,
      evidence: result.evidence,
    })),
  };
}

function toOrganizationRecord(row: {
  org_id: string;
  name: string;
  slug: string;
  created_at: Date;
  updated_at: Date;
}): OrganizationRecord {
  return {
    id: row.org_id,
    org_id: row.org_id,
    name: row.name,
    slug: row.slug,
    created_at: row.created_at.toISOString(),
    updated_at: row.updated_at.toISOString(),
  };
}

function toProjectRecord(row: {
  id: string;
  org_id: string;
  name: string;
  slug: string;
  created_at: Date;
  updated_at: Date;
}): ProjectRecord {
  return {
    id: row.id,
    org_id: row.org_id,
    name: row.name,
    slug: row.slug,
    created_at: row.created_at.toISOString(),
    updated_at: row.updated_at.toISOString(),
  };
}

function toUserRecord(row: {
  id: string;
  email: string;
  display_name: string | null;
  created_at: Date;
  updated_at: Date;
}): UserRecord {
  return {
    id: row.id,
    email: row.email,
    display_name: row.display_name,
    created_at: row.created_at.toISOString(),
    updated_at: row.updated_at.toISOString(),
  };
}

function toMembershipRecord(row: {
  id: string;
  org_id: string;
  user_id: string;
  role: string;
  created_at: Date;
  updated_at: Date;
}): MembershipRecord {
  return {
    id: row.id,
    org_id: row.org_id,
    user_id: row.user_id,
    role: row.role,
    created_at: row.created_at.toISOString(),
    updated_at: row.updated_at.toISOString(),
  };
}

function toProjectTokenRecord(row: {
  id: string;
  org_id: string;
  project_id: string;
  name: string;
  token_hash: string;
  prefix: string;
  last_four: string;
  scopes: Prisma.JsonValue;
  expires_at: Date | null;
  revoked_at: Date | null;
  last_used_at: Date | null;
  created_by_user_id: string | null;
  created_at: Date;
  updated_at: Date;
}): ProjectTokenRecord {
  return {
    id: row.id,
    org_id: row.org_id,
    project_id: row.project_id,
    name: row.name,
    token_hash: row.token_hash,
    prefix: row.prefix,
    last_four: row.last_four,
    scopes: jsonStringArray(row.scopes),
    expires_at: row.expires_at?.toISOString() ?? null,
    revoked_at: row.revoked_at?.toISOString() ?? null,
    last_used_at: row.last_used_at?.toISOString() ?? null,
    created_by_user_id: row.created_by_user_id,
    created_at: row.created_at.toISOString(),
    updated_at: row.updated_at.toISOString(),
  };
}

function toCliDeviceCodeRecord(row: {
  id: string;
  device_code_hash: string;
  user_code_hash: string;
  user_code_prefix: string;
  status: string;
  user_id: string | null;
  org_id: string | null;
  expires_at: Date;
  interval_seconds: number;
  last_polled_at: Date | null;
  approved_at: Date | null;
  consumed_at: Date | null;
  created_at: Date;
  updated_at: Date;
}): CliDeviceCodeRecord {
  return {
    id: row.id,
    device_code_hash: row.device_code_hash,
    user_code_hash: row.user_code_hash,
    user_code_prefix: row.user_code_prefix,
    status:
      row.status === "approved" || row.status === "consumed"
        ? row.status
        : "pending",
    user_id: row.user_id,
    org_id: row.org_id,
    expires_at: row.expires_at.toISOString(),
    interval_seconds: row.interval_seconds,
    last_polled_at: row.last_polled_at?.toISOString() ?? null,
    approved_at: row.approved_at?.toISOString() ?? null,
    consumed_at: row.consumed_at?.toISOString() ?? null,
    created_at: row.created_at.toISOString(),
    updated_at: row.updated_at.toISOString(),
  };
}

function toCliSessionRecord(row: {
  id: string;
  user_id: string;
  token_hash: string;
  prefix: string;
  scopes: Prisma.JsonValue;
  expires_at: Date;
  revoked_at: Date | null;
  last_used_at: Date | null;
  created_at: Date;
  updated_at: Date;
}): CliSessionRecord {
  return {
    id: row.id,
    user_id: row.user_id,
    token_hash: row.token_hash,
    prefix: row.prefix,
    scopes: jsonStringArray(row.scopes),
    expires_at: row.expires_at.toISOString(),
    revoked_at: row.revoked_at?.toISOString() ?? null,
    last_used_at: row.last_used_at?.toISOString() ?? null,
    created_at: row.created_at.toISOString(),
    updated_at: row.updated_at.toISOString(),
  };
}

function toAuditLogRecord(row: {
  id: string;
  org_id: string;
  project_id: string | null;
  actor_user_id: string | null;
  actor_type: string;
  actor_id: string | null;
  auth_method: string | null;
  action: string;
  target_type: string;
  target_id: string | null;
  metadata: Prisma.JsonValue;
  request_id: string | null;
  created_at: Date;
}): AuditLogRecord {
  return {
    id: row.id,
    org_id: row.org_id,
    project_id: row.project_id,
    actor_user_id: row.actor_user_id,
    actor_type: row.actor_type,
    actor_id: row.actor_id,
    auth_method: row.auth_method,
    action: row.action,
    target_type: row.target_type,
    target_id: row.target_id,
    metadata: jsonUnknownRecord(row.metadata),
    request_id: row.request_id,
    created_at: row.created_at.toISOString(),
  };
}

function toCheckRunRecord(
  row: Prisma.CheckRunGetPayload<{ include: { results: true } }>,
  projectSlug: string,
): CheckRunRecord {
  return {
    id: row.id,
    org_id: row.org_id,
    project_id: row.project_id,
    run_id: row.run_id,
    run_type: row.run_type,
    status: row.status,
    project_slug: projectSlug,
    profile_name: row.profile_name,
    branch: row.branch,
    commit_sha: row.commit_sha,
    cli_version: row.cli_version,
    os: row.os,
    arch: row.arch,
    duration_ms: row.duration_ms,
    summary: jsonRecord(row.summary),
    providers: jsonArray(row.providers),
    rule_packs: jsonArray(row.rule_packs),
    capabilities: jsonStringArray(row.capabilities),
    stack_tags: jsonStringArray(row.stack_tags),
    ecosystem_metadata: row.ecosystem_metadata,
    started_at: row.started_at.toISOString(),
    completed_at: row.completed_at.toISOString(),
    created_at: row.created_at.toISOString(),
    results: row.results.map(toCheckResultRecord),
  };
}

function toCheckResultRecord(row: {
  id: string;
  check_run_id: string;
  check_id: string;
  provider_id: string | null;
  provider_type: string | null;
  rule_pack_id: string | null;
  capabilities: Prisma.JsonValue | null;
  category: string;
  status: string;
  severity: string;
  message: string;
  duration_ms: number | null;
  fix_available: boolean;
  fix_risk: string | null;
  evidence: Prisma.JsonValue;
}): CheckResultRecord {
  return {
    id: row.id,
    check_run_id: row.check_run_id,
    check_id: row.check_id,
    provider_id: row.provider_id,
    provider_type: row.provider_type,
    rule_pack_id: row.rule_pack_id,
    capabilities: jsonStringArray(row.capabilities),
    category: row.category,
    status: row.status,
    severity: row.severity,
    message: row.message,
    duration_ms: row.duration_ms,
    fix_available: row.fix_available,
    fix_risk: row.fix_risk,
    evidence: jsonArray(row.evidence),
  };
}

function toMetricRun(run: CheckRunRecord): MetricRun {
  return {
    id: run.id,
    runId: run.run_id,
    runType: run.run_type,
    status: run.status,
    profileName: run.profile_name,
    startedAt: run.started_at,
    completedAt: run.completed_at,
    createdAt: run.created_at,
    summary: run.summary,
    providers: run.providers
      .map((provider) =>
        provider && typeof provider === "object" && "id" in provider
          ? String((provider as { id: unknown }).id)
          : "",
      )
      .filter(Boolean),
    stackTags: run.stack_tags,
  };
}

function toMetricResult(
  runInternalId: string,
  result: CheckResultRecord,
): MetricResult {
  return {
    runInternalId,
    checkId: result.check_id,
    providerId: result.provider_id,
    category: result.category,
    status: result.status,
    severity: result.severity,
  };
}

function jsonArray(value: Prisma.JsonValue | null | undefined): unknown[] {
  return Array.isArray(value) ? value : [];
}

function jsonStringArray(value: Prisma.JsonValue | null | undefined): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === "string");
}

function jsonRecord(
  value: Prisma.JsonValue | null | undefined,
): Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  const out: Record<string, number> = {};
  for (const [key, item] of Object.entries(value)) {
    if (typeof item === "number") {
      out[key] = item;
    }
  }
  return out;
}

function jsonUnknownRecord(
  value: Prisma.JsonValue | null | undefined,
): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  return Object.fromEntries(Object.entries(value));
}

function unique(values: string[]): string[] {
  return Array.from(new Set(values)).sort();
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function categoryFromCheckId(checkId: string): string {
  const [category] = checkId.split(".");
  return category || "general";
}

function checkRunMatchesQuery(
  run: CheckRunRecord,
  query: CheckRunQuery,
): boolean {
  if (query.status && run.status !== query.status) {
    return false;
  }
  if (query.runType && run.run_type !== query.runType) {
    return false;
  }
  if (query.profile && (run.profile_name ?? "default") !== query.profile) {
    return false;
  }
  if (query.branch && run.branch !== query.branch) {
    return false;
  }
  if (query.from && run.started_at < query.from) {
    return false;
  }
  if (query.to && run.started_at > query.to) {
    return false;
  }
  const results = run.results ?? [];
  if (
    query.providerId &&
    !results.some((result) => result.provider_id === query.providerId)
  ) {
    return false;
  }
  if (
    query.severity &&
    !results.some((result) => result.severity === query.severity)
  ) {
    return false;
  }
  if (
    query.category &&
    !results.some((result) => result.category === query.category)
  ) {
    return false;
  }
  return true;
}

function checkRunPrismaWhere(
  orgId: string,
  projectId: string,
  query: CheckRunQuery,
): Prisma.CheckRunWhereInput {
  const where: Prisma.CheckRunWhereInput = {
    org_id: orgId,
    project_id: projectId,
  };
  if (query.status) {
    where.status = query.status;
  }
  if (query.runType) {
    where.run_type = query.runType;
  }
  if (query.profile) {
    where.profile_name = query.profile === "default" ? null : query.profile;
  }
  if (query.branch) {
    where.branch = query.branch;
  }
  if (query.from || query.to) {
    where.started_at = {
      ...(query.from ? { gte: new Date(query.from) } : {}),
      ...(query.to ? { lte: new Date(query.to) } : {}),
    };
  }
  const resultFilters: Prisma.CheckResultWhereInput = {};
  if (query.providerId) {
    resultFilters.provider_id = query.providerId;
  }
  if (query.severity) {
    resultFilters.severity = query.severity;
  }
  if (query.category) {
    resultFilters.category = query.category;
  }
  if (Object.keys(resultFilters).length > 0) {
    where.results = { some: resultFilters };
  }
  return where;
}

function classifyDatabaseRole(role: string): string {
  if (
    /^(postgres|root|admin|rdsadmin|supabase_admin|neondb_owner|devdoctor_owner|devdoctor_migrate)$/i.test(
      role,
    )
  ) {
    return "owner_or_migration";
  }
  if (/app|runtime/i.test(role)) {
    return "non_owner_runtime";
  }
  return "non_owner_or_unknown";
}
