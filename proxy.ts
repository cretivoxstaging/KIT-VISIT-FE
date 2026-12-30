import { NextResponse, type NextRequest } from "next/server";
import {
  ADMIN_TOKEN_COOKIE,
  DEFAULT_KOL_LOGIN_URL,
  verifyAdminJwt,
} from "@/lib/auth/admin-token";

function redirectToKolLogin(request: NextRequest, clearCookie = false): NextResponse {
  const loginUrl =
    process.env.KOL_LOGIN_URL?.trim() || DEFAULT_KOL_LOGIN_URL;
  const response = NextResponse.redirect(loginUrl);
  if (clearCookie || request.cookies.has(ADMIN_TOKEN_COOKIE)) {
    response.cookies.delete(ADMIN_TOKEN_COOKIE);
  }
  return response;
}

/**
 * Protects `/admin/*` routes. Accepts `?token=` (or `?access_token=`) from
 * KOL Dashboard redirect, persists it in an HttpOnly cookie, and strips it from the URL.
 */
export async function proxy(request: NextRequest) {
  const secret = process.env.ADMIN_JWT_SECRET ?? null;
  const queryToken =
    request.nextUrl.searchParams.get("token") ??
    request.nextUrl.searchParams.get("access_token");

  if (queryToken) {
    const { valid, payload } = await verifyAdminJwt(queryToken, secret);
    if (!valid) {
      return redirectToKolLogin(request, true);
    }

    const cleanUrl = request.nextUrl.clone();
    cleanUrl.searchParams.delete("token");
    cleanUrl.searchParams.delete("access_token");

    const response = NextResponse.redirect(cleanUrl);
    const maxAgeSeconds =
      typeof payload?.exp === "number"
        ? Math.max(60, Math.floor(payload.exp - Date.now() / 1000))
        : 3600;

    response.cookies.set(ADMIN_TOKEN_COOKIE, queryToken.trim(), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: maxAgeSeconds,
    });
    return response;
  }

  const cookieToken = request.cookies.get(ADMIN_TOKEN_COOKIE)?.value;
  if (!cookieToken) {
    return redirectToKolLogin(request);
  }

  const { valid } = await verifyAdminJwt(cookieToken, secret);
  if (!valid) {
    return redirectToKolLogin(request, true);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
