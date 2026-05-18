import type { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  checkStatuses,
  providerTypes,
  rulePackSources,
  severities,
  sensitivityClasses,
} from "@devdoctor/shared-types";
import type { CheckRunStore } from "../../lib/store.js";
import { toErrorResponse } from "../../lib/errors.js";

const evidenceSchema = z
  .object({
    key: z.string().min(1),
    value: z.union([z.string(), z.number(), z.boolean(), z.null()]),
    sensitivity: z.enum(sensitivityClasses),
    uploadableByDefault: z.boolean().default(false),
    uploadable_by_default: z.boolean().optional(),
  })
  .transform((value) => ({
    key: value.key,
    value: value.value,
    sensitivity: value.sensitivity,
    uploadableByDefault:
      value.uploadableByDefault ?? value.uploadable_by_default ?? false,
  }));

const checkRunSchema = z.object({
  runId: z.string().min(1),
  source: z.enum(["cli", "ci"]).default("cli"),
  runType: z.enum(["check", "setup", "ci_validate"]).default("check"),
  orgId: z.string().min(1).optional(),
  projectId: z.string().min(1).optional(),
  projectSlug: z.string().min(1),
  configVersion: z.number().int().positive(),
  profileName: z.string().min(1).optional(),
  redactedProjectRoot: z.string().min(1).optional(),
  providers: z
    .array(
      z.object({
        id: z.string().min(1),
        type: z.enum(providerTypes),
        version: z.string().min(1),
      }),
    )
    .optional(),
  rulePacks: z
    .array(
      z.object({
        id: z.string().min(1),
        version: z.string().min(1),
        publisher: z.string().min(1),
        source: z.enum(rulePackSources),
        signatureRequired: z.boolean(),
      }),
    )
    .optional(),
  capabilities: z.array(z.string().min(1)).optional(),
  ecosystem: z.record(z.unknown()).optional(),
  summary: z.record(z.number().int().nonnegative()).optional(),
  cliVersion: z.string().min(1).optional(),
  os: z.string().min(1).optional(),
  arch: z.string().min(1).optional(),
  commitSha: z.string().min(1).optional(),
  branch: z.string().min(1).optional(),
  durationMs: z.number().int().nonnegative().optional(),
  orgPolicy: z
    .object({
      telemetry: z
        .object({
          allowRawOutput: z.boolean().default(false),
          allowSensitiveKeyNames: z.boolean().default(false),
        })
        .default({ allowRawOutput: false, allowSensitiveKeyNames: false }),
    })
    .optional(),
  startedAt: z.string().datetime(),
  completedAt: z.string().datetime(),
  results: z.array(
    z.object({
      checkId: z.string().min(1),
      providerId: z.string().min(1).optional(),
      providerType: z.enum(providerTypes).optional(),
      rulePackId: z.string().min(1).optional(),
      capabilities: z.array(z.string().min(1)).optional(),
      category: z.string().min(1).optional(),
      status: z.enum(checkStatuses),
      severity: z.enum(severities),
      message: z.string().min(1),
      durationMs: z.number().int().nonnegative().optional(),
      fixAvailable: z.boolean().optional(),
      fixRisk: z.string().min(1).optional(),
      evidence: z.array(evidenceSchema),
    }),
  ),
});

const alwaysForbiddenSensitivity = new Set(["secret_value", "blocked"]);
const sensitiveKeyPattern =
  /(^|[_\-.])(secret|token|password|passwd|credential|private[_\-.]?key|database[_\-.]?url|redis[_\-.]?url|dsn|api[_\-.]?key)($|[_\-.])/i;
const dsnPattern =
  /\b(postgres(?:ql)?|mysql|redis|mongodb(?:\+srv)?|amqp|kafka):\/\/[^@\s]+@/i;
const tokenPattern =
  /\b(?:ghp|gho|ghu|ghs|glpat|sk|xox[baprs])-[-A-Za-z0-9_]{12,}\b/;

function containsForbiddenEvidenceValue(
  key: string,
  value: string | number | boolean | null,
): boolean {
  if (typeof value !== "string") {
    return false;
  }
  if (sensitiveKeyPattern.test(key) && value.trim() !== "") {
    return true;
  }
  return dsnPattern.test(value) || tokenPattern.test(value);
}

