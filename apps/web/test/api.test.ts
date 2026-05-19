import { afterEach, describe, expect, it, vi } from "vitest";

let sessionCookieValue: string | undefined;

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === "devdoctor_session" && sessionCookieValue
        ? { value: sessionCookieValue }
        : undefined,
  }),
}));

afterEach(() => {
  sessionCookieValue = undefined;
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("apiGet", () => {
  it("forwards the httpOnly session cookie as a server-side bearer token", async () => {
    sessionCookieValue = "ddc_session";
    vi.stubEnv("DEVDOCTOR_API_URL", "https://api.example");
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ ok: true }), {
          headers: { "content-type": "application/json" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const { apiGet } = await import("../lib/api");
    await expect(apiGet<{ ok: boolean }>("/v1/orgs")).resolves.toEqual({
      ok: true,
    });
    const firstCall = fetchMock.mock.calls[0] as unknown as [
      RequestInfo | URL,
      RequestInit | undefined,
    ];
    expect(firstCall[0]).toBe("https://api.example/v1/orgs");
    expect(firstCall[1]).toMatchObject({
      cache: "no-store",
      headers: { authorization: "Bearer ddc_session" },
    });
  });

  it("omits authorization when no dashboard session exists", async () => {
    vi.stubEnv("DEVDOCTOR_API_URL", "https://api.example");
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ ok: true }), {
          headers: { "content-type": "application/json" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const { apiGet } = await import("../lib/api");
    await apiGet<{ ok: boolean }>("/v1/orgs");
    const firstCall = fetchMock.mock.calls[0] as unknown as [
      RequestInfo | URL,
      RequestInit | undefined,
    ];
    expect(firstCall[1]).toMatchObject({
      cache: "no-store",
      headers: undefined,
    });
  });
});
