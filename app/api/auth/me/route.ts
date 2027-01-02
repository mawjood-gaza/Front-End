import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  backendErrorResponse,
  callBackendJson,
  failureResponse,
  getClientIp,
  isAccessTokenRejection,
  isAccessTokenUsable,
  newRequestId,
  REFRESH_COOKIE,
  REQUEST_ID_HEADER,
  sessionEndedResponse,
  tokenExpiredResponse,
  withClientIp,
  type UserProfile,
} from "@/lib/api/server";

export const maxDuration = 60;

const ROUTE = "auth/me";

export async function GET(request: NextRequest) {
  const requestId = newRequestId();
  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;

  if (!accessToken && !refreshToken) {
    const res = NextResponse.json(
      {
        success: false,
        error_code: "UNAUTHORIZED",
        message: "يرجى تسجيل الدخول للمتابعة.",
        request_id: requestId,
      },
      { status: 401 },
    );
    res.headers.set(REQUEST_ID_HEADER, requestId);
    res.headers.set("Cache-Control", "no-store");
    return res;
  }

  // Never refresh here: the browser refreshes through /api/auth/refresh.
  if (refreshToken && !isAccessTokenUsable(accessToken)) {
    return tokenExpiredResponse(requestId);
  }
  if (!isAccessTokenUsable(accessToken)) {
    return sessionEndedResponse(request, requestId, "SESSION_EXPIRED", true);
  }

  const result = await callBackendJson(
    "/me",
    {
      method: "GET",
      headers: withClientIp(
        new Headers({
          Authorization: `Bearer ${accessToken}`,
          Accept: "application/json",
        }),
        getClientIp(request),
      ),
    },
    requestId,
  );

  if (result.kind !== "response") {
    return failureResponse(result, requestId, ROUTE);
  }

  if (result.status === 401) {
    if (refreshToken && isAccessTokenRejection(result.json.error_code)) {
      return tokenExpiredResponse(requestId);
    }
    return sessionEndedResponse(request, requestId, "SESSION_EXPIRED", true);
  }

  if (!result.ok || !result.json.success) {
    return backendErrorResponse(
      result.ok ? 502 : result.status,
      result.json,
      requestId,
      ROUTE,
    );
  }

  const res = NextResponse.json(
    { user: (result.json.data as UserProfile | undefined) ?? null },
    { status: 200 },
  );
  res.headers.set(REQUEST_ID_HEADER, requestId);
  res.headers.set("Cache-Control", "no-store");
  return res;
}
