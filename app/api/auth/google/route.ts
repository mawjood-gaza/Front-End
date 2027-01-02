import type { NextRequest } from "next/server";
import type { components } from "@/lib/api/schema";
import {
  exchangeForSession,
  newRequestId,
  requireSameOrigin,
  validationErrorResponse,
} from "@/lib/api/server";

export const maxDuration = 60;

type GoogleBody = {
  id_token?: string;
  role?: "USER" | "MERCHANT";
};

export async function POST(request: NextRequest) {
  const originError = requireSameOrigin(request, newRequestId(), "auth/google");
  if (originError) return originError;

  let body: GoogleBody;
  try {
    body = (await request.json()) as GoogleBody;
  } catch {
    return validationErrorResponse("بيانات المصادقة غير صالحة.");
  }

  const idToken = body.id_token?.trim() ?? "";
  if (!idToken) {
    return validationErrorResponse("رمز Google غير متوفر.");
  }

  const payload: components["schemas"]["GoogleAuthDto"] = {
    id_token: idToken,
    role: body.role === "USER" ? "USER" : "MERCHANT",
    device_label: "Mawjood Web",
  };

  return exchangeForSession(request, {
    route: "auth/google",
    backendPath: "/auth/google",
    payload,
    buildBody: (tokens) => ({ user: tokens.user }),
  });
}
