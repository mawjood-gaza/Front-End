import { NextResponse, type NextRequest } from "next/server";
import {
  AUTH_ERROR_HEADER,
  getClientIp,
  logServerEvent,
  newRequestId,
  REFRESH_COOKIE,
  refreshBackendTokens,
  REQUEST_ID_HEADER,
  requireSameOrigin,
  sessionEndedResponse,
  setAuthCookies,
} from "@/lib/api/server";

export const maxDuration = 60;

const ROUTE = "auth/refresh";

/**
 * The only route that rotates the refresh token. The browser calls it through
 * one single-flight promise (lib/api/client.ts), so a refresh token is never
 * sent twice.
 */
export async function POST(request: NextRequest) {
  const requestId = newRequestId();
  const originError = requireSameOrigin(request, requestId, ROUTE);
  if (originError) return originError;

  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;

  if (!refreshToken) {
    return sessionEndedResponse(request, requestId, "SESSION_EXPIRED", true);
  }

  const result = await refreshBackendTokens(
    refreshToken,
    requestId,
    getClientIp(request),
  );

  if (result.ok) {
    const res = NextResponse.json(
      { success: true, request_id: requestId },
      { status: 200 },
    );
    res.headers.set(REQUEST_ID_HEADER, requestId);
    res.headers.set("Cache-Control", "no-store");
    setAuthCookies(res, request, {
      access_token: result.tokens.access_token,
      refresh_token: result.tokens.refresh_token,
      role: result.tokens.user.platform_role,
    });
    return res;
  }

  if (result.kind === "rejected") {
    logServerEvent({ route: ROUTE, reason: "refresh_rejected", requestId });
    return sessionEndedResponse(request, requestId, "SESSION_EXPIRED", true);
  }

  // Unavailable: keep the cookies so the user can retry.
  logServerEvent({
    route: ROUTE,
    reason: `refresh_unavailable_${result.reason}`,
    requestId,
  });
  const res = NextResponse.json(
    {
      success: false,
      error_code:
        result.reason === "timeout" ? "UPSTREAM_TIMEOUT" : "SERVICE_UNAVAILABLE",
      message: "الخدمة غير متاحة حالياً، حاول مرة أخرى.",
      request_id: requestId,
    },
    { status: result.reason === "timeout" ? 504 : 503 },
  );
  res.headers.set(REQUEST_ID_HEADER, requestId);
  res.headers.set(AUTH_ERROR_HEADER, "REFRESH_UNAVAILABLE");
  res.headers.set("Cache-Control", "no-store");
  return res;
}
