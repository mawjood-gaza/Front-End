import { NextResponse, type NextRequest } from "next/server";
import type { components } from "@/lib/api/schema";
import {
  ACCESS_COOKIE,
  callBackendJson,
  clearAuthCookies,
  getClientIp,
  isAccessTokenRejection,
  isAccessTokenUsable,
  jsonHeaders,
  logServerEvent,
  newRequestId,
  REFRESH_COOKIE,
  REQUEST_ID_HEADER,
  requireSameOrigin,
  tokenExpiredResponse,
  withClientIp,
} from "@/lib/api/server";

export const maxDuration = 60;

const ROUTE = "auth/logout";

type LogoutBody = {
  /** Sign out every device. Only when the user asks for it explicitly. */
  all_devices?: boolean;
  /** Clear this browser's cookies without contacting the backend. */
  local_only?: boolean;
};

function loggedOut(
  request: NextRequest,
  requestId: string,
  backendConfirmed: boolean,
): NextResponse {
  const res = NextResponse.json(
    {
      success: true,
      backend_confirmed: backendConfirmed,
      request_id: requestId,
    },
    { status: 200 },
  );
  res.headers.set(REQUEST_ID_HEADER, requestId);
  res.headers.set("Cache-Control", "no-store");
  clearAuthCookies(res, request);
  return res;
}

export async function POST(request: NextRequest) {
  const requestId = newRequestId();
  const originError = requireSameOrigin(request, requestId, ROUTE);
  if (originError) return originError;

  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;

  let body: LogoutBody = {};
  try {
    body = (await request.json()) as LogoutBody;
  } catch {
    // Empty body is fine: this-device logout.
  }
  const allDevices = body.all_devices === true;

  if (!accessToken && !refreshToken) {
    return loggedOut(request, requestId, true);
  }

  if (body.local_only === true) {
    logServerEvent({ route: ROUTE, reason: "local_only", requestId });
    return loggedOut(request, requestId, false);
  }

  // Expired access token with a refresh token: the browser refreshes first
  // (single-flight), then calls logout again. Cookies stay until then.
  if (refreshToken && !isAccessTokenUsable(accessToken)) {
    return tokenExpiredResponse(requestId);
  }

  // Only an expired access token left: nothing valid to revoke.
  if (!refreshToken && !isAccessTokenUsable(accessToken)) {
    return loggedOut(request, requestId, true);
  }

  const payload: components["schemas"]["LogoutDto"] = {
    refresh_token: refreshToken,
    all_devices: allDevices,
  };

  const result = await callBackendJson(
    "/auth/logout",
    {
      method: "POST",
      headers: withClientIp(
        jsonHeaders(
          isAccessTokenUsable(accessToken) ? accessToken : undefined,
        ),
        getClientIp(request),
      ),
      body: JSON.stringify(payload),
    },
    requestId,
  );

  if (result.kind !== "response") {
    logServerEvent({
      route: ROUTE,
      reason: result.kind === "bad_response" ? "unexpected_response" : result.kind,
      requestId,
      status: result.kind === "bad_response" ? result.status : undefined,
    });
    return loggedOut(request, requestId, false);
  }

  if (result.ok) {
    return loggedOut(request, requestId, true);
  }

  if (result.status === 401) {
    // Refresh token already invalid: nothing left to revoke on the backend.
    if (result.json.error_code === "INVALID_REFRESH_TOKEN") {
      return loggedOut(request, requestId, true);
    }
    // Access token expired between our check and the backend: refresh and retry.
    if (refreshToken && isAccessTokenRejection(result.json.error_code)) {
      return tokenExpiredResponse(requestId);
    }
  }

  logServerEvent({
    route: ROUTE,
    reason: "backend_error",
    requestId,
    status: result.status,
    errorCode: result.json.error_code,
    backendRequestId: result.json.request_id,
  });
  return loggedOut(request, requestId, false);
}
