import { parse } from "yaml";
import { z } from "zod";
import { fixerRisks, severities } from "@devdoctor/shared-types";

export const knownCheckIds = [
  "node.version",
  "package_manager.detected",
  "package_manager.version",
  "docker.running",
  "docker.compose",
  "docker.compose_service",
  "docker_compose.service_health",
  "env.required",
  "ports.available",
  "git.hooks_installed",
  "postgres.ready",
  "redis.ready",
  "python.project.detected",
  "python.runtime.available",
  "python.version",
  "python.version_source",
  "python.venv.exists",
  "python.venv.active",
  "python.venv.matches_project",
  "python.venv.ignored_by_git",
  "python.package_manager.detected",
  "python.package_manager.available",
  "python.lockfile.present",
  "python.dependencies.installed",
  "python.dependencies.lock_consistent",
  "python.pyproject.present",
  "python.pyproject.valid",
  "python.requires_python.present",
  "python.tooling.configured",
  "python.ruff.configured",
  "python.ruff.available",
  "python.pytest.configured",
  "python.pytest.available",
  "python.typecheck.configured",
  "python.precommit.configured",
  "python.django.detected",
  "python.django.manage_py.present",
  "python.fastapi.detected",
  "python.flask.detected",
  "python.migrations.detected",
  "python.alembic.config_present",
  "python.django.migrations.present",
  "python.migrations.status_command.available",
  "python.workspace.detected",
  "python.workspace.members.detected",
  "python.profile.root.valid",
  "devcontainer.detected",
] as const;

export const knownProviderIds = [
  "node",
  "package_managers",
  "docker_compose",
  "env_files",
  "postgres",
  "redis",
  "git",
  "python_runtime",
  "python_environment",
  "python_package_manager",
  "pyproject",
  "python_quality",
  "python_framework",
  "python_migrations",
  "python_workspace",
] as const;

const knownTopLevelFields = new Set([
  "version",
  "project",
  "requires",
  "providers",
  "rule_packs",
  "profiles",
  "runtime",
  "package_manager",
  "python",
  "services",
  "env",
  "commands",
  "checks",
  "reporting",
]);

const commandSpecBaseSchema = z
  .object({
    argv: z.array(z.string().min(1)).min(1).optional(),
    shell: z.boolean().optional(),
    script: z.string().min(1).optional(),
  })
  .strict();

function validateCommandSpecShape(
  command: z.infer<typeof commandSpecBaseSchema>,
  context: z.RefinementCtx,
): void {
  const hasArgv = Array.isArray(command.argv);
  const hasShell = command.shell === true;
  if (!hasArgv && !hasShell) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "command must specify either argv or explicit shell execution",
    });
  }
  if (hasArgv && hasShell) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "command must not specify both argv and shell",
    });
  }
  if (hasShell && !command.script) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "shell commands must include script",
    });
  }
}

const commandSpecSchema = commandSpecBaseSchema.superRefine(
  validateCommandSpecShape,
);

const pythonQualityCommandSchema = commandSpecBaseSchema
  .extend({
    risk: z.enum(fixerRisks).optional(),
  })
  .superRefine(validateCommandSpecShape);

const pythonManagerSchema = z.enum([
  "auto",
  "uv",
  "poetry",
  "pip",
  "pip_tools",
  "conda",
  "mamba",
  "pdm",
  "hatch",
]);
const pythonAllowedManagerSchema = z.enum([
  "uv",
  "poetry",
  "pip",
  "pip_tools",
  "conda",
  "mamba",
  "pdm",
  "hatch",
]);

