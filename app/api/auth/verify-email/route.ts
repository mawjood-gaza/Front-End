import { NextResponse, type NextRequest } from "next/server";
import type { components } from "@/lib/api/schema";
import {
  fetchBackend,
  setAuthCookies,
  type AuthTokensResponse,
} from "@/lib/api/server";

type VerifyBody = {
  email?: string;
  code?: string;
  full_name?: string;
};

export async function POST(request: NextRequest) {
  let body: VerifyBody;
  try {
    body = (await request.json()) as VerifyBody;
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

  const email = body.email?.trim() ?? "";
  const code = body.code?.trim() ?? "";

  if (!email || !code) {
    return NextResponse.json(
      {
        success: false,
        error_code: "VALIDATION_ERROR",
        message: "يرجى إدخال الإيميل ورمز التحقق.",
      },
      { status: 400 },
    );
  }

  const payload: components["schemas"]["VerifyEmailOtpDto"] = {
    email,
    code,
    full_name: body.full_name?.trim() || undefined,
    role: "MERCHANT",
    device_label: "Mawjood Web",
  };

  try {
    const backendRes = await fetchBackend("/auth/email-otp/verify", {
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
