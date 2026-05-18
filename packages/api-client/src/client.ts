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

  async uploadCheckRun(
    orgId: string,
    projectId: string,
    payload: CheckRunPayload,
  ): Promise<Response> {
    return this.fetchImpl(
      `${this.baseUrl}/v1/orgs/${encodeURIComponent(orgId)}/projects/${encodeURIComponent(
        projectId,
      )}/check-runs`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(this.token ? { authorization: `Bearer ${this.token}` } : {}),
          "idempotency-key": payload.runId,
        },
        body: JSON.stringify(payload),
      },
    );
  }
}