export const devdoctorConfigSchema = z
  .object({
    version: z.literal(1),
    project: z
      .object({
        name: z.string().min(1),
        owner: z.string().min(1).optional(),
      })
      .strict(),
    requires: z
      .object({
        devdoctor: z.string().optional(),
        capabilities: z.array(z.string()).default([]),
      })
      .strict()
      .default({ capabilities: [] }),
    runtime: z
      .object({
        node: z
          .object({
            version: z.string().min(1).optional(),
            required: z.boolean().default(false),
            sources: z.array(z.string().min(1)).optional(),
          })
          .strict()
          .optional(),
        python: z
          .object({
            version: z.string().min(1).optional(),
            required: z.boolean().default(false),
            sources: z.array(z.string().min(1)).optional(),
          })
          .strict()
          .optional(),
      })
      .strict()
      .default({}),
    package_manager: z
      .object({
        name: z.enum(["npm", "pnpm", "yarn"]).optional(),
        preferred: z.enum(["npm", "pnpm", "yarn"]).optional(),
        version: z.string().optional(),
        required: z.boolean().default(false),
      })
      .strict()
      .optional(),
    python: z
      .object({
        environment: z
          .object({
            manager: z.enum(["auto", "uv", "venv", "conda"]).default("auto"),
            path: z.string().min(1).default(".venv"),
            require_active: z.boolean().default(false),
          })
          .strict()
          .default({ manager: "auto", path: ".venv", require_active: false }),
        package_manager: z
          .object({
            preferred: pythonManagerSchema.optional(),
            allowed: z.array(pythonAllowedManagerSchema).default([]),
          })
          .strict()
          .default({ allowed: [] }),
        dependency_groups: z
          .object({
            include: z.array(z.string().min(1)).default([]),
          })
          .strict()
          .default({ include: [] }),
        quality: z
          .object({
            lint: z
              .object({
                tool: z.string().min(1).optional(),
                command: pythonQualityCommandSchema.optional(),
              })
              .strict()
              .default({}),
            test: z
              .object({
                tool: z.string().min(1).optional(),
                command: pythonQualityCommandSchema.optional(),
              })
              .strict()
              .default({}),
            typecheck: z
              .object({
                tool: z.string().min(1).optional(),
                command: pythonQualityCommandSchema.optional(),
              })
              .strict()
              .default({}),
          })
          .strict()
          .default({ lint: {}, test: {}, typecheck: {} }),
        frameworks: z
          .object({
            detect: z.array(z.enum(["django", "fastapi", "flask"])).default([]),
          })
          .strict()
          .default({ detect: [] }),
      })
      .strict()
      .default({
        environment: { manager: "auto", path: ".venv", require_active: false },
        package_manager: { allowed: [] },
        dependency_groups: { include: [] },
        quality: { lint: {}, test: {}, typecheck: {} },
        frameworks: { detect: [] },
      }),
    providers: z
      .object({
        enabled: z.array(z.enum(knownProviderIds)).default([]),
      })
      .strict()
      .default({ enabled: [] }),
    rule_packs: z
      .array(
        z
          .object({
            id: z.string().min(1),
            version: z.string().min(1),
            source: z.enum(["builtin", "org_policy", "third_party"]),
          })
          .strict(),
      )
      .default([]),
    profiles: z
      .record(
        z.string(),
        z
          .object({
            root: z.string().min(1),
            providers: z.array(z.enum(knownProviderIds)).default([]),
            checks: z
              .array(
                z
                  .object({
                    id: z.enum(knownCheckIds),
                    severity: z.enum(severities),
                  })
                  .strict(),
              )
              .default([]),
          })
          .strict(),
      )
      .default({}),
    services: z
      .record(
        z.string(),
        z
          .object({
            runtime: z.enum(["docker_compose", "local_process"]).optional(),
            provider: z.enum(["docker_compose", "local_process"]).optional(),
            compose_file: z.string().optional(),
            service: z.string().optional(),
            port: z.number().int().min(1).max(65535).optional(),
            healthcheck: z
              .object({
                command: commandSpecSchema,
                timeout_seconds: z.number().int().positive().optional(),
              })
              .strict()
              .optional(),
          })
          .strict(),
      )
      .default({}),
    env: z
      .object({
        files: z.array(z.string()).default([".env"]),
        example_file: z.string().optional(),
        required: z.array(z.string()).default([]),
        upload_key_names: z.boolean().default(false),
      })
      .strict()
      .default({ files: [".env"], required: [], upload_key_names: false }),
    commands: z
      .record(
        z.string(),
        z
          .object({
            command: commandSpecSchema,
            cwd: z.string().default("."),
            requires_network: z.boolean().default(false),
            risk: z.enum(fixerRisks),
            approval: z
              .enum([
                "not_required",
                "first_run",
                "always",
                "typed",
                "manual_only",
                "every_run",
                "never",
              ])
              .default("every_run"),
          })
          .strict(),
      )
      .default({}),
    checks: z
      .array(
        z
          .object({
            id: z.enum(knownCheckIds),
            severity: z.enum(severities),
          })
          .strict(),
      )
      .default([]),
    reporting: z
      .object({
        upload_results: z.boolean().default(false),
        upload_machine_name: z.boolean().default(false),
        upload_username: z.boolean().default(false),
        upload_env_key_names: z.boolean().default(false),
        upload_dependency_names: z.boolean().default(false),
        api_url: z.string().url().optional(),
        org_id: z.string().min(1).optional(),
        project_id: z.string().min(1).optional(),
        project_slug: z.string().min(1).optional(),
      })
      .strict()
      .default({
        upload_results: false,
        upload_machine_name: false,
        upload_username: false,
        upload_env_key_names: false,
        upload_dependency_names: false,
      }),
  })
  .strict();

export type DevDoctorConfig = z.infer<typeof devdoctorConfigSchema>;

function stripTopLevelExtensions(
  input: Record<string, unknown>,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(input).filter(([key]) => !key.startsWith("x-")),
  );
}

export function validateConfigObject(input: unknown): DevDoctorConfig {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("config must be a YAML object");
  }

  const record = input as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (!knownTopLevelFields.has(key) && !key.startsWith("x-")) {
      throw new Error(`unknown top-level field: ${key}`);
    }
  }

  return devdoctorConfigSchema.parse(stripTopLevelExtensions(record));
}

export function parseAndValidateConfig(yamlText: string): DevDoctorConfig {
  const parsed = parse(yamlText);
  return validateConfigObject(parsed);
}
