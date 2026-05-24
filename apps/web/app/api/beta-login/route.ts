import { NextResponse, type NextRequest } from "next/server";
import { apiBaseUrl, sessionCookieName } from "@/lib/api";
import { rejectUntrustedMutationOrigin } from "@/lib/server-security";

export async function POST(request: NextRequest) {
  const csrf = rejectUntrustedMutationOrigin(request);
  if (csrf) {
    return csrf;
  }
  const form = await request.formData();
  const email = String(form.get("email") ?? "");
  const inviteCode = String(form.get("inviteCode") ?? "");
  const orgId = String(form.get("orgId") ?? "").trim();
  const response = await fetch(`${apiBaseUrl()}/v1/auth/beta/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      email,
      inviteCode,
      ...(orgId ? { orgId } : {}),
    }),
  });
  if (!response.ok) {
    return NextResponse.redirect(new URL("/login?error=1", request.url), 303);
  }
  const body = (await response.json()) as {
    access_token: string;
    expires_in?: number;
  };
  const redirect = NextResponse.redirect(new URL("/", request.url), 303);
  redirect.cookies.set(sessionCookieName(), body.access_token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: body.expires_in ?? 30 * 24 * 60 * 60,
  });
  return redirect;
}
