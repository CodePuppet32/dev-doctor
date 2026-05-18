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
  createCheckRun(
    orgId: string,
    projectId: string,
    payload: CheckRunPayload,
  ): Promise<{ checkRun: CheckRunRecord; idempotent: boolean } | null>;
  listCheckRuns(orgId: string, projectId: string): Promise<CheckRunRecord[]>;
  getCheckRun(
    orgId: string,
    projectId: string,
    runId: string,
  ): Promise<CheckRunRecord | null>;
  projectHealth(
    orgId: string,
    projectId: string,
  ): Promise<HealthSummary | null>;
  projectTopFailures(
    orgId: string,
    projectId: string,
  ): Promise<TopFailure[] | null>;
  projectStack(orgId: string, projectId: string): Promise<string[] | null>;
  orgDashboard(orgId: string): Promise<OrgDashboard | null>;
  close?(): Promise<void>;
}

export type MemoryStore = CheckRunStore;

export function createDefaultStore(): CheckRunStore {
  if (
    process.env.NODE_ENV === "test" ||
    process.env.DEVDOCTOR_API_STORE === "memory"
  ) {
    return createMemoryStore();
  }
  if (!process.env.DATABASE_URL) {
    return createMemoryStore();
  }
  return createPrismaStore();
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
  ): Promise<CheckRunRecord[]> {
    return Array.from(this.checkRuns.values())
      .filter((run) => run.org_id === orgId && run.project_id === projectId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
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
  ): Promise<HealthSummary | null> {
    if (!(await this.getProject(orgId, projectId))) {
      return null;
    }
    const runs = await this.listCheckRuns(orgId, projectId);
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
  ): Promise<TopFailure[] | null> {
    if (!(await this.getProject(orgId, projectId))) {
      return null;
    }
    const runs = await this.listCheckRuns(orgId, projectId);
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
}

class PrismaStore implements CheckRunStore {
  constructor(private readonly prisma: PrismaClient) {}

  async close(): Promise<void> {
    await this.prisma.$disconnect();
  }

  async listOrganizations(): Promise<OrganizationRecord[]> {
    const rows = await this.prisma.organization.findMany({
      orderBy: { created_at: "desc" },
    });
    return rows.map(toOrganizationRecord);
  }

  async createOrganization(input: {
    name: string;
    slug: string;
  }): Promise<OrganizationRecord> {
    const row = await this.prisma.organization.create({
      data: { name: input.name, slug: input.slug },
    });
    return toOrganizationRecord(row);
  }

  async getOrganization(orgId: string): Promise<OrganizationRecord | null> {
    const row = await this.prisma.organization.findUnique({
      where: { org_id: orgId },
    });
    return row ? toOrganizationRecord(row) : null;
  }

  async listProjects(orgId: string): Promise<ProjectRecord[]> {
    const rows = await this.prisma.project.findMany({
      where: { org_id: orgId },
      orderBy: { created_at: "desc" },
    });
    return rows.map(toProjectRecord);
  }

  async createProject(
    orgId: string,
    input: { name: string; slug: string },
  ): Promise<ProjectRecord | null> {
    const org = await this.getOrganization(orgId);
    if (!org) {
      return null;
    }
    const row = await this.prisma.project.create({
      data: { org_id: orgId, name: input.name, slug: input.slug },
    });
    return toProjectRecord(row);
  }

  async getProject(
    orgId: string,
    projectId: string,
  ): Promise<ProjectRecord | null> {
    const row = await this.prisma.project.findFirst({
      where: { id: projectId, org_id: orgId },
    });
    return row ? toProjectRecord(row) : null;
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
    const existing = await this.prisma.checkRun.findUnique({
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
    const checkRun = await this.prisma.$transaction(async (tx) => {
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
      return tx.checkRun.findUniqueOrThrow({
        where: { id: run.id },
        include: { results: true },
      });
    });
    return {
      checkRun: toCheckRunRecord(checkRun, project.slug),
      idempotent: false,
    };
  }

  async listCheckRuns(
    orgId: string,
    projectId: string,
  ): Promise<CheckRunRecord[]> {
    const project = await this.getProject(orgId, projectId);
    if (!project) {
      return [];
    }
    const rows = await this.prisma.checkRun.findMany({
      where: { org_id: orgId, project_id: projectId },
      include: { results: true },
      orderBy: { created_at: "desc" },
    });
    return rows.map((row) => toCheckRunRecord(row, project.slug));
  }

  async getCheckRun(
    orgId: string,
    projectId: string,
    runId: string,
  ): Promise<CheckRunRecord | null> {
    const project = await this.getProject(orgId, projectId);
    if (!project) {
      return null;
    }
    const row = await this.prisma.checkRun.findFirst({
      where: {
        org_id: orgId,
        project_id: projectId,
        OR: [{ id: runId }, { run_id: runId }],
      },
      include: { results: true },
    });
    return row ? toCheckRunRecord(row, project.slug) : null;
  }

  async projectHealth(
    orgId: string,
    projectId: string,
  ): Promise<HealthSummary | null> {
    const runs = await this.listCheckRuns(orgId, projectId);
    if (!(await this.getProject(orgId, projectId))) {
      return null;
    }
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
  ): Promise<TopFailure[] | null> {
    if (!(await this.getProject(orgId, projectId))) {
      return null;
    }
    const runs = await this.listCheckRuns(orgId, projectId);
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
    const tags = await this.prisma.projectStackTag.findMany({
      where: { org_id: orgId, project_id: projectId },
      orderBy: { tag: "asc" },
    });
    return unique(tags.map((tag) => tag.tag));
  }

  async orgDashboard(orgId: string): Promise<OrgDashboard | null> {
    if (!(await this.getOrganization(orgId))) {
      return null;
    }
    const projects = await this.listProjects(orgId);
    const runs = await this.prisma.checkRun.findMany({
      where: { org_id: orgId },
      include: { results: true, project: true },
      orderBy: { created_at: "desc" },
      take: 100,
    });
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
          run.results.map((result) =>
            toMetricResult(run.id, toCheckResultRecord(result)),
          ),
        ),
      ),
      recentRuns: runs
        .map((run) => toCheckRunRecord(run, run.project.slug))
        .slice(0, 10),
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

function unique(values: string[]): string[] {
  return Array.from(new Set(values)).sort();
}

function categoryFromCheckId(checkId: string): string {
  const [category] = checkId.split(".");
  return category || "general";
}
