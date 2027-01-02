import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  backendErrorResponse,
  badRequestErrorResponse,
  failureResponse,
  forbiddenErrorResponse,
  getApiBaseUrl,
  getClientIp,
  isAccessTokenRejection,
  isAccessTokenUsable,
  logServerEvent,
  newRequestId,
  parseEnvelope,
  readBody,
  REFRESH_COOKIE,
  REQUEST_ID_HEADER,
  sendToBackend,
  sessionEndedResponse,
  tokenExpiredResponse,
  withClientIp,
} from "@/lib/api/server";

export const maxDuration = 60;

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

const PROXY_PREFIX = "/api/proxy/";
const ENCODED_SLASH_RE = /%2f|%5c/i;
const FORBIDDEN_CHARS_RE = /[\\?#\u0000-\u001F\u007F]/;
const URL_SCHEME_RE = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

/**
 * Auth paths that issue/rotate tokens or create/end a session must go only
 * through app/api/auth/* so raw tokens never reach browser code.
 * Note: auth/set-password and me/email/* are intentionally left unblocked for
 * now (per task scope; auth/set-password should be moved to app/api/auth/* in
 * the account page task).
 */
const BLOCKED_AUTH_PATHS = new Set([
  "auth/login",
  "auth/admin/login",
  "auth/register",
  "auth/google",
  "auth/refresh",
  "auth/logout",
  "auth/email-otp/verify",
  "auth/verify-otp",
]);

function withProxySecurityHeaders(res: NextResponse): NextResponse {
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("X-Content-Type-Options", "nosniff");
  return res;
}

function extractRawProxyTail(requestUrl: string): string | null {
  const schemeIdx = requestUrl.indexOf("://");
  const pathStart =
    schemeIdx === -1 ? 0 : requestUrl.indexOf("/", schemeIdx + 3);
  if (pathStart === -1) return null;
  const rest = requestUrl.slice(pathStart);
  const queryIdx = rest.indexOf("?");
  const hashIdx = rest.indexOf("#");
  const endIdx =
    queryIdx === -1
      ? hashIdx
      : hashIdx === -1
        ? queryIdx
        : Math.min(queryIdx, hashIdx);
  const rawPathname = endIdx === -1 ? rest : rest.slice(0, endIdx);
  if (!rawPathname.startsWith(PROXY_PREFIX)) return null;
  return rawPathname.slice(PROXY_PREFIX.length);
}

function isBadSegment(rawSegment: string): boolean {
  if (!rawSegment) return true;
  if (ENCODED_SLASH_RE.test(rawSegment)) return true;
  if (FORBIDDEN_CHARS_RE.test(rawSegment)) return true;
  if (rawSegment.includes("/")) return true;
  if (rawSegment === "." || rawSegment === ".." || rawSegment.includes("..")) {
    return true;
  }

  let decoded: string;
  try {
    decoded = decodeURIComponent(rawSegment);
  } catch {
    return true;
  }

  if (!decoded) return true;
  if (ENCODED_SLASH_RE.test(decoded)) return true;
  if (FORBIDDEN_CHARS_RE.test(decoded)) return true;
  if (decoded.includes("/")) return true;
  if (decoded === "." || decoded === ".." || decoded.includes("..")) {
    return true;
  }

  return false;
}

function isAbsoluteUrlAttempt(value: string): boolean {
  return (
    value.includes("://") ||
    value.startsWith("//") ||
    URL_SCHEME_RE.test(value)
  );
}

function validateAndNormalizeProxyPath(
  request: NextRequest,
  path: string[],
): { ok: true; targetPath: string; canonicalPath: string } | { ok: false } {
  const rawTail = extractRawProxyTail(request.url);
  if (!rawTail || isAbsoluteUrlAttempt(rawTail)) {
    return { ok: false };
  }
  if (ENCODED_SLASH_RE.test(rawTail) || FORBIDDEN_CHARS_RE.test(rawTail)) {
    return { ok: false };
  }

  const rawSegments = rawTail.split("/");
  if (rawSegments.length === 0 || rawSegments.some(isBadSegment)) {
    return { ok: false };
  }

  if (!Array.isArray(path) || path.length === 0) {
    return { ok: false };
  }
  if (isAbsoluteUrlAttempt(path[0])) {
    return { ok: false };
  }
  for (const segment of path) {
    if (isBadSegment(segment) || isAbsoluteUrlAttempt(segment)) {
      return { ok: false };
    }
  }

  let baseUrl: URL;
  try {
    baseUrl = new URL(getApiBaseUrl());
  } catch {
    return { ok: false };
  }

  const basePrefix = baseUrl.pathname.replace(/\/+$/, "");
  const encodedPath = path.map((seg) => encodeURIComponent(seg)).join("/");

  let candidate: URL;
  try {
    candidate = new URL(
      `${basePrefix}/${encodedPath}${request.nextUrl.search}`,
      baseUrl.origin,
    );
  } catch {
    return { ok: false };
  }

  if (
    candidate.origin !== baseUrl.origin ||
    !candidate.pathname.startsWith(`${basePrefix}/`)
  ) {
    return { ok: false };
  }

  // Canonical path relative to /api/v1, stripping any repeated /api/v1 prefix
  // so /api/proxy/api/v1/auth/login cannot bypass the blocklist.
  let canonical = candidate.pathname.slice(basePrefix.length);
  while (/^\/api\/v1(?=\/|$)/i.test(canonical)) {
    canonical = canonical.slice("/api/v1".length) || "/";
  }
  canonical = canonical.replace(/^\/+/, "").replace(/\/+$/, "").toLowerCase();

  return {
    ok: true,
    targetPath: `/${encodedPath}${request.nextUrl.search}`,
    canonicalPath: canonical,
  };
}

function buildForwardHeaders(
  request: NextRequest,
  accessToken?: string,
): Headers {
  const headers = new Headers();
  const contentType = request.headers.get("content-type");
  const accept = request.headers.get("accept");
  const acceptLanguage = request.headers.get("accept-language");
  const idempotencyKey = request.headers.get("idempotency-key");

  if (contentType) headers.set("Content-Type", contentType);
  headers.set("Accept", accept ?? "application/json");
  if (acceptLanguage) headers.set("Accept-Language", acceptLanguage);
  if (idempotencyKey) headers.set("Idempotency-Key", idempotencyKey);
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  withClientIp(headers, getClientIp(request));

  return headers;
}

/**
 * Route name for logs: only the first two path segments, never the query or
 * deeper segments (upload tickets and ids live there).
 */
function logRoute(path: string[]): string {
  return `proxy/${path.slice(0, 2).join("/")}`;
}

function isJsonContentType(contentType: string | null): boolean {
  return Boolean(contentType && contentType.includes("json"));
}

async function handleProxy(
  request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  const requestId = newRequestId();
  const { path } = await context.params;
  const route = logRoute(path);

  const validated = validateAndNormalizeProxyPath(request, path);
  if (!validated.ok) {
    logServerEvent({
      route: "proxy/invalid-path",
      reason: "invalid_path",
      requestId,
      status: 400,
      errorCode: "INVALID_PATH",
    });
    return withProxySecurityHeaders(
      badRequestErrorResponse(
        "INVALID_PATH",
        "مسار الطلب غير صالح.",
        requestId,
      ),
    );
  }

  if (BLOCKED_AUTH_PATHS.has(validated.canonicalPath)) {
    logServerEvent({
      route: "proxy/blocked-auth",
      reason: "blocked_auth_path",
      requestId,
      status: 403,
      errorCode: "FORBIDDEN_PROXY_PATH",
    });
    return withProxySecurityHeaders(
      forbiddenErrorResponse(
        "FORBIDDEN_PROXY_PATH",
        "هذا المسار غير متاح عبر البروكسي.",
        requestId,
      ),
    );
  }

  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;

  // Access token gone or expired but a refresh token exists: let the browser
  // refresh through its single-flight path. The proxy never refreshes.
  if (refreshToken && !isAccessTokenUsable(accessToken)) {
    return withProxySecurityHeaders(tokenExpiredResponse(requestId));
  }

  const hasBody = !["GET", "HEAD"].includes(request.method.toUpperCase());
  const rawBody = hasBody ? await request.arrayBuffer() : undefined;

  const sent = await sendToBackend(
    validated.targetPath,
    {
      method: request.method,
      headers: buildForwardHeaders(request, accessToken),
      body: rawBody && rawBody.byteLength > 0 ? rawBody : undefined,
    },
    requestId,
  );
  if (sent.kind !== "ok") {
    return withProxySecurityHeaders(failureResponse(sent, requestId, route));
  }

  const backendRes = sent.res;
  const body = await readBody(() => backendRes.arrayBuffer());
  if (!("ok" in body)) {
    return withProxySecurityHeaders(failureResponse(body, requestId, route));
  }

  const contentType = backendRes.headers.get("content-type");
  const isJson = isJsonContentType(contentType);

  if (backendRes.status >= 400) {
    const envelope = isJson
      ? parseEnvelope(new TextDecoder().decode(body.value))
      : null;

    if (!envelope) {
      return withProxySecurityHeaders(
        failureResponse(
          { kind: "bad_response", status: backendRes.status },
          requestId,
          route,
        ),
      );
    }

    if (backendRes.status === 401) {
      if (refreshToken && isAccessTokenRejection(envelope.error_code)) {
        return withProxySecurityHeaders(tokenExpiredResponse(requestId));
      }
      if (!refreshToken && accessToken) {
        // Only an access token, and the backend refused it: the session is over.
        logServerEvent({
          route,
          reason: "session_ended",
          requestId,
          status: 401,
          errorCode: envelope.error_code,
        });
        return withProxySecurityHeaders(
          sessionEndedResponse(request, requestId, "SESSION_EXPIRED", true),
        );
      }
    }

    return withProxySecurityHeaders(
      backendErrorResponse(backendRes.status, envelope, requestId, route),
    );
  }

  const responseHeaders = new Headers();
  if (contentType) responseHeaders.set("Content-Type", contentType);
  const disposition = backendRes.headers.get("content-disposition");
  if (disposition) responseHeaders.set("Content-Disposition", disposition);
  responseHeaders.set(REQUEST_ID_HEADER, requestId);

  const nullBodyStatus = [204, 205, 304].includes(backendRes.status);
  return withProxySecurityHeaders(
    new NextResponse(nullBodyStatus ? null : body.value, {
      status: backendRes.status,
      headers: responseHeaders,
    }),
  );
}

export async function GET(request: NextRequest, context: RouteContext) {
  return handleProxy(request, context);
}

export async function POST(request: NextRequest, context: RouteContext) {
  return handleProxy(request, context);
}

export async function PUT(request: NextRequest, context: RouteContext) {
  return handleProxy(request, context);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return handleProxy(request, context);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return handleProxy(request, context);
}
