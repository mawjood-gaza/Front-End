import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  ROLE_COOKIE,
  type PlatformRole,
} from "@/lib/api/constants";

function getRoleHome(role?: string): string | null {
  const normalized = role as PlatformRole | undefined;
  if (normalized === "MERCHANT") return "/merchant";
  if (normalized === "ADMIN") return "/admin";
  return null;
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname.startsWith("/dev")) {
    return NextResponse.next();
  }

  const hasSession = Boolean(
    request.cookies.get(ACCESS_COOKIE)?.value ||
      request.cookies.get(REFRESH_COOKIE)?.value,
  );
  const role = request.cookies.get(ROLE_COOKIE)?.value;
  const roleHome = getRoleHome(role);

  if (pathname === "/login") {
    if (hasSession && roleHome) {
      return NextResponse.redirect(new URL(roleHome, request.url));
    }
    return NextResponse.next();
  }

  if (pathname === "/merchant" || pathname.startsWith("/merchant/")) {
    if (!hasSession || !role) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }
    if (role !== "MERCHANT") {
      return NextResponse.redirect(new URL(roleHome ?? "/login", request.url));
    }
    return NextResponse.next();
  }

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (!hasSession || !role) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }
    if (role !== "ADMIN") {
      return NextResponse.redirect(new URL(roleHome ?? "/login", request.url));
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|images|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
