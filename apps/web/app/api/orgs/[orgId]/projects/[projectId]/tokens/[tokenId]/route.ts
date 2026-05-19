import { NextResponse, type NextRequest } from "next/server";
import { apiBaseUrl, sessionCookieName } from "@/lib/api";

export async function DELETE(
  request: NextRequest,
  { params }: { params: { orgId: string; projectId: string; tokenId: string } },
) {
  if (isCrossOrigin(request)) {
    return NextResponse.json(
      { error: { code: "CSRF_REJECTED" } },
      { status: 403 },
    );
  }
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
    )}/projects/${encodeURIComponent(params.projectId)}/tokens/${encodeURIComponent(
      params.tokenId,
    )}`,
    {
      method: "DELETE",
      headers: { authorization: `Bearer ${token}` },
    },
  );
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
