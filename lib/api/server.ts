import type { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  ROLE_COOKIE,
  SESSION_EXPIRED_COOKIE,
  type AuthTokensResponse,
  type PlatformRole,
  type UserProfile,
} from "@/lib/api/constants";
import type { components } from "@/lib/api/schema";

export {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  ROLE_COOKIE,
  SESSION_EXPIRED_COOKIE,
};
export type { AuthTokensResponse, PlatformRole, UserProfile };

const BACKEND_TIMEOUT_MS = 60_000;

export function getApiBaseUrl(): string {
  const baseUrl = process.env.API_BASE_URL;
  if (!baseUrl) {
    throw new Error("API_BASE_URL environment variable is not set");
  }
  return baseUrl.replace(/\/+$/, "");
}

function isSecureRequest(request: NextRequest): boolean {
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedProto) {
    return forwardedProto.split(",")[0].trim() === "https";
  }
  return request.nextUrl.protocol === "https:";
}

export function setAuthCookies(
  response: NextResponse,
  request: NextRequest,
  tokens: { access_token: string; refresh_token: string; role: PlatformRole },
) {
  const secure =
    process.env.NODE_ENV === "production" && isSecureRequest(request);

  response.cookies.set(ACCESS_COOKIE, tokens.access_token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60,
  });

  response.cookies.set(REFRESH_COOKIE, tokens.refresh_token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  response.cookies.set(ROLE_COOKIE, tokens.role, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  response.cookies.set(SESSION_EXPIRED_COOKIE, "", {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export function clearAuthCookies(
  response: NextResponse,
  request: NextRequest,
  markExpired = false,
) {
  const secure =
    process.env.NODE_ENV === "production" && isSecureRequest(request);

  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE, ROLE_COOKIE]) {
    response.cookies.set(name, "", {
      httpOnly: true,
      secure,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
  }

  if (markExpired) {
    response.cookies.set(SESSION_EXPIRED_COOKIE, "1", {
      httpOnly: true,
      secure,
      sameSite: "lax",
      path: "/",
      maxAge: 120,
    });
  } else {
    response.cookies.set(SESSION_EXPIRED_COOKIE, "", {
      httpOnly: true,
      secure,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
  }
}

export async function fetchBackend(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), BACKEND_TIMEOUT_MS);

  try {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    return await fetch(`${getApiBaseUrl()}${normalizedPath}`, {
      ...init,
      signal: controller.signal,
      cache: "no-store",
    });
  } finally {
    clearTimeout(timeout);
  }
}

export async function refreshBackendTokens(
  refreshToken: string,
): Promise<AuthTokensResponse | null> {
  try {
    const res = await fetchBackend("/auth/refresh", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        refresh_token: refreshToken,
        device_label: "Mawjood Web",
      } satisfies components["schemas"]["RefreshTokenDto"]),
    });

    if (!res.ok) {
      return null;
    }

    const json = (await res.json()) as {
      success?: boolean;
      data?: AuthTokensResponse;
    };

    if (!json.success || !json.data?.access_token || !json.data?.refresh_token) {
      return null;
    }

    return json.data;
  } catch {
    return null;
  }
}
