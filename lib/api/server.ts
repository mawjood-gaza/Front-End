import { NextResponse, type NextRequest } from "next/server";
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

/*
 * Timeout budget (keep these in step):
 *   server -> backend, per call ........ BACKEND_TIMEOUT_MS = 50s
 *   route handler maxDuration .......... 60s (`export const maxDuration = 60`)
 *   browser -> route, per call ......... CLIENT_TIMEOUT_MS  = 58s (lib/api/client.ts)
 * The server gives up first, so the browser always gets a structured error.
 * One browser call = request (≤58s) + refresh (≤58s) + one retry (≤58s).
 *
 * Token refresh rule: the backend rotates refresh tokens and treats reuse as
 * theft. Only app/api/auth/refresh may call refreshBackendTokens(); it is
 * triggered from the browser through one single-flight promise
 * (lib/api/client.ts). Every other server route or page that finds an
 * expired access token answers 401 TOKEN_EXPIRED instead of refreshing.
 */
export const BACKEND_TIMEOUT_MS = 50_000;

/** Backend access token lifetime. */
export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
const REFRESH_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;
const EXPIRY_SKEW_SECONDS = 10;

const DEFAULT_API_BASE_URL = "https://mawjood-backend-43gz.onrender.com/api/v1";
const API_PREFIX = "/api/v1";

export const AUTH_ERROR_HEADER = "X-Auth-Error";
export const REQUEST_ID_HEADER = "X-Request-Id";

class ApiConfigError extends Error {}

/**
 * Backend base URL, always ending in exactly one `/api/v1`.
 * Falls back to the production backend when API_BASE_URL is missing or empty.
 */
export function getApiBaseUrl(): string {
  const raw = process.env.API_BASE_URL?.trim() || DEFAULT_API_BASE_URL;
  let base = raw.replace(/\/+$/, "");
  base = base.replace(/(?:\/api\/v1)+$/i, API_PREFIX);

  let parsed: URL;
  try {
    parsed = new URL(base);
  } catch {
    throw new ApiConfigError("API_BASE_URL is not a valid URL");
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new ApiConfigError("API_BASE_URL must use http or https");
  }

  // A bare origin ("https://host") gets the API prefix appended.
  if (parsed.pathname === "" || parsed.pathname === "/") {
    base = `${parsed.origin}${API_PREFIX}`;
  }
  return base;
}

function normalizeBackendPath(path: string): string {
  let normalized = path.startsWith("/") ? path : `/${path}`;
  // Callers pass paths relative to /api/v1; never send it twice.
  while (/^\/api\/v1(?=\/|\?|$)/i.test(normalized)) {
    normalized = normalized.slice(API_PREFIX.length) || "/";
    if (!normalized.startsWith("/")) normalized = `/${normalized}`;
  }
  return normalized;
}

export function newRequestId(): string {
  return crypto.randomUUID();
}

// ---------------------------------------------------------------------------
// Request origin and client IP helpers
// ---------------------------------------------------------------------------

/** Extracts the client IP from incoming proxy headers (Vercel sets x-forwarded-for). */
export function getClientIp(request: NextRequest): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first && !/[\r\n]/.test(first)) {
      return first;
    }
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp && !/[\r\n]/.test(realIp)) {
    return realIp;
  }
  return null;
}

export function withClientIp(
  headers: Headers,
  clientIp?: string | null,
): Headers {
  if (clientIp) {
    headers.set("X-Forwarded-For", clientIp);
  }
  return headers;
}

/**
 * Requires an Origin header on state-changing auth POST requests and verifies
 * its host matches the request host (x-forwarded-host on Vercel, host locally).
 */
