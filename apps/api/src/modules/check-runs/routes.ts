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
import {
  canReadProject,
  canUploadCheckRun,
  requireAuthenticated,
} from "../../lib/authz.js";
import { enforceRateLimit } from "../../lib/rate-limit.js";
import { incrementMetric } from "../../lib/metrics.js";
import { recordAlertableEvent } from "../../lib/alerts.js";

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

const querySchema = z.object({
  provider_id: z.string().min(1).optional(),
  status: z.enum(checkStatuses).optional(),
  severity: z.enum(severities).optional(),
  run_type: z.enum(["check", "setup", "ci_validate"]).optional(),
  profile: z.string().min(1).optional(),
  branch: z.string().min(1).optional(),
  category: z.string().min(1).optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  sort: z.enum(["created_at_asc", "created_at_desc"]).optional(),
});

const alwaysForbiddenSensitivity = new Set(["secret_value", "blocked"]);
const strictBetaTelemetryPolicy = {
  allowRawOutput: false,
  allowSensitiveKeyNames: false,
  allowLocalMachineMetadata: false,
  allowDeveloperIdentifier: false,
};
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
      if (!requireAuthenticated(request, reply)) {
        return;
      }
      if (
        !(await enforceRateLimit(request, reply, {
          bucket: "check-run-upload",
          key: `${request.params.orgId}:${request.params.projectId}:${request.authContext.actor_id}`,
          limit: 120,
          windowMs: 60_000,
        }))
      ) {
        return;
      }
      if (
        !canUploadCheckRun(
          request.authContext,
          request.params.orgId,
          request.params.projectId,
        )
      ) {
        await store.createAuditLog({
          orgId: request.params.orgId,
          projectId: request.params.projectId,
          actorUserId:
            request.authContext.actor_type === "user"
              ? request.authContext.actor_id
              : null,
          actorType: request.authContext.actor_type,
          actorId: request.authContext.actor_id,
          authMethod: request.authContext.auth_method,
          action: "access.forbidden",
          targetType: "check_run",
          metadata: { reason: "missing_check_run_write" },
          requestId: request.id,
        });
        return reply.status(403).send(
          toErrorResponse({
            code: "FORBIDDEN",
            message: "You do not have access to this resource.",
            requestId: request.id,
          }),
        );
      }
      const payload = checkRunSchema.parse(request.body);
      const telemetryPolicy = strictBetaTelemetryPolicy;
      for (const result of payload.results) {
        for (const evidence of result.evidence) {
          if (
            alwaysForbiddenSensitivity.has(evidence.sensitivity) ||
            (evidence.sensitivity === "raw_output" &&
              !telemetryPolicy.allowRawOutput) ||
            (evidence.sensitivity === "sensitive_key_name" &&
              !telemetryPolicy.allowSensitiveKeyNames) ||
            (evidence.sensitivity === "local_machine_metadata" &&
              !telemetryPolicy.allowLocalMachineMetadata) ||
            (evidence.sensitivity === "developer_identifier" &&
              !telemetryPolicy.allowDeveloperIdentifier) ||
            containsForbiddenEvidenceValue(evidence.key, evidence.value)
          ) {
            incrementMetric("devdoctor_check_run_uploads_rejected_total", {
              reason: "forbidden_evidence",
            });
            incrementMetric("devdoctor_evidence_rejections_total", {
              reason: evidence.sensitivity,
            });
            void recordAlertableEvent({
              event: "upload_rejection_spike",
              severity: "warning",
              source: "api.upload",
              message:
                "Check-run upload rejections reached the alert threshold.",
              metadata: {
                reason: "forbidden_evidence",
                sensitivity: evidence.sensitivity,
              },
            });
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
        incrementMetric("devdoctor_check_run_uploads_rejected_total", {
          reason: "project_not_found",
        });
        return reply.status(404).send(
          toErrorResponse({
            code: "PROJECT_NOT_FOUND",
            message: "Project was not found or you do not have access.",
            requestId: request.id,
          }),
        );
      }
      incrementMetric("devdoctor_check_run_uploads_accepted_total", {
        idempotent: result.idempotent ? "true" : "false",
      });
      await store.createAuditLog({
        orgId: request.params.orgId,
        projectId: request.params.projectId,
        actorUserId:
          request.authContext.actor_type === "user"
            ? request.authContext.actor_id
            : null,
        actorType: request.authContext.actor_type,
        actorId: request.authContext.actor_id,
        authMethod: request.authContext.auth_method,
        action: "check_run.uploaded",
        targetType: "check_run",
        targetId: result.checkRun.id,
        metadata: {
          runId: result.checkRun.run_id,
          idempotent: result.idempotent,
          tokenPrefix: request.authContext.token_prefix,
        },
        requestId: request.id,
      });
      if (
        request.authContext.actor_type === "project_token" &&
        request.authContext.token_id
      ) {
        await store.createAuditLog({
          orgId: request.params.orgId,
          projectId: request.params.projectId,
          actorType: "project_token",
          actorId: request.authContext.token_id,
          authMethod: "project_token",
          action: "project_token.used_for_upload",
          targetType: "project_token",
          targetId: request.authContext.token_id,
          metadata: {
            runId: result.checkRun.run_id,
            tokenPrefix: request.authContext.token_prefix,
          },
          requestId: request.id,
        });
      }
      return reply.status(result.idempotent ? 200 : 202).send(result);
    },
  );

  app.get<{
    Params: { orgId: string; projectId: string };
    Querystring: Record<string, string | undefined>;
  }>(
    "/v1/orgs/:orgId/projects/:projectId/check-runs",
    async (request, reply) => {
      if (!requireAuthenticated(request, reply)) {
        return;
      }
      if (
        !canReadProject(
          request.authContext,
          request.params.orgId,
          request.params.projectId,
        )
      ) {
        return reply.status(403).send(
          toErrorResponse({
            code: "FORBIDDEN",
            message: "You do not have access to this resource.",
            requestId: request.id,
          }),
        );
      }
      const query = querySchema.parse(request.query);
      return {
        checkRuns: await store.listCheckRuns(
          request.params.orgId,
          request.params.projectId,
          toStoreQuery(query),
        ),
      };
    },
  );

  app.get<{ Params: { orgId: string; projectId: string; runId: string } }>(
    "/v1/orgs/:orgId/projects/:projectId/check-runs/:runId",
    async (request, reply) => {
      if (!requireAuthenticated(request, reply)) {
        return;
      }
      if (
        !canReadProject(
          request.authContext,
          request.params.orgId,
          request.params.projectId,
        )
      ) {
        return reply.status(403).send(
          toErrorResponse({
            code: "FORBIDDEN",
            message: "You do not have access to this resource.",
            requestId: request.id,
          }),
        );
      }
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
      if (!requireAuthenticated(request, reply)) {
        return;
      }
      if (!canReadProject(request.authContext, request.params.orgId, "*")) {
        return reply.status(403).send(
          toErrorResponse({
            code: "FORBIDDEN",
            message: "You do not have access to this resource.",
            requestId: request.id,
          }),
        );
      }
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

  app.get<{
    Params: { orgId: string; projectId: string };
    Querystring: Record<string, string | undefined>;
  }>("/v1/orgs/:orgId/projects/:projectId/health", async (request, reply) => {
    if (!requireAuthenticated(request, reply)) {
      return;
    }
    if (
      !canReadProject(
        request.authContext,
        request.params.orgId,
        request.params.projectId,
      )
    ) {
      return reply.status(403).send(
        toErrorResponse({
          code: "FORBIDDEN",
          message: "You do not have access to this resource.",
          requestId: request.id,
        }),
      );
    }
    const query = querySchema.parse(request.query);
    const health = await store.projectHealth(
      request.params.orgId,
      request.params.projectId,
      toStoreQuery(query),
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
  });

  app.get<{
    Params: { orgId: string; projectId: string };
    Querystring: Record<string, string | undefined>;
  }>(
    "/v1/orgs/:orgId/projects/:projectId/top-failures",
    async (request, reply) => {
      if (!requireAuthenticated(request, reply)) {
        return;
      }
      if (
        !canReadProject(
          request.authContext,
          request.params.orgId,
          request.params.projectId,
        )
      ) {
        return reply.status(403).send(
          toErrorResponse({
            code: "FORBIDDEN",
            message: "You do not have access to this resource.",
            requestId: request.id,
          }),
        );
      }
      const query = querySchema.parse(request.query);
      const failures = await store.projectTopFailures(
        request.params.orgId,
        request.params.projectId,
        toStoreQuery(query),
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
      if (!requireAuthenticated(request, reply)) {
        return;
      }
      if (
        !canReadProject(
          request.authContext,
          request.params.orgId,
          request.params.projectId,
        )
      ) {
        return reply.status(403).send(
          toErrorResponse({
            code: "FORBIDDEN",
            message: "You do not have access to this resource.",
            requestId: request.id,
          }),
        );
      }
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

function toStoreQuery(query: z.infer<typeof querySchema>) {
  return {
    providerId: query.provider_id,
    status: query.status,
    severity: query.severity,
    runType: query.run_type,
    profile: query.profile,
    branch: query.branch,
    category: query.category,
    from: query.from,
    to: query.to,
    limit: query.limit,
    sort: query.sort,
  };
}
