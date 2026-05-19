import { PrismaClient } from "@prisma/client";
import { createHmac } from "node:crypto";

const prisma = new PrismaClient();

export const demoOrgId = "00000000-0000-4000-8000-000000000001";
export const demoProjectIds = {
  nodeDocker: "00000000-0000-4000-8000-000000000101",
  fastapi: "00000000-0000-4000-8000-000000000102",
  django: "00000000-0000-4000-8000-000000000103",
};
export const demoProjectToken =
  "ddp_local_demo_token_please_rotate_1234567890abcdef";

async function main() {
  await prisma.organization.upsert({
    where: { org_id: demoOrgId },
    create: {
      org_id: demoOrgId,
      name: "DevDoctor Demo",
      slug: "devdoctor-demo",
    },
    update: { name: "DevDoctor Demo" },
  });

  for (const [slug, id] of Object.entries(demoProjectIds)) {
    await prisma.project.upsert({
      where: { id },
      create: {
        id,
        org_id: demoOrgId,
        name: slug.replace(/-/g, " "),
        slug,
      },
      update: {},
    });
  }

  await prisma.projectToken.upsert({
    where: { token_hash: hashToken(demoProjectToken) },
    create: {
      org_id: demoOrgId,
      project_id: demoProjectIds.nodeDocker,
      name: "local demo upload",
      token_hash: hashToken(demoProjectToken),
      prefix: demoProjectToken.slice(0, 12),
      last_four: demoProjectToken.slice(-4),
      scopes: ["check_run:write", "project:read", "project:health:read"],
    },
    update: {
      revoked_at: null,
      scopes: ["check_run:write", "project:read", "project:health:read"],
    },
  });

  await seedRun(demoProjectIds.nodeDocker, "node-docker-compose", {
    providers: [
      { id: "node", type: "language_runtime", version: "0.1.0" },
      { id: "package_managers", type: "package_manager", version: "0.1.0" },
      { id: "docker_compose", type: "service_runtime", version: "0.1.0" },
      { id: "env_files", type: "environment", version: "0.1.0" },
    ],
    stackTags: ["Node", "pnpm", "Docker Compose", "env files", "Git"],
    results: [
      result("node.version", "node", "runtime", "pass", "error"),
      result("docker.running", "docker_compose", "services", "fail", "error"),
      result("env.required", "env_files", "environment", "fail", "error"),
    ],
  });

  await seedRun(demoProjectIds.fastapi, "python-fastapi-uv", {
    providers: [
      { id: "python_runtime", type: "language_runtime", version: "0.1.0" },
      {
        id: "python_package_manager",
        type: "package_manager",
        version: "0.1.0",
      },
      { id: "python_framework", type: "test", version: "0.1.0" },
    ],
    stackTags: ["Python", "uv", "FastAPI", "env files"],
    results: [
      result("python.version", "python_runtime", "runtime", "pass", "error"),
      result(
        "python.venv.exists",
        "python_environment",
        "environment",
        "fail",
        "error",
      ),
      result(
        "python.fastapi.detected",
        "python_framework",
        "framework",
        "pass",
        "info",
      ),
    ],
  });

  console.log(
    JSON.stringify(
      {
        orgId: demoOrgId,
        projects: demoProjectIds,
        projectToken: demoProjectToken,
      },
      null,
      2,
    ),
  );
}

async function seedRun(
  projectId: string,
  projectSlug: string,
  input: {
    providers: Array<{ id: string; type: string; version: string }>;
    stackTags: string[];
    results: Array<ReturnType<typeof result>>;
  },
) {
  const runId = `seed-${projectSlug}`;
  const status = input.results.some((item) => item.status === "fail")
    ? "fail"
    : "pass";
  const summary = input.results.reduce<Record<string, number>>((acc, item) => {
    acc[item.status] = (acc[item.status] ?? 0) + 1;
    return acc;
  }, {});

  const run = await prisma.checkRun.upsert({
    where: {
      org_id_project_id_run_id: {
        org_id: demoOrgId,
        project_id: projectId,
        run_id: runId,
      },
    },
    create: {
      org_id: demoOrgId,
      project_id: projectId,
      run_id: runId,
      source: "cli",
      run_type: "check",
      status,
      config_version: 1,
      cli_version: "0.1.0",
      os: "darwin",
      arch: "arm64",
      duration_ms: 120,
      summary,
      providers: input.providers,
      rule_packs: [],
      capabilities: ["process.exec.read_only"],
      stack_tags: input.stackTags,
      ecosystem_metadata: {},
      started_at: new Date("2026-01-01T00:00:00.000Z"),
      completed_at: new Date("2026-01-01T00:00:01.000Z"),
    },
    update: {
      status,
      summary,
      providers: input.providers,
      stack_tags: input.stackTags,
    },
  });

  await prisma.checkResult.deleteMany({ where: { check_run_id: run.id } });
  await prisma.checkResult.createMany({
    data: input.results.map((item) => ({
      org_id: demoOrgId,
      project_id: projectId,
      check_run_id: run.id,
      check_id: item.checkId,
      provider_id: item.providerId,
      category: item.category,
      status: item.status,
      severity: item.severity,
      message: item.message,
      evidence: [],
      capabilities: [],
      fix_available: item.status === "fail",
      fix_risk: item.status === "fail" ? "manual_only" : null,
    })),
  });

  for (const tag of input.stackTags) {
    await prisma.projectStackTag.upsert({
      where: {
        org_id_project_id_tag_source: {
          org_id: demoOrgId,
          project_id: projectId,
          tag,
          source: "seed",
        },
      },
      create: { org_id: demoOrgId, project_id: projectId, tag, source: "seed" },
      update: {},
    });
  }
}

function result(
  checkId: string,
  providerId: string,
  category: string,
  status: "pass" | "fail",
  severity: "info" | "warning" | "error" | "critical",
) {
  return {
    checkId,
    providerId,
    category,
    status,
    severity,
    message: `${checkId} ${status}`,
  };
}

function hashToken(token: string): string {
  const secret = process.env.TOKEN_HASH_SECRET;
  if (!secret) {
    throw new Error("TOKEN_HASH_SECRET is required before seeding tokens.");
  }
  return createHmac("sha256", secret).update(token).digest("hex");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
