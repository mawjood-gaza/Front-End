import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  backendErrorResponse,
  failureResponse,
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
} from "@/lib/api/server";

export const maxDuration = 60;

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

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

async function handleProxy(request: NextRequest, context: RouteContext) {
  const requestId = newRequestId();
  const { path } = await context.params;
  const route = logRoute(path);
  const targetPath = `/${path.join("/")}${request.nextUrl.search}`;

  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;

  // Access token gone or expired but a refresh token exists: let the browser
  // refresh through its single-flight path. The proxy never refreshes.
  if (refreshToken && !isAccessTokenUsable(accessToken)) {
    return tokenExpiredResponse(requestId);
  }

  const hasBody = !["GET", "HEAD"].includes(request.method.toUpperCase());
  const rawBody = hasBody ? await request.arrayBuffer() : undefined;

  const sent = await sendToBackend(
    targetPath,
    {
      method: request.method,
      headers: buildForwardHeaders(request, accessToken),
      body: rawBody && rawBody.byteLength > 0 ? rawBody : undefined,
    },
    requestId,
  );
  if (sent.kind !== "ok") {
    return failureResponse(sent, requestId, route);
  }

  const backendRes = sent.res;
  const body = await readBody(() => backendRes.arrayBuffer());
  if (!("ok" in body)) {
    return failureResponse(body, requestId, route);
  }

  const contentType = backendRes.headers.get("content-type");
  const isJson = isJsonContentType(contentType);

  if (backendRes.status >= 400) {
    const envelope = isJson
      ? parseEnvelope(new TextDecoder().decode(body.value))
      : null;

    if (!envelope) {
      return failureResponse(
        { kind: "bad_response", status: backendRes.status },
        requestId,
        route,
      );
    }

    if (backendRes.status === 401) {
      if (refreshToken && isAccessTokenRejection(envelope.error_code)) {
        return tokenExpiredResponse(requestId);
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
        return sessionEndedResponse(request, requestId, "SESSION_EXPIRED", true);
      }
    }

    return backendErrorResponse(backendRes.status, envelope, requestId, route);
  }

  const responseHeaders = new Headers();
  if (contentType) responseHeaders.set("Content-Type", contentType);
  const disposition = backendRes.headers.get("content-disposition");
  if (disposition) responseHeaders.set("Content-Disposition", disposition);
  responseHeaders.set(REQUEST_ID_HEADER, requestId);

  const nullBodyStatus = [204, 205, 304].includes(backendRes.status);
  return new NextResponse(nullBodyStatus ? null : body.value, {
    status: backendRes.status,
    headers: responseHeaders,
  });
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
