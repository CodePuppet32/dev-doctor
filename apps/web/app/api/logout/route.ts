import { NextResponse, type NextRequest } from "next/server";
import { apiBaseUrl, sessionCookieName } from "@/lib/api";
import { rejectUntrustedMutationOrigin } from "@/lib/server-security";

export async function POST(request: NextRequest) {
  const csrf = rejectUntrustedMutationOrigin(request);
  if (csrf) {
    return csrf;
  }
  const token = request.cookies.get(sessionCookieName())?.value;
  if (token) {
    await fetch(`${apiBaseUrl()}/v1/auth/logout`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
    }).catch(() => undefined);
  }
  const response = NextResponse.redirect(new URL("/login", request.url), 303);
  response.cookies.set(sessionCookieName(), "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