export function requireSameOrigin(
  request: NextRequest,
  requestId: string,
  route: string,
): NextResponse | null {
  const origin = request.headers.get("origin");
  if (!origin) {
    logServerEvent({
      route,
      reason: "missing_origin",
      requestId,
      status: 403,
      errorCode: "FORBIDDEN_ORIGIN",
    });
    return errorJson(403, {
      error_code: "FORBIDDEN_ORIGIN",
      message: "طلب غير مسموح به.",
      request_id: requestId,
    });
  }

  let originHost: string;
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      throw new Error("invalid protocol");
    }
    originHost = parsed.host.toLowerCase();
  } catch {
    logServerEvent({
      route,
      reason: "invalid_origin",
      requestId,
      status: 403,
      errorCode: "FORBIDDEN_ORIGIN",
    });
    return errorJson(403, {
      error_code: "FORBIDDEN_ORIGIN",
      message: "طلب غير مسموح به.",
      request_id: requestId,
    });
  }

  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  const host = request.headers.get("host")?.trim().toLowerCase();
  const requestHost = forwardedHost || host;

  if (!requestHost || originHost !== requestHost) {
    logServerEvent({
      route,
      reason: "origin_mismatch",
      requestId,
      status: 403,
      errorCode: "FORBIDDEN_ORIGIN",
    });
    return errorJson(403, {
      error_code: "FORBIDDEN_ORIGIN",
      message: "طلب غير مسموح به.",
      request_id: requestId,
    });
  }

  return null;
}

/** Public 400 helper for proxy path validation failures. */
export function badRequestErrorResponse(
  code: string,
  message: string,
  requestId: string,
): NextResponse {
  return errorJson(400, {
    error_code: code,
    message,
    request_id: requestId,
  });
}

/** Public 403 helper for blocked routes. */
export function forbiddenErrorResponse(
  code: string,
  message: string,
  requestId: string,
): NextResponse {
  return errorJson(403, {
    error_code: code,
    message,
    request_id: requestId,
  });
}

// ---------------------------------------------------------------------------
// Backend transport with classified failures
// ---------------------------------------------------------------------------

export type TransportFailure =
  | { kind: "config" }
  | { kind: "timeout" }
  | { kind: "network" };

export type BadResponse = { kind: "bad_response"; status: number };

export type BackendEnvelope = {
  success?: boolean;
  data?: unknown;
  meta?: unknown;
  error_code?: string;
  message?: string;
  details?: unknown;
  request_id?: string;
};

export type BackendJsonResult =
  | TransportFailure
  | BadResponse
  | { kind: "response"; status: number; ok: boolean; json: BackendEnvelope };

function isTimeoutError(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === "TimeoutError" || error.name === "AbortError")
  );
}

/**
 * Sends a request to the backend. The timeout covers reading the body too,
 * because the abort signal stays attached to the response stream.
 */
export async function sendToBackend(
  path: string,
  init: RequestInit,
  requestId: string,
): Promise<{ kind: "ok"; res: Response } | TransportFailure> {
  let url: string;
  try {
    url = `${getApiBaseUrl()}${normalizeBackendPath(path)}`;
  } catch {
    return { kind: "config" };
  }

  const headers = new Headers(init.headers);
  headers.set(REQUEST_ID_HEADER, requestId);

  try {
    const res = await fetch(url, {
      ...init,
      headers,
      signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
      cache: "no-store",
    });
    return { kind: "ok", res };
  } catch (error) {
    return isTimeoutError(error) ? { kind: "timeout" } : { kind: "network" };
  }
}

/** Reads a body that is still bound to the backend timeout. */
export async function readBody<T>(
  read: () => Promise<T>,
): Promise<{ ok: true; value: T } | TransportFailure> {
  try {
    return { ok: true, value: await read() };
  } catch (error) {
    return isTimeoutError(error) ? { kind: "timeout" } : { kind: "network" };
  }
}

export function parseEnvelope(text: string): BackendEnvelope | null {
  try {
    const parsed: unknown = JSON.parse(text);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as BackendEnvelope)
      : null;
  } catch {
    return null;
  }
}

/** Calls a JSON endpoint and classifies every way it can fail. */
export async function callBackendJson(
  path: string,
  init: RequestInit,
  requestId: string,
): Promise<BackendJsonResult> {
  const sent = await sendToBackend(path, init, requestId);
  if (sent.kind !== "ok") return sent;

  const body = await readBody(() => sent.res.text());
  if (!("ok" in body)) return body;

  const json = parseEnvelope(body.value);
  if (!json) return { kind: "bad_response", status: sent.res.status };

  return {
    kind: "response",
    status: sent.res.status,
    ok: sent.res.ok,
    json,
  };
}

