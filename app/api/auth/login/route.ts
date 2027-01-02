import type { NextRequest } from "next/server";
import type { components } from "@/lib/api/schema";
import {
  exchangeForSession,
  newRequestId,
  requireSameOrigin,
  validationErrorResponse,
} from "@/lib/api/server";

export const maxDuration = 60;

type LoginBody = {
  identifier?: string;
  password?: string;
  as?: "merchant" | "admin";
};

export async function POST(request: NextRequest) {
  const originError = requireSameOrigin(request, newRequestId(), "auth/login");
  if (originError) return originError;

  let body: LoginBody;
  try {
    body = (await request.json()) as LoginBody;
  } catch {
    return validationErrorResponse("صيغة البيانات المرسلة غير صالحة.");
  }

  const identifier = body.identifier?.trim() ?? "";
  const password = body.password ?? "";
  const isAdmin = body.as === "admin";

  if (!identifier || !password) {
    return validationErrorResponse(
      "يرجى إدخال البريد الإلكتروني أو رقم الهاتف وكلمة المرور.",
    );
  }

  const payload:
    | components["schemas"]["PasswordLoginDto"]
    | components["schemas"]["AdminLoginDto"] = {
    identifier,
    password,
    device_label: "Mawjood Web",
  };

  return exchangeForSession(request, {
    route: isAdmin ? "auth/admin-login" : "auth/login",
    backendPath: isAdmin ? "/auth/admin/login" : "/auth/login",
    payload,
    buildBody: (tokens) => ({ user: tokens.user }),
  });
}
