import type { CheckRunPayload } from "@devdoctor/shared-types";

export interface DevDoctorApiClientOptions {
  baseUrl: string;
  token?: string;
  fetchImpl?: typeof fetch;
}

export class DevDoctorApiClient {
  private readonly baseUrl: string;
  private readonly token?: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: DevDoctorApiClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/$/, "");
    this.token = options.token;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async health(): Promise<Response> {
    return this.request("/health");
  }

  async me(): Promise<Response> {
    return this.request("/v1/auth/whoami");
  }

  async listProjects(orgId: string): Promise<Response> {
    return this.request(`/v1/orgs/${encodeURIComponent(orgId)}/projects`);
  }

  async uploadCheckRun(
    orgId: string,
    projectId: string,
    payload: CheckRunPayload,
  ): Promise<Response> {
    return this.request(
      `/v1/orgs/${encodeURIComponent(orgId)}/projects/${encodeURIComponent(
        projectId,
      )}/check-runs`,
      {
        method: "POST",
        headers: { "idempotency-key": payload.runId },
        body: payload,
      },
    );
  }

  async listCheckRuns(orgId: string, projectId: string): Promise<Response> {
    return this.request(
      `/v1/orgs/${encodeURIComponent(orgId)}/projects/${encodeURIComponent(
        projectId,
      )}/check-runs`,
    );
  }

  async getCheckRun(
    orgId: string,
    projectId: string,
    runId: string,
  ): Promise<Response> {
    return this.request(
      `/v1/orgs/${encodeURIComponent(orgId)}/projects/${encodeURIComponent(
        projectId,
      )}/check-runs/${encodeURIComponent(runId)}`,
    );
  }

  async projectHealth(orgId: string, projectId: string): Promise<Response> {
    return this.request(
      `/v1/orgs/${encodeURIComponent(orgId)}/projects/${encodeURIComponent(
        projectId,
      )}/health`,
    );
  }

  async topFailures(orgId: string, projectId: string): Promise<Response> {
    return this.request(
      `/v1/orgs/${encodeURIComponent(orgId)}/projects/${encodeURIComponent(
        projectId,
      )}/top-failures`,
    );
  }

  async stack(orgId: string, projectId: string): Promise<Response> {
    return this.request(
      `/v1/orgs/${encodeURIComponent(orgId)}/projects/${encodeURIComponent(
        projectId,
      )}/stack`,
    );
  }

  async listProjectTokens(orgId: string, projectId: string): Promise<Response> {
    return this.request(
      `/v1/orgs/${encodeURIComponent(orgId)}/projects/${encodeURIComponent(
        projectId,
      )}/tokens`,
    );
  }

  async createProjectToken(
    orgId: string,
    projectId: string,
    body: {
      name: string;
      scopes?: string[];
      expiresAt?: string | null;
    },
  ): Promise<Response> {
    return this.request(
      `/v1/orgs/${encodeURIComponent(orgId)}/projects/${encodeURIComponent(
        projectId,
      )}/tokens`,
      { method: "POST", body },
    );
  }

  async revokeProjectToken(
    orgId: string,
    projectId: string,
    tokenId: string,
  ): Promise<Response> {
    return this.request(
      `/v1/orgs/${encodeURIComponent(orgId)}/projects/${encodeURIComponent(
        projectId,
      )}/tokens/${encodeURIComponent(tokenId)}`,
      { method: "DELETE" },
    );
  }

  async previewSlackDigest(orgId: string): Promise<Response> {
    return this.request(
      `/v1/orgs/${encodeURIComponent(orgId)}/slack/digest/preview`,
    );
  }

  async sendSlackDigest(orgId: string): Promise<Response> {
    return this.request(
      `/v1/orgs/${encodeURIComponent(orgId)}/slack/digest/send`,
      { method: "POST" },
    );
  }

  async listAuditLogs(orgId: string): Promise<Response> {
    return this.request(`/v1/orgs/${encodeURIComponent(orgId)}/audit-logs`);
  }

  private async request(
    path: string,
    options: {
      method?: string;
      headers?: Record<string, string>;
      body?: unknown;
    } = {},
  ): Promise<Response> {
    return this.fetchImpl(`${this.baseUrl}${path}`, {
      method: options.method ?? "GET",
      headers: {
        ...(options.body === undefined
          ? {}
          : { "content-type": "application/json" }),
        ...(this.token ? { authorization: `Bearer ${this.token}` } : {}),
        ...options.headers,
      },
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  }
}