export function jsonHeaders(accessToken?: string): Headers {
  const headers = new Headers({
    "Content-Type": "application/json",
    Accept: "application/json",
  });
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  return headers;
}

// ---------------------------------------------------------------------------
// Safe logging and structured error responses
// ---------------------------------------------------------------------------

type LogFields = {
  route: string;
  reason: string;
  requestId: string;
  status?: number;
  errorCode?: string;
  backendRequestId?: string;
};

/**
 * Logs a failure without request bodies, tokens, cookies or full URLs.
 * Only pass fixed route names and codes here.
 */
export function logServerEvent(fields: LogFields) {
  const parts = [
    `route=${fields.route}`,
    `reason=${fields.reason}`,
    `request_id=${fields.requestId}`,
  ];
  if (fields.status !== undefined) parts.push(`status=${fields.status}`);
  if (fields.errorCode) parts.push(`error_code=${fields.errorCode}`);
  if (fields.backendRequestId) {
    parts.push(`backend_request_id=${fields.backendRequestId}`);
  }
  console.warn(`[mawjood-api] ${parts.join(" ")}`);
}

function errorJson(
  status: number,
  body: {
    error_code: string;
    message: string;
    request_id: string;
    details?: unknown;
    backend_request_id?: string;
    upstream_status?: number;
  },
  extraHeaders?: Record<string, string>,
): NextResponse {
  const res = NextResponse.json({ success: false, ...body }, { status });
  res.headers.set(REQUEST_ID_HEADER, body.request_id);
  res.headers.set("Cache-Control", "no-store");
  for (const [key, value] of Object.entries(extraHeaders ?? {})) {
    res.headers.set(key, value);
  }
  return res;
}

/** Maps a transport failure or a non-JSON reply to a structured response. */
export function failureResponse(
  failure: TransportFailure | BadResponse,
  requestId: string,
  route: string,
): NextResponse {
  if (failure.kind === "config") {
    logServerEvent({ route, reason: "config_error", requestId });
    return errorJson(500, {
      error_code: "CONFIG_ERROR",
      message: "إعدادات الاتصال بالخادم غير مكتملة.",
      request_id: requestId,
    });
  }
  if (failure.kind === "timeout") {
    logServerEvent({ route, reason: "timeout", requestId });
    return errorJson(504, {
      error_code: "UPSTREAM_TIMEOUT",
      message: "انتهت مهلة الاتصال بالخادم. حاول مرة أخرى.",
      request_id: requestId,
    });
  }
  if (failure.kind === "network") {
    logServerEvent({ route, reason: "network_error", requestId });
    return errorJson(503, {
      error_code: "SERVICE_UNAVAILABLE",
      message: "الخدمة غير متاحة حالياً، حاول مرة أخرى.",
      request_id: requestId,
    });
  }

  logServerEvent({
    route,
    reason: "unexpected_response",
    requestId,
    status: failure.status,
  });
  // Render answers 502/503/504 with an HTML page while the service is down or waking.
  if (failure.status >= 502 && failure.status <= 504) {
    return errorJson(503, {
      error_code: "SERVICE_UNAVAILABLE",
      message: "الخدمة غير متاحة حالياً، حاول مرة أخرى.",
      request_id: requestId,
      upstream_status: failure.status,
    });
  }
  return errorJson(502, {
    error_code: "BAD_UPSTREAM_RESPONSE",
    message: "وصل رد غير متوقع من الخادم. حاول مرة أخرى.",
    request_id: requestId,
    upstream_status: failure.status,
  });
}

function defaultCodeForStatus(status: number): string {
  if (status === 400 || status === 422) return "VALIDATION_ERROR";
  if (status === 401) return "UNAUTHORIZED";
  if (status === 403) return "FORBIDDEN";
  if (status === 404) return "NOT_FOUND";
  if (status === 409) return "CONFLICT";
  if (status === 429) return "RATE_LIMITED";
  return "BACKEND_ERROR";
}

