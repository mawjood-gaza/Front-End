import { NextResponse, type NextRequest } from "next/server";
import type { components } from "@/lib/api/schema";
import {
  fetchBackend,
  setAuthCookies,
  type AuthTokensResponse,
} from "@/lib/api/server";

type LoginBody = {
  identifier?: string;
  password?: string;
  as?: "merchant" | "admin";
};

export async function POST(request: NextRequest) {
  let body: LoginBody;
  try {
    body = (await request.json()) as LoginBody;
  } catch {
    return NextResponse.json(
      {
        success: false,
        error_code: "VALIDATION_ERROR",
        message: "صيغة البيانات المرسلة غير صالحة.",
      },
      { status: 400 },
    );
  }

  const identifier = body.identifier?.trim() ?? "";
  const password = body.password ?? "";
  const roleTarget = body.as === "admin" ? "admin" : "merchant";

  if (!identifier || !password) {
    return NextResponse.json(
      {
        success: false,
        error_code: "VALIDATION_ERROR",
        message: "يرجى إدخال البريد الإلكتروني أو رقم الهاتف وكلمة المرور.",
      },
      { status: 400 },
    );
  }

  const endpoint = roleTarget === "admin" ? "/auth/admin/login" : "/auth/login";
  const payload:
    | components["schemas"]["PasswordLoginDto"]
    | components["schemas"]["AdminLoginDto"] = {
    identifier,
    password,
    device_label: "Mawjood Web",
  };

  try {
    const backendRes = await fetchBackend(endpoint, {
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
      details?: string[];
      request_id?: string;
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
        message: "تعذر الاتصال بخادم المصادقة. يرجى المحاولة مرة أخرى.",
      },
      { status: 503 },
    );
  }
}
