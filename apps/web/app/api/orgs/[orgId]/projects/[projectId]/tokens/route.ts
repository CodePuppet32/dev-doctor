import { NextResponse, type NextRequest } from "next/server";
import { apiBaseUrl, sessionCookieName } from "@/lib/api";

export async function GET(
  request: NextRequest,
  { params }: { params: { orgId: string; projectId: string } },
) {
  return proxyTokenRequest(request, params, "GET");
}

export async function POST(
  request: NextRequest,
  { params }: { params: { orgId: string; projectId: string } },
) {
  if (isCrossOrigin(request)) {
    return NextResponse.json(
      { error: { code: "CSRF_REJECTED" } },
      { status: 403 },
    );
  }
  return proxyTokenRequest(request, params, "POST", await request.text());
}

async function proxyTokenRequest(
  request: NextRequest,
  params: { orgId: string; projectId: string },
  method: "GET" | "POST",
  body?: string,
) {
  const token = request.cookies.get(sessionCookieName())?.value;
  if (!token) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED" } },
      { status: 401 },
    );
  }
  const response = await fetch(
    `${apiBaseUrl()}/v1/orgs/${encodeURIComponent(
      params.orgId,
    )}/projects/${encodeURIComponent(params.projectId)}/tokens`,
    {
      method,
      headers: {
        authorization: `Bearer ${token}`,
        ...(body ? { "content-type": "application/json" } : {}),
      },
      body,
    },
  );
  return passthrough(response);
}

async function passthrough(response: Response) {
  const text = await response.text();
  return new NextResponse(text, {
    status: response.status,
    headers: {
      "content-type":
        response.headers.get("content-type") ?? "application/json",
    },
  });
}

function isCrossOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  return Boolean(origin && new URL(origin).host !== new URL(request.url).host);
}
