export const betaOpenApiContract = {
  openapi: "3.1.0",
  info: {
    title: "DevDoctor Beta API",
    version: "0.1.0",
    description:
      "Supported beta API contract for local-first check-run upload, dashboard reads, beta auth, project tokens, audit logs, and aggregate Slack digest delivery.",
  },
  servers: [{ url: process.env.DEVDOCTOR_API_URL ?? "http://localhost:4000" }],
  security: [{ bearerAuth: [] }],
  paths: {
    "/health": {
      get: {
        summary: "API liveness",
        security: [],
        responses: { "200": json("Service is alive") },
      },
    },
    "/ready": {
      get: {
        summary: "API readiness and persistence status",
        security: [],
        responses: { "200": json("Dependencies are ready"), "503": error() },
      },
    },
    "/v1/auth/device/start": {
      post: {
        summary: "Start CLI device authorization",
        security: [],
        responses: { "201": json("Device code started"), "429": error() },
      },
    },
    "/v1/auth/device/poll": {
      post: {
        summary: "Poll CLI device authorization",
        security: [],
        responses: { "200": json("Device status"), "400": error() },
      },
    },
    "/v1/auth/device/approve": {
      post: {
        summary: "Approve a CLI device code",
        responses: { "200": json("Device approved"), "403": error() },
      },
    },
    "/v1/auth/beta/login": {
      post: {
        summary: "Controlled beta invite login",
        security: [],
        responses: { "200": json("CLI/browser session token"), "401": error() },
      },
    },
    "/v1/auth/logout": {
      post: {
        summary: "Revoke current CLI or browser session",
        responses: { "200": json("Logout result"), "401": error() },
      },
    },
    "/v1/auth/whoami": {
      get: {
        summary: "Current authenticated actor",
        responses: { "200": json("Actor context"), "401": error() },
      },
    },
    "/v1/orgs": {
      get: {
        summary: "List organizations visible to the actor",
        responses: { "200": json("Organizations") },
      },
      post: {
        summary: "Create an organization in development/admin setup mode",
        responses: { "201": json("Organization created"), "403": error() },
      },
    },
    "/v1/orgs/{orgId}": {
      get: {
        summary: "Get organization metadata",
        parameters: [pathParam("orgId")],
        responses: { "200": json("Organization"), "403": error() },
      },
    },
    "/v1/orgs/{orgId}/members": {
      get: {
        summary: "List organization members for administrators",
        parameters: [pathParam("orgId")],
        responses: { "200": json("Members"), "403": error() },
      },
    },
    "/v1/orgs/{orgId}/audit-logs": {
      get: {
        summary: "List organization audit logs for administrators",
        parameters: [pathParam("orgId")],
        responses: { "200": json("Audit logs"), "403": error() },
      },
    },
    "/v1/orgs/{orgId}/dashboard": {
      get: {
        summary: "Aggregate organization setup health",
        parameters: [pathParam("orgId")],
        responses: { "200": json("Dashboard metrics"), "403": error() },
      },
    },
    "/v1/orgs/{orgId}/projects": {
      get: {
        summary: "List projects in an organization",
        parameters: [pathParam("orgId")],
        responses: { "200": json("Projects"), "403": error() },
      },
      post: {
        summary: "Create a project",
        parameters: [pathParam("orgId")],
        responses: { "201": json("Project created"), "403": error() },
      },
    },
    "/v1/orgs/{orgId}/projects/{projectId}": {
      get: {
        summary: "Get project metadata",
        parameters: [pathParam("orgId"), pathParam("projectId")],
        responses: { "200": json("Project"), "403": error() },
      },
    },
    "/v1/orgs/{orgId}/projects/{projectId}/check-runs": {
      get: {
        summary: "List sanitized check runs",
        parameters: [pathParam("orgId"), pathParam("projectId")],
        responses: { "200": json("Check runs"), "403": error() },
      },
      post: {
        summary: "Upload a sanitized CLI or CI check run",
        parameters: [pathParam("orgId"), pathParam("projectId")],
        responses: {
          "202": json("Check run accepted"),
          "400": error("Rejected privacy/sensitivity class or invalid body"),
          "403": error(),
          "429": error(),
        },
      },
    },
    "/v1/orgs/{orgId}/projects/{projectId}/check-runs/{runId}": {
      get: {
        summary: "Get one sanitized check run",
        parameters: [
          pathParam("orgId"),
          pathParam("projectId"),
          pathParam("runId"),
        ],
        responses: { "200": json("Check run detail"), "404": error() },
      },
    },
    "/v1/orgs/{orgId}/projects/{projectId}/health": {
      get: {
        summary: "Project health summary",
        parameters: [pathParam("orgId"), pathParam("projectId")],
        responses: { "200": json("Project health"), "403": error() },
      },
    },
    "/v1/orgs/{orgId}/projects/{projectId}/top-failures": {
      get: {
        summary: "Project top recurring failures",
        parameters: [pathParam("orgId"), pathParam("projectId")],
        responses: { "200": json("Top failures"), "403": error() },
      },
    },
    "/v1/orgs/{orgId}/projects/{projectId}/stack": {
      get: {
        summary: "Project stack tags",
        parameters: [pathParam("orgId"), pathParam("projectId")],
        responses: { "200": json("Stack tags"), "403": error() },
      },
    },
    "/v1/orgs/{orgId}/projects/{projectId}/tokens": {
      get: {
        summary: "List project tokens without plaintext values",
        parameters: [pathParam("orgId"), pathParam("projectId")],
        responses: { "200": json("Project tokens"), "403": error() },
      },
      post: {
        summary: "Create a scoped project token",
        parameters: [pathParam("orgId"), pathParam("projectId")],
        responses: { "201": json("Project token"), "403": error() },
      },
    },
    "/v1/orgs/{orgId}/projects/{projectId}/tokens/{tokenId}": {
      delete: {
        summary: "Revoke a project token",
        parameters: [
          pathParam("orgId"),
          pathParam("projectId"),
          pathParam("tokenId"),
        ],
        responses: { "200": json("Revoked token"), "403": error() },
      },
    },
    "/v1/orgs/{orgId}/projects/{projectId}/config/validate": {
      post: {
        summary: "Validate a DevDoctor config file",
        parameters: [pathParam("orgId"), pathParam("projectId")],
        responses: { "200": json("Validation result"), "403": error() },
      },
    },
    "/v1/orgs/{orgId}/slack/digest/preview": {
      get: {
        summary: "Preview aggregate-only Slack digest content",
        parameters: [pathParam("orgId")],
        responses: { "200": json("Slack digest preview"), "403": error() },
      },
    },
    "/v1/orgs/{orgId}/slack/digest/send": {
      post: {
        summary: "Send opt-in aggregate-only Slack digest",
        parameters: [pathParam("orgId")],
        responses: {
          "200": json("Slack digest sent"),
          "409": error("Slack delivery is not enabled"),
          "429": error(),
        },
      },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        description: "CLI session token or scoped project token.",
      },
    },
    schemas: {
      ErrorResponse: {
        type: "object",
        required: ["error"],
        properties: {
          error: {
            type: "object",
            required: ["code", "message", "requestId"],
            properties: {
              code: { type: "string" },
              message: { type: "string" },
              requestId: { type: "string" },
            },
          },
        },
      },
    },
  },
} as const;

function pathParam(name: string) {
  return {
    name,
    in: "path",
    required: true,
    schema: { type: "string" },
  };
}

function json(description: string) {
  return {
    description,
    content: {
      "application/json": {
        schema: { type: "object" },
      },
    },
  };
}

function error(description = "Error response") {
  return {
    description,
    content: {
      "application/json": {
        schema: { $ref: "#/components/schemas/ErrorResponse" },
      },
    },
  };
}
