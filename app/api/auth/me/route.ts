import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  clearAuthCookies,
  fetchBackend,
  REFRESH_COOKIE,
  refreshBackendTokens,
  setAuthCookies,
  type AuthTokensResponse,
  type UserProfile,
} from "@/lib/api/server";

async function fetchCurrentUser(accessToken: string): Promise<Response> {
  return fetchBackend("/me", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
    },
  });
}

export async function GET(request: NextRequest) {
  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;

  if (!accessToken && !refreshToken) {
    return NextResponse.json(
      {
        success: false,
        error_code: "UNAUTHORIZED",
        message: "يرجى تسجيل الدخول للمتابعة.",
      },
      { status: 401 },
    );
  }

  try {
    let refreshed: AuthTokensResponse | null = null;
    let res = accessToken ? await fetchCurrentUser(accessToken) : null;

    if ((!res || res.status === 401) && refreshToken) {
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
      res = await fetchCurrentUser(refreshed.access_token);
    }

    if (!res || !res.ok) {
      const status = res?.status ?? 401;
      const errJson = res
        ? await res.json().catch(() => null)
        : {
            success: false,
            error_code: "UNAUTHORIZED",
            message: "يرجى تسجيل الدخول للمتابعة.",
          };
      const failed = NextResponse.json(
        errJson ?? {
          success: false,
          error_code: "UNAUTHORIZED",
          message: "يرجى تسجيل الدخول للمتابعة.",
        },
        { status },
      );
      if (status === 401) {
        clearAuthCookies(failed, request, Boolean(accessToken || refreshToken));
      }
      return failed;
    }

    const json = (await res.json()) as {
      success?: boolean;
      data?: UserProfile;
    };

    const response = NextResponse.json(
      { user: json.data ?? null },
      { status: 200 },
    );
    if (refreshed) {
      setAuthCookies(response, request, {
        access_token: refreshed.access_token,
        refresh_token: refreshed.refresh_token,
        role: refreshed.user.platform_role,
      });
    }
    return response;
  } catch {
    return NextResponse.json(
      {
        success: false,
        error_code: "NETWORK_ERROR",
        message: "تعذر جلب بيانات الحساب حالياً.",
      },
      { status: 503 },
    );
  }
}
