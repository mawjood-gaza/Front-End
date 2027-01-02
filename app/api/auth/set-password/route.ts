import { NextResponse, type NextRequest } from "next/server";
import type { components } from "@/lib/api/schema";
import {
  ACCESS_COOKIE,
  backendErrorResponse,
  callBackendJson,
  extractTokens,
  failureResponse,
  getClientIp,
  isAccessTokenRejection,
  isAccessTokenUsable,
  jsonHeaders,
  newRequestId,
  REFRESH_COOKIE,
  REQUEST_ID_HEADER,
  requireSameOrigin,
  sessionEndedResponse,
  setAuthCookies,
  tokenExpiredResponse,
  validationErrorResponse,
  withClientIp,
} from "@/lib/api/server";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/passwordPolicy";

export const maxDuration = 60;

const ROUTE = "auth/set-password";

type SetPasswordBody = {
  new_password?: string;
  current_password?: string;
};

/**
 * Proxies POST /auth/set-password so the returned AuthTokensResponseDto stays
 * strictly in httpOnly cookies and raw tokens never reach browser code.
 */
export async function POST(request: NextRequest) {
  const requestId = newRequestId();
  const originError = requireSameOrigin(request, requestId, ROUTE);
  if (originError) return originError;

  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;

  if (!accessToken && !refreshToken) {
    return sessionEndedResponse(request, requestId, "UNAUTHORIZED", false);
  }

  // Never refresh here: let the browser run its single-flight refresh and retry.
  if (refreshToken && !isAccessTokenUsable(accessToken)) {
    return tokenExpiredResponse(requestId);
  }
  if (!isAccessTokenUsable(accessToken)) {
    return sessionEndedResponse(request, requestId, "SESSION_EXPIRED", true);
  }

  let body: SetPasswordBody;
  try {
    body = (await request.json()) as SetPasswordBody;
  } catch {
    return validationErrorResponse("صيغة البيانات المرسلة غير صالحة.");
  }

  const newPassword =
    typeof body.new_password === "string" ? body.new_password : "";
  const currentPassword =
    typeof body.current_password === "string" && body.current_password.length > 0
      ? body.current_password
      : undefined;

  if (!newPassword || newPassword.length < MIN_PASSWORD_LENGTH) {
    return validationErrorResponse(
      `كلمة السر لازم تكون ${MIN_PASSWORD_LENGTH} أحرف على الأقل.`,
    );
  }

  const payload: components["schemas"]["SetPasswordDto"] = {
    new_password: newPassword,
    ...(currentPassword ? { current_password: currentPassword } : {}),
  };

  const result = await callBackendJson(
    "/auth/set-password",
    {
      method: "POST",
      headers: withClientIp(jsonHeaders(accessToken), getClientIp(request)),
      body: JSON.stringify(payload),
    },
    requestId,
  );

  if (result.kind !== "response") {
    return failureResponse(result, requestId, ROUTE);
  }

  if (result.status === 401) {
    // Only treat token errors as expired session; INVALID_PASSWORD is a form error.
    if (
      refreshToken &&
      result.json.error_code !== "INVALID_PASSWORD" &&
      isAccessTokenRejection(result.json.error_code)
    ) {
      return tokenExpiredResponse(requestId);
    }
    if (
      !refreshToken &&
      result.json.error_code !== "INVALID_PASSWORD" &&
      isAccessTokenRejection(result.json.error_code)
    ) {
      return sessionEndedResponse(request, requestId, "SESSION_EXPIRED", true);
    }
  }

  if (!result.ok) {
    return backendErrorResponse(
      result.status,
      result.json,
      requestId,
      ROUTE,
    );
  }

  const tokens = extractTokens(result.json);
  if (!tokens) {
    return failureResponse(
      { kind: "bad_response", status: result.status },
      requestId,
      ROUTE,
    );
  }

  const res = NextResponse.json(
    {
      success: true,
      user: tokens.user,
      request_id: requestId,
    },
    { status: 200 },
  );
  res.headers.set(REQUEST_ID_HEADER, requestId);
  res.headers.set("Cache-Control", "no-store");
  setAuthCookies(res, request, {
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token,
    role: tokens.user.platform_role,
  });
  return res;
}
