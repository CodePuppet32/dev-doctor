import { NextResponse, type NextRequest } from "next/server";

export function rejectUntrustedMutationOrigin(
  request: NextRequest,
): NextResponse | null {
  const origin = request.headers.get("origin");
  if (!origin) {
    return csrfRejected();
  }
  try {
    if (new URL(origin).host === new URL(request.url).host) {
      return null;
    }
  } catch {
    return csrfRejected();
  }
  return csrfRejected();
}

export function csrfRejected(): NextResponse {
  return NextResponse.json(
    { error: { code: "CSRF_REJECTED" } },
    { status: 403 },
  );
}
