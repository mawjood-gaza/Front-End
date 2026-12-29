import { NextResponse, type NextRequest } from "next/server";
import type { components } from "@/lib/api/schema";
import {
  ACCESS_COOKIE,
  clearAuthCookies,
  fetchBackend,
  REFRESH_COOKIE,
} from "@/lib/api/server";

export async function POST(request: NextRequest) {
  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;

  if (accessToken || refreshToken) {
    const payload: components["schemas"]["LogoutDto"] = {
      refresh_token: refreshToken,
      all_devices: false,
    };

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
    };
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }

    try {
      await fetchBackend("/auth/logout", {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });
    } catch {
      // Clear local session cookies regardless of backend reachability
    }
  }

  const response = NextResponse.json({ success: true }, { status: 200 });
  clearAuthCookies(response, request);
  return response;
}