/** Passes a backend error on, keeping its HTTP status and error_code. */
export function backendErrorResponse(
  status: number,
  json: BackendEnvelope,
  requestId: string,
  route: string,
): NextResponse {
  const errorCode = json.error_code ?? defaultCodeForStatus(status);
  if (status >= 500) {
    logServerEvent({
      route,
      reason: "backend_error",
      requestId,
      status,
      errorCode,
      backendRequestId: json.request_id,
    });
  }
  return errorJson(status, {
    error_code: errorCode,
    message: json.message ?? "",
    details: json.details,
    request_id: requestId,
    backend_request_id: json.request_id,
  });
}

/** 401 that tells the browser to refresh through /api/auth/refresh. */
export function tokenExpiredResponse(requestId: string): NextResponse {
  return errorJson(
    401,
    {
      error_code: "TOKEN_EXPIRED",
      message: "انتهت صلاحية جلسة الدخول المؤقتة.",
      request_id: requestId,
    },
    { [AUTH_ERROR_HEADER]: "TOKEN_EXPIRED" },
  );
}

export function sessionEndedResponse(
  request: NextRequest,
  requestId: string,
  errorCode: "SESSION_EXPIRED" | "UNAUTHORIZED",
  markExpired: boolean,
): NextResponse {
  const res = errorJson(
    401,
    {
      error_code: errorCode,
      message:
        errorCode === "SESSION_EXPIRED"
          ? "انتهت جلستك، يرجى تسجيل الدخول مرة أخرى."
          : "يرجى تسجيل الدخول للمتابعة.",
      request_id: requestId,
    },
    { [AUTH_ERROR_HEADER]: errorCode },
  );
  clearAuthCookies(res, request, markExpired);
  return res;
}

const ACCESS_EXPIRED_CODES = new Set([
  "UNAUTHORIZED",
  "TOKEN_EXPIRED",
  "INVALID_TOKEN",
  "INVALID_ACCESS_TOKEN",
  "ACCESS_TOKEN_EXPIRED",
]);

/** True when a backend 401 means "access token no longer valid". */
export function isAccessTokenRejection(errorCode?: string): boolean {
  return !errorCode || ACCESS_EXPIRED_CODES.has(errorCode);
}

// ---------------------------------------------------------------------------
// Tokens and cookies
// ---------------------------------------------------------------------------

function readJwtExp(token: string): number | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const payload = JSON.parse(
      Buffer.from(parts[1], "base64url").toString("utf8"),
    ) as { exp?: unknown };
    return typeof payload.exp === "number" ? payload.exp : null;
  } catch {
    return null;
  }
}

/** False when the token is missing or its `exp` has passed (with skew). */
export function isAccessTokenUsable(token?: string): token is string {
  if (!token) return false;
  const exp = readJwtExp(token);
  if (exp === null) return true;
  return exp - EXPIRY_SKEW_SECONDS > Date.now() / 1000;
}

function accessCookieMaxAge(token: string): number {
  const exp = readJwtExp(token);
  if (exp === null) return ACCESS_TOKEN_TTL_SECONDS;
  const remaining = Math.floor(exp - Date.now() / 1000);
  return remaining > 0 ? remaining : ACCESS_TOKEN_TTL_SECONDS;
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
    maxAge: accessCookieMaxAge(tokens.access_token),
  });

  response.cookies.set(REFRESH_COOKIE, tokens.refresh_token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: REFRESH_COOKIE_MAX_AGE,
  });

  response.cookies.set(ROLE_COOKIE, tokens.role, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: REFRESH_COOKIE_MAX_AGE,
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

  response.cookies.set(SESSION_EXPIRED_COOKIE, markExpired ? "1" : "", {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: markExpired ? 120 : 0,
  });
}

/** Pulls a usable token set out of a backend success envelope. */
export function extractTokens(json: BackendEnvelope): AuthTokensResponse | null {
  if (!json.success || !json.data || typeof json.data !== "object") {
    return null;
  }
  const data = json.data as Partial<AuthTokensResponse>;
  if (!data.access_token || !data.refresh_token || !data.user?.platform_role) {
    return null;
  }
  return data as AuthTokensResponse;
}

