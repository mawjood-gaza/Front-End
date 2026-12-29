import { NextResponse, type NextRequest } from "next/server";
import type { components } from "@/lib/api/schema";
import {
  fetchBackend,
  setAuthCookies,
  type AuthTokensResponse,
} from "@/lib/api/server";

type GoogleBody = {
  id_token?: string;
  role?: "USER" | "MERCHANT";
};

export async function POST(request: NextRequest) {
  let body: GoogleBody;
  try {
    body = (await request.json()) as GoogleBody;
  } catch {
    return NextResponse.json(
      {
        success: false,
        error_code: "VALIDATION_ERROR",
        message: "بيانات المصادقة غير صالحة.",
      },
      { status: 400 },
    );
  }

  const idToken = body.id_token?.trim() ?? "";
  if (!idToken) {
    return NextResponse.json(
      {
        success: false,
        error_code: "VALIDATION_ERROR",
        message: "رمز Google غير متوفر.",
      },
      { status: 400 },
    );
  }

  const payload: components["schemas"]["GoogleAuthDto"] = {
    id_token: idToken,
    role: body.role === "USER" ? "USER" : "MERCHANT",
    device_label: "Mawjood Web",
  };

  try {
    const backendRes = await fetchBackend("/auth/google", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    const json = (await backendRes.json()) as {
      success?: boolean;
      data?: AuthTokensResponse;
      error_code?: string;
      message?: string;
    };

    if (!backendRes.ok || !json.success || !json.data) {
      return NextResponse.json(json, { status: backendRes.status || 401 });
    }

    const { access_token, refresh_token, user } = json.data;
    const response = NextResponse.json({ user }, { status: 200 });
    setAuthCookies(response, request, {
      access_token,
      refresh_token,
      role: user.platform_role,
    });
    return response;
  } catch {
    return NextResponse.json(
      {
        success: false,
        error_code: "NETWORK_ERROR",
        message: "تعذر الاتصال بخادم المصادقة.",
      },
      { status: 503 },
    );
  }
}
