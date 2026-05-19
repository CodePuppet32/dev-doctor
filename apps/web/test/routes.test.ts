import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

function installApiMock() {
  vi.doMock("@/lib/api", () => ({
    apiBaseUrl: () => "https://api.example",
    sessionCookieName: () => "devdoctor_session",
  }));
}

function request(
  url: string,
  init: RequestInit & { cookies?: string } = {},
): NextRequest {
  const headers = new Headers(init.headers);
  if (init.cookies) {
    headers.set("cookie", init.cookies);
  }
  const { cookies: _cookies, signal, ...requestInit } = init;
  void _cookies;
  const nextInit: RequestInit = { ...requestInit, headers };
  if (signal) {
    nextInit.signal = signal;
  }
  return new NextRequest(
    url,
    nextInit as unknown as ConstructorParameters<typeof NextRequest>[1],
  );
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("dashboard route security", () => {
  it("sets a httpOnly same-site secure session cookie on beta login", async () => {
    installApiMock();
    vi.stubEnv("NODE_ENV", "production");
    const fetchMock = vi.fn(async () =>
      jsonResponse({ access_token: "ddc_session", expires_in: 60 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { POST } = await import("../app/api/beta-login/route");

    const response = await POST(
      request("https://dashboard.example/api/beta-login", {
        method: "POST",
        headers: {
          origin: "https://dashboard.example",
          "content-type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          email: "pilot@example.com",
          inviteCode: "invite",
          orgId: "org-1",
        }),
      }),
    );

    expect(response.status).toBe(303);
    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("devdoctor_session=ddc_session");
    expect(cookie.toLowerCase()).toContain("httponly");
    expect(cookie.toLowerCase()).toContain("samesite=lax");
    expect(cookie.toLowerCase()).toContain("secure");
  });

  it("clears the session cookie on same-origin logout and rejects CSRF", async () => {
    installApiMock();
    const fetchMock = vi.fn(async () => jsonResponse({ ok: true }));
    vi.stubGlobal("fetch", fetchMock);
    const { POST } = await import("../app/api/logout/route");

    const rejected = await POST(
      request("https://dashboard.example/api/logout", {
        method: "POST",
        headers: { origin: "https://evil.example" },
        cookies: "devdoctor_session=ddc_session",
      }),
    );
    expect(rejected.status).toBe(403);

    const response = await POST(
      request("https://dashboard.example/api/logout", {
        method: "POST",
        headers: { origin: "https://dashboard.example" },
        cookies: "devdoctor_session=ddc_session",
      }),
    );
    expect(response.status).toBe(303);
    expect(response.headers.get("set-cookie") ?? "").toContain("Max-Age=0");
    const firstCall = fetchMock.mock.calls[0] as unknown as [
      RequestInfo | URL,
      RequestInit | undefined,
    ];
    expect(firstCall[1]?.headers).toEqual({
      authorization: "Bearer ddc_session",
    });
  });

  it("requires auth for token reads but not an Origin header", async () => {
    installApiMock();
    const fetchMock = vi.fn(async () => jsonResponse({ tokens: [] }));
    vi.stubGlobal("fetch", fetchMock);
    const { GET } = await import(
      "../app/api/orgs/[orgId]/projects/[projectId]/tokens/route"
    );

    const missingSession = await GET(
      request(
        "https://dashboard.example/api/orgs/org-1/projects/project-1/tokens",
      ),
      { params: Promise.resolve({ orgId: "org-1", projectId: "project-1" }) },
    );
    expect(missingSession.status).toBe(401);

    const response = await GET(
      request(
        "https://dashboard.example/api/orgs/org-1/projects/project-1/tokens",
        {
          cookies: "devdoctor_session=ddc_session",
        },
      ),
      { params: Promise.resolve({ orgId: "org-1", projectId: "project-1" }) },
    );
    expect(response.status).toBe(200);
    const firstCall = fetchMock.mock.calls[0] as unknown as [
      RequestInfo | URL,
      RequestInit | undefined,
    ];
    expect(firstCall[0]).toBe(
      "https://api.example/v1/orgs/org-1/projects/project-1/tokens",
    );
  });

  it("proxies token create and revoke with same-origin Origin checks", async () => {
    installApiMock();
    const fetchMock = vi.fn(async (_input, init?: RequestInit) => {
      if (init?.method === "DELETE") {
        return jsonResponse({ token: { id: "token-1", revokedAt: "now" } });
      }
      return jsonResponse(
        {
          token: {
            id: "token-1",
            prefix: "ddp_created",
            lastFour: "abcd",
            token: "ddp_full_token",
          },
        },
        201,
      );
    });
    vi.stubGlobal("fetch", fetchMock);
    const tokenRoutes = await import(
      "../app/api/orgs/[orgId]/projects/[projectId]/tokens/route"
    );
    const tokenIdRoutes = await import(
      "../app/api/orgs/[orgId]/projects/[projectId]/tokens/[tokenId]/route"
    );

    const missingOrigin = await tokenRoutes.POST(
      request(
        "https://dashboard.example/api/orgs/org-1/projects/project-1/tokens",
        {
          method: "POST",
          cookies: "devdoctor_session=ddc_session",
          body: JSON.stringify({ name: "upload" }),
        },
      ),
      { params: Promise.resolve({ orgId: "org-1", projectId: "project-1" }) },
    );
    expect(missingOrigin.status).toBe(403);

    const created = await tokenRoutes.POST(
      request(
        "https://dashboard.example/api/orgs/org-1/projects/project-1/tokens",
        {
          method: "POST",
          headers: {
            origin: "https://dashboard.example",
            "content-type": "application/json",
          },
          cookies: "devdoctor_session=ddc_session",
          body: JSON.stringify({ name: "upload" }),
        },
      ),
      { params: Promise.resolve({ orgId: "org-1", projectId: "project-1" }) },
    );
    expect(created.status).toBe(201);

    const revoked = await tokenIdRoutes.DELETE(
      request(
        "https://dashboard.example/api/orgs/org-1/projects/project-1/tokens/token-1",
        {
          method: "DELETE",
          headers: { origin: "https://dashboard.example" },
          cookies: "devdoctor_session=ddc_session",
        },
      ),
      {
        params: Promise.resolve({
          orgId: "org-1",
          projectId: "project-1",
          tokenId: "token-1",
        }),
      },
    );
    expect(revoked.status).toBe(200);
    const createCall = fetchMock.mock.calls[0] as unknown as [
      RequestInfo | URL,
      RequestInit | undefined,
    ];
    const revokeCall = fetchMock.mock.calls[1] as unknown as [
      RequestInfo | URL,
      RequestInit | undefined,
    ];
    expect(createCall[1]?.headers).toEqual({
      authorization: "Bearer ddc_session",
      "content-type": "application/json",
    });
    expect(revokeCall[0]).toBe(
      "https://api.example/v1/orgs/org-1/projects/project-1/tokens/token-1",
    );
  });
});