// ---------------------------------------------------------------------------
// Refresh (call only from app/api/auth/refresh)
// ---------------------------------------------------------------------------

export type RefreshResult =
  | { ok: true; tokens: AuthTokensResponse }
  | { ok: false; kind: "rejected" }
  | {
      ok: false;
      kind: "unavailable";
      reason:
        | "config"
        | "timeout"
        | "network"
        | "bad_response"
        | "backend_error";
    };

// Same-instance guard: two requests with the same refresh token share one call.
const refreshInFlight = new Map<string, Promise<RefreshResult>>();

export function refreshBackendTokens(
  refreshToken: string,
  requestId: string,
  clientIp?: string | null,
): Promise<RefreshResult> {
  const existing = refreshInFlight.get(refreshToken);
  if (existing) return existing;

  const pending = runRefresh(refreshToken, requestId, clientIp).finally(() => {
    refreshInFlight.delete(refreshToken);
  });
  refreshInFlight.set(refreshToken, pending);
  return pending;
}

async function runRefresh(
  refreshToken: string,
  requestId: string,
  clientIp?: string | null,
): Promise<RefreshResult> {
  const result = await callBackendJson(
    "/auth/refresh",
    {
      method: "POST",
      headers: withClientIp(jsonHeaders(), clientIp),
      body: JSON.stringify({
        refresh_token: refreshToken,
        device_label: "Mawjood Web",
      } satisfies components["schemas"]["RefreshTokenDto"]),
    },
    requestId,
  );

  if (result.kind !== "response") {
    // A non-JSON 401/403 is still a rejection.
    if (
      result.kind === "bad_response" &&
      (result.status === 401 || result.status === 403)
    ) {
      return { ok: false, kind: "rejected" };
    }
    return { ok: false, kind: "unavailable", reason: result.kind };
  }

  if (result.status === 401 || result.status === 403) {
    return { ok: false, kind: "rejected" };
  }

  if (!result.ok) {
    return { ok: false, kind: "unavailable", reason: "backend_error" };
  }

  const tokens = extractTokens(result.json);
  if (!tokens) {
    return { ok: false, kind: "unavailable", reason: "bad_response" };
  }
  return { ok: true, tokens };
}

// ---------------------------------------------------------------------------
// Credential exchange (login, register, verify-email, google)
// ---------------------------------------------------------------------------

/**
 * Posts credentials to a backend auth endpoint, sets the session cookies on
 * success, and classifies every failure. Never logs the payload.
 */
export async function exchangeForSession(
  request: NextRequest,
  options: {
    route: string;
    backendPath: string;
    payload: unknown;
    successStatus?: number;
    buildBody: (tokens: AuthTokensResponse) => Record<string, unknown>;
  },
): Promise<NextResponse> {
  const requestId = newRequestId();
  const originError = requireSameOrigin(request, requestId, options.route);
  if (originError) return originError;

  const result = await callBackendJson(
    options.backendPath,
    {
      method: "POST",
      headers: withClientIp(jsonHeaders(), getClientIp(request)),
      body: JSON.stringify(options.payload),
    },
    requestId,
  );

  if (result.kind !== "response") {
    return failureResponse(result, requestId, options.route);
  }

  if (!result.ok) {
    return backendErrorResponse(
      result.status,
      result.json,
      requestId,
      options.route,
    );
  }

  const tokens = extractTokens(result.json);
  if (!tokens) {
    return failureResponse(
      { kind: "bad_response", status: result.status },
      requestId,
      options.route,
    );
  }

  const res = NextResponse.json(
    { ...options.buildBody(tokens), request_id: requestId },
    { status: options.successStatus ?? 200 },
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

/** 400 for a malformed request body, with a request id. */
export function validationErrorResponse(message: string): NextResponse {
  const requestId = newRequestId();
  return errorJson(400, {
    error_code: "VALIDATION_ERROR",
    message,
    request_id: requestId,
  });
}
