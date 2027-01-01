export const API_ERROR_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: "انتهت جلستك أو أنك غير مسجل الدخول. يرجى تسجيل الدخول للمتابعة.",
  FORBIDDEN: "ليس لديك صلاحية للوصول إلى هذا الإجراء.",
  NOT_FOUND: "العنصر المطلوب غير موجود.",
  VALIDATION_ERROR: "يرجى التحقق من البيانات المدخلة والمحاولة مرة أخرى.",
  RATE_LIMITED: "تم إرسال طلبات كثيرة خلال وقت قصير. انتظر قليلاً ثم حاول مجدداً.",
  INVALID_CREDENTIALS: "بيانات الدخول غير صحيحة. تأكد من المعرف وكلمة المرور.",
  ACCOUNT_LOCKED: "تم قفل الحساب مؤقتاً بسبب محاولات دخول متكررة.",
  STORE_NOT_APPROVED: "طلب متجرك لا يزال قيد المراجعة ولم يُعتمد بعد.",
  STORE_SUSPENDED: "تم تعليق المتجر مؤقتاً. تواصل مع الإدارة للمزيد من التفاصيل.",
  OUTSIDE_COVERAGE: "هذا الموقع خارج نطاق التغطية المتاح حالياً.",
  CONFLICT: "هالإيميل مسجّل قبل.",
  EMAIL_ALREADY_IN_USE: "هالإيميل مسجّل قبل.",
  INVALID_OTP_TOKEN: "الرمز غلط. افحصه وجرّب مرة ثانية.",
  OTP_EXPIRED: "انتهت صلاحية الرمز. اطلب رمز جديد.",
  OTP_MAX_ATTEMPTS: "وصلت لحد المحاولات. استنى شوي بعدين اطلب رمز جديد.",
  REAUTH_REQUIRED: "أدخل كلمة السر الحالية لتأكيد تغيير الإيميل.",
  INVALID_WORKING_HOURS: "تأكد من ساعات العمل بحيث يكون وقت الإغلاق بعد وقت الفتح.",
  STORE_ALREADY_EXISTS: "طلبك واصل من أول مرة.",
  DUPLICATE_OFFER: "هالمنتج موجود بقائمتك من قبل.",
  TOKEN_EXPIRED: "انتهت جلستك، يرجى تسجيل الدخول مرة أخرى.",
  SESSION_EXPIRED: "انتهت جلستك، يرجى تسجيل الدخول مرة أخرى.",
  INVALID_REFRESH_TOKEN: "انتهت جلستك، يرجى تسجيل الدخول مرة أخرى.",
  SERVICE_UNAVAILABLE: "الخدمة غير متاحة حالياً، حاول مرة أخرى.",
  UPSTREAM_TIMEOUT: "انتهت مهلة الاتصال بالخادم. حاول مرة أخرى.",
  REQUEST_TIMEOUT: "انتهت مهلة الاتصال بالخادم. يرجى المحاولة مرة أخرى.",
  NETWORK_ERROR: "تعذر الاتصال بالخادم. تأكد من اتصالك بالإنترنت.",
  BAD_UPSTREAM_RESPONSE: "وصل رد غير متوقع من الخادم. حاول مرة أخرى.",
  CONFIG_ERROR: "في مشكلة بإعدادات الموقع. تواصل مع الدعم.",
};

export function getApiErrorMessage(
  code?: string,
  serverMessage?: string,
): string {
  if (code && API_ERROR_MESSAGES[code]) {
    return API_ERROR_MESSAGES[code];
  }
  if (serverMessage && serverMessage.trim().length > 0) {
    return serverMessage;
  }
  return "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.";
}

function hasArabicText(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

function firstNonEmptyString(values: unknown[]): string | undefined {
  for (const val of values) {
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim();
    }
  }
  return undefined;
}

/**
 * Extracts per-field validation messages from an error envelope or ApiError.
 * Supports string[] (NestJS default), [{field, message}], [{property, constraints}],
 * and {field: string | string[]} shapes.
 */
export function getFieldErrors(error: unknown): Record<string, string> {
  if (!error || typeof error !== "object") {
    return {};
  }

  const details =
    "details" in error ? (error as { details?: unknown }).details : undefined;

  if (details === undefined || details === null) {
    return {};
  }

  if (process.env.NODE_ENV === "development") {
    console.debug("[api] validation error details:", details);
  }

  const result: Record<string, string> = {};

  if (Array.isArray(details)) {
    for (const item of details) {
      if (typeof item === "string") {
        const trimmed = item.trim();
        if (!trimmed) continue;

        const colonMatch = /^([a-z][a-zA-Z0-9_.]*)\s*:\s*(.+)$/.exec(trimmed);
        if (colonMatch) {
          const [, field, msg] = colonMatch;
          if (!result[field] && msg.trim()) {
            result[field] = msg.trim();
          }
          continue;
        }

        const spaceMatch = /^([a-z][a-zA-Z0-9_.]*)\s+(.+)$/.exec(trimmed);
        if (spaceMatch) {
          const [, field, rest] = spaceMatch;
          if (!result[field]) {
            result[field] = hasArabicText(rest) ? rest.trim() : trimmed;
          }
        }
        continue;
      }

      if (item && typeof item === "object") {
        const record = item as Record<string, unknown>;

        if (
          typeof record.field === "string" &&
          typeof record.message === "string" &&
          record.message.trim().length > 0
        ) {
          if (!result[record.field]) {
            result[record.field] = record.message.trim();
          }
          continue;
        }

        if (
          typeof record.property === "string" &&
          record.constraints &&
          typeof record.constraints === "object"
        ) {
          const msg = firstNonEmptyString(Object.values(record.constraints));
          if (msg && !result[record.property]) {
            result[record.property] = msg;
          }
        }
      }
    }
    return result;
  }

  if (typeof details === "object") {
    for (const [field, value] of Object.entries(
      details as Record<string, unknown>,
    )) {
      if (typeof value === "string" && value.trim().length > 0) {
        result[field] = value.trim();
      } else if (Array.isArray(value)) {
        const msg = firstNonEmptyString(value);
        if (msg) {
          result[field] = msg;
        }
      }
    }
  }

  return result;
}