export async function registerCheckRunRoutes(
  app: FastifyInstance,
  store: CheckRunStore,
): Promise<void> {
  app.post<{ Params: { orgId: string; projectId: string } }>(
    "/v1/orgs/:orgId/projects/:projectId/check-runs",
    async (request, reply) => {
      const payload = checkRunSchema.parse(request.body);
      const telemetryPolicy = payload.orgPolicy?.telemetry ?? {
        allowRawOutput: false,
        allowSensitiveKeyNames: false,
      };
      for (const result of payload.results) {
        for (const evidence of result.evidence) {
          if (
            alwaysForbiddenSensitivity.has(evidence.sensitivity) ||
            (evidence.sensitivity === "raw_output" &&
              !telemetryPolicy.allowRawOutput) ||
            (evidence.sensitivity === "sensitive_key_name" &&
              !telemetryPolicy.allowSensitiveKeyNames) ||
            containsForbiddenEvidenceValue(evidence.key, evidence.value)
          ) {
            return reply.status(400).send(
              toErrorResponse({
                code: "FORBIDDEN_SENSITIVITY",
                message:
                  "Check-run evidence contains a sensitivity class that is not accepted.",
                requestId: request.id,
              }),
            );
          }
        }
      }

      const result = await store.createCheckRun(
        request.params.orgId,
        request.params.projectId,
        payload,
      );
      if (!result) {
        return reply.status(404).send(
          toErrorResponse({
            code: "PROJECT_NOT_FOUND",
            message: "Project was not found or you do not have access.",
            requestId: request.id,
          }),
        );
      }
      return reply.status(result.idempotent ? 200 : 202).send(result);
    },
  );

  app.get<{ Params: { orgId: string; projectId: string } }>(
    "/v1/orgs/:orgId/projects/:projectId/check-runs",
    async (request) => ({
      checkRuns: await store.listCheckRuns(
        request.params.orgId,
        request.params.projectId,
      ),
    }),
  );

  app.get<{ Params: { orgId: string; projectId: string; runId: string } }>(
    "/v1/orgs/:orgId/projects/:projectId/check-runs/:runId",
    async (request, reply) => {
      const run = await store.getCheckRun(
        request.params.orgId,
        request.params.projectId,
        request.params.runId,
      );
      if (!run) {
        return reply.status(404).send(
          toErrorResponse({
            code: "CHECK_RUN_NOT_FOUND",
            message: "Check run was not found or you do not have access.",
            requestId: request.id,
          }),
        );
      }
      return { checkRun: run };
    },
  );

  app.get<{ Params: { orgId: string } }>(
    "/v1/orgs/:orgId/dashboard",
    async (request, reply) => {
      const dashboard = await store.orgDashboard(request.params.orgId);
      if (!dashboard) {
        return reply.status(404).send(
          toErrorResponse({
            code: "ORG_NOT_FOUND",
            message: "Organization was not found or you do not have access.",
            requestId: request.id,
          }),
        );
      }
      return { dashboard };
    },
  );

  app.get<{ Params: { orgId: string; projectId: string } }>(
    "/v1/orgs/:orgId/projects/:projectId/health",
    async (request, reply) => {
      const health = await store.projectHealth(
        request.params.orgId,
        request.params.projectId,
      );
      if (!health) {
        return reply.status(404).send(
          toErrorResponse({
            code: "PROJECT_NOT_FOUND",
            message: "Project was not found or you do not have access.",
            requestId: request.id,
          }),
        );
      }
      return { health };
    },
  );

  app.get<{ Params: { orgId: string; projectId: string } }>(
    "/v1/orgs/:orgId/projects/:projectId/top-failures",
    async (request, reply) => {
      const failures = await store.projectTopFailures(
        request.params.orgId,
        request.params.projectId,
      );
      if (!failures) {
        return reply.status(404).send(
          toErrorResponse({
            code: "PROJECT_NOT_FOUND",
            message: "Project was not found or you do not have access.",
            requestId: request.id,
          }),
        );
      }
      return { failures };
    },
  );

  app.get<{ Params: { orgId: string; projectId: string } }>(
    "/v1/orgs/:orgId/projects/:projectId/stack",
    async (request, reply) => {
      const stack = await store.projectStack(
        request.params.orgId,
        request.params.projectId,
      );
      if (!stack) {
        return reply.status(404).send(
          toErrorResponse({
            code: "PROJECT_NOT_FOUND",
            message: "Project was not found or you do not have access.",
            requestId: request.id,
          }),
        );
      }
      return { stack };
    },
  );
}
