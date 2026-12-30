import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  ROLE_COOKIE,
  SESSION_EXPIRED_COOKIE,
  type PlatformRole,
} from "@/lib/api/constants";

function getRoleHome(role?: string): string | null {
  const normalized = role as PlatformRole | undefined;
  if (normalized === "MERCHANT") return "/merchant";
  if (normalized === "ADMIN") return "/admin";
  return null;
}

function isJwtExpired(token: string): boolean {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return false;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const payload = JSON.parse(atob(padded)) as { exp?: number };
    if (typeof payload.exp !== "number") return false;
    return payload.exp * 1000 <= Date.now();
  } catch {
    return false;
  }
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname.startsWith("/dev")) {
    return NextResponse.next();
  }

  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  const role = request.cookies.get(ROLE_COOKIE)?.value;
  const expiredFlag = request.cookies.get(SESSION_EXPIRED_COOKIE)?.value === "1";

  const accessExpiredWithoutRefresh =
    Boolean(accessToken) && !refreshToken && isJwtExpired(accessToken!);
  const hasSession = Boolean(
    (accessToken && !accessExpiredWithoutRefresh) || refreshToken,
  );
  const sessionWasExpired =
    expiredFlag ||
    accessExpiredWithoutRefresh ||
    (!hasSession && Boolean(role));
  const roleHome = getRoleHome(role);

  if (pathname === "/login" || pathname === "/register") {
    if (hasSession && roleHome) {
      return NextResponse.redirect(new URL(roleHome, request.url));
    }
    if (expiredFlag && pathname === "/login") {
      const res = NextResponse.next();
      res.cookies.set(SESSION_EXPIRED_COOKIE, "", { path: "/", maxAge: 0 });
      return res;
    }
    return NextResponse.next();
  }

  if (pathname === "/verify-email") {
    if (!hasSession || !role) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", `${pathname}${search}`);
      if (sessionWasExpired) {
        loginUrl.searchParams.set("reason", "session_expired");
      }
      const res = NextResponse.redirect(loginUrl);
      if (expiredFlag) {
        res.cookies.set(SESSION_EXPIRED_COOKIE, "", { path: "/", maxAge: 0 });
      }
      return res;
    }
    if (role !== "MERCHANT") {
      return NextResponse.redirect(new URL(roleHome ?? "/login", request.url));
    }
    return NextResponse.next();
  }

  const isMerchantRoute =
    pathname === "/merchant" || pathname.startsWith("/merchant/");
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");

  const isDevMockAccess =
    process.env.NODE_ENV !== "production" &&
    ((isMerchantRoute &&
      (request.nextUrl.searchParams.has("mockState") ||
        request.nextUrl.searchParams.has("mock"))) ||
      (pathname.startsWith("/admin/store-applications") &&
        request.nextUrl.searchParams.get("mock") === "1"));

  if (isMerchantRoute || isAdminRoute) {
    if (isDevMockAccess) {
      return NextResponse.next();
    }

    if (!hasSession || !role) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", `${pathname}${search}`);
      if (sessionWasExpired) {
        loginUrl.searchParams.set("reason", "session_expired");
      }
      const res = NextResponse.redirect(loginUrl);
      if (expiredFlag) {
        res.cookies.set(SESSION_EXPIRED_COOKIE, "", { path: "/", maxAge: 0 });
      }
      return res;
    }

    const requiredRole: PlatformRole = isAdminRoute ? "ADMIN" : "MERCHANT";
    if (role !== requiredRole) {
      return NextResponse.redirect(new URL(roleHome ?? "/login", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|images|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
