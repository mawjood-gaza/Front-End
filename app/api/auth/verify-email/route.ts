import type { NextRequest } from "next/server";
import type { components } from "@/lib/api/schema";
import {
  exchangeForSession,
  newRequestId,
  requireSameOrigin,
  validationErrorResponse,
} from "@/lib/api/server";

export const maxDuration = 60;

type VerifyBody = {
  email?: string;
  code?: string;
  full_name?: string;
};

export async function POST(request: NextRequest) {
  const originError = requireSameOrigin(
    request,
    newRequestId(),
    "auth/verify-email",
  );
  if (originError) return originError;

  let body: VerifyBody;
  try {
    body = (await request.json()) as VerifyBody;
  } catch {
    return validationErrorResponse("صيغة البيانات المرسلة غير صالحة.");
  }

  const email = body.email?.trim() ?? "";
  const code = body.code?.trim() ?? "";

  if (!email || !code) {
    return validationErrorResponse("يرجى إدخال الإيميل ورمز التحقق.");
  }

  const payload: components["schemas"]["VerifyEmailOtpDto"] = {
    email,
    code,
    full_name: body.full_name?.trim() || undefined,
    role: "MERCHANT",
    device_label: "Mawjood Web",
  };

  return exchangeForSession(request, {
    route: "auth/verify-email",
    backendPath: "/auth/email-otp/verify",
    payload,
    buildBody: (tokens) => ({ user: tokens.user }),
  });
}
