import { NextResponse, type NextRequest } from "next/server";
import { apiBaseUrl, sessionCookieName } from "@/lib/api";
import { rejectUntrustedMutationOrigin } from "@/lib/server-security";

export async function DELETE(
  request: NextRequest,
  {
    params,
  }: { params: Promise<{ orgId: string; projectId: string; tokenId: string }> },
) {
  const csrf = rejectUntrustedMutationOrigin(request);
  if (csrf) {
    return csrf;
  }
  const token = request.cookies.get(sessionCookieName())?.value;
  if (!token) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED" } },
      { status: 401 },
    );
  }
  const { orgId, projectId, tokenId } = await params;
  const response = await fetch(
    `${apiBaseUrl()}/v1/orgs/${encodeURIComponent(
      orgId,
    )}/projects/${encodeURIComponent(projectId)}/tokens/${encodeURIComponent(
      tokenId,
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
