import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  clearAuthCookies,
  fetchBackend,
  REFRESH_COOKIE,
  refreshBackendTokens,
  setAuthCookies,
  type AuthTokensResponse,
} from "@/lib/api/server";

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

async function handleProxy(request: NextRequest, context: RouteContext) {
  const { path } = await context.params;
  const targetPath = `/${path.join("/")}${request.nextUrl.search}`;

  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;

  const hasBody = !["GET", "HEAD"].includes(request.method.toUpperCase());
  const rawBody = hasBody ? await request.arrayBuffer() : undefined;

  const sendAttempt = async (token?: string) =>
    fetchBackend(targetPath, {
      method: request.method,
      headers: buildForwardHeaders(request, token),
      body: rawBody && rawBody.byteLength > 0 ? rawBody : undefined,
    });

  try {
    let refreshed: AuthTokensResponse | null = null;
    let backendRes = await sendAttempt(accessToken);

    if (backendRes.status === 401 && refreshToken) {
      refreshed = await refreshBackendTokens(refreshToken);
      if (!refreshed) {
        const failed = NextResponse.json(
          {
            success: false,
            error_code: "UNAUTHORIZED",
            message: "انتهت جلستك، يرجى تسجيل الدخول مرة أخرى.",
          },
          { status: 401 },
        );
        clearAuthCookies(failed, request, true);
        return failed;
      }
      backendRes = await sendAttempt(refreshed.access_token);
    }

    const responseBody = await backendRes.arrayBuffer();
    const responseHeaders = new Headers();
    const resContentType = backendRes.headers.get("content-type");
    if (resContentType) {
      responseHeaders.set("Content-Type", resContentType);
    }

    const nextRes = new NextResponse(responseBody, {
      status: backendRes.status,
      headers: responseHeaders,
    });

    if (refreshed) {
      setAuthCookies(nextRes, request, {
        access_token: refreshed.access_token,
        refresh_token: refreshed.refresh_token,
        role: refreshed.user.platform_role,
      });
    } else if (backendRes.status === 401) {
      clearAuthCookies(nextRes, request, Boolean(accessToken || refreshToken));
    }

    return nextRes;
  } catch {
    return NextResponse.json(
      {
        success: false,
        error_code: "NETWORK_ERROR",
        message: "تعذر الاتصال بالخادم. يرجى المحاولة مرة أخرى.",
      },
      { status: 503 },
    );
  }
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
