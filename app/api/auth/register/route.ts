import type { NextRequest } from "next/server";
import type { components } from "@/lib/api/schema";
import {
  exchangeForSession,
  newRequestId,
  requireSameOrigin,
  validationErrorResponse,
} from "@/lib/api/server";

export const maxDuration = 60;

type RegisterBody = {
  full_name?: string;
  email?: string;
  password?: string;
};

export async function POST(request: NextRequest) {
  const originError = requireSameOrigin(
    request,
    newRequestId(),
    "auth/register",
  );
  if (originError) return originError;

  let body: RegisterBody;
  try {
    body = (await request.json()) as RegisterBody;
  } catch {
    return validationErrorResponse("صيغة البيانات المرسلة غير صالحة.");
  }

  const fullName = body.full_name?.trim() ?? "";
  const email = body.email?.trim() ?? "";
  const password = body.password ?? "";

  if (!fullName || !email || !password) {
    return validationErrorResponse("يرجى تعبئة الاسم والإيميل وكلمة السر.");
  }

  const payload: components["schemas"]["RegisterDto"] = {
    full_name: fullName,
    email,
    password,
    role: "MERCHANT",
    device_label: "Mawjood Web",
  };

  return exchangeForSession(request, {
    route: "auth/register",
    backendPath: "/auth/register",
    payload,
    successStatus: 201,
    buildBody: ({ user, verification_sent, email_verified }) => ({
      user,
      verification_sent,
      email_verified,
    }),
  });
}
