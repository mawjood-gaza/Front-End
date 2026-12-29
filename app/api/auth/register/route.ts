import { NextResponse, type NextRequest } from "next/server";
import type { components } from "@/lib/api/schema";
import {
  fetchBackend,
  setAuthCookies,
  type AuthTokensResponse,
} from "@/lib/api/server";

type RegisterBody = {
  full_name?: string;
  email?: string;
  password?: string;
};

export async function POST(request: NextRequest) {
  let body: RegisterBody;
  try {
    body = (await request.json()) as RegisterBody;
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

  const fullName = body.full_name?.trim() ?? "";
  const email = body.email?.trim() ?? "";
  const password = body.password ?? "";

  if (!fullName || !email || !password) {
    return NextResponse.json(
      {
        success: false,
        error_code: "VALIDATION_ERROR",
        message: "يرجى تعبئة الاسم والإيميل وكلمة السر.",
      },
      { status: 400 },
    );
  }

  const payload: components["schemas"]["RegisterDto"] = {
    full_name: fullName,
    email,
    password,
    role: "MERCHANT",
    device_label: "Mawjood Web",
  };

  try {
    const backendRes = await fetchBackend("/auth/register", {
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
      return NextResponse.json(json, { status: backendRes.status || 400 });
    }

    const {
      access_token,
      refresh_token,
      user,
      verification_sent,
      email_verified,
    } = json.data;

    const response = NextResponse.json(
      { user, verification_sent, email_verified },
      { status: 201 },
    );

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
