/**
 * CONFLICT and NOT_FOUND are left out on purpose: they mean something else on
 * every screen, so the server's message or the screen's own text is used.
 */
export const API_ERROR_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: "انتهت جلستك أو أنك غير مسجل الدخول. يرجى تسجيل الدخول للمتابعة.",
  FORBIDDEN: "ليس لديك صلاحية للوصول إلى هذا الإجراء.",
  VALIDATION_ERROR: "يرجى التحقق من البيانات المدخلة والمحاولة مرة أخرى.",
  RATE_LIMITED: "تم إرسال طلبات كثيرة خلال وقت قصير. انتظر قليلاً ثم حاول مجدداً.",
  INVALID_CREDENTIALS: "بيانات الدخول غير صحيحة. تأكد من المعرف وكلمة المرور.",
  ACCOUNT_LOCKED: "تم قفل الحساب مؤقتاً بسبب محاولات دخول متكررة.",
  STORE_NOT_APPROVED: "طلب متجرك لا يزال قيد المراجعة ولم يُعتمد بعد.",
  STORE_SUSPENDED: "تم تعليق المتجر مؤقتاً. تواصل مع الإدارة للمزيد من التفاصيل.",
  ACCOUNT_SUSPENDED: "حسابك موقوف حالياً. تواصل مع الإدارة.",
  OFFER_HIDDEN_BY_ADMIN: "الإدارة أخفت هالعرض، وما بتقدر تعدّله هلأ. افتح الإشعارات لتعرف السبب.",
  AREA_NOT_FOUND: "المنطقة المختارة مش موجودة. اختار منطقة ثانية.",
  INVALID_STATE: "ما بينفع تعمل هالخطوة بالحالة الحالية. حدّث الصفحة وشوف آخر حالة.",
  BAD_REQUEST: "في معلومة غلط بالطلب. راجع البيانات وجرّب مرة ثانية.",
  OUTSIDE_COVERAGE: "هذا الموقع خارج نطاق التغطية المتاح حالياً.",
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
  // An English message is a framework default ("Cannot GET ..."), not for users.
  if (serverMessage && hasArabicText(serverMessage)) {
    return serverMessage;
  }
  return "حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.";
}

/** For one row of a list, where the full sentence is too long. */
const SHORT_ERROR_MESSAGES: Record<string, string> = {
  OFFER_HIDDEN_BY_ADMIN: "مخفي من الإدارة",
};

/** Why one item of a bulk action failed. */
export function getItemErrorMessage(code: string, fallback: string): string {
  return SHORT_ERROR_MESSAGES[code] ?? getApiErrorMessage(code, fallback);
}

/** Refusals that retrying can't fix, so the user has to see the real reason. */
const REFUSAL_CODES = new Set([
  "OFFER_HIDDEN_BY_ADMIN",
  "STORE_SUSPENDED",
  "STORE_NOT_APPROVED",
  "ACCOUNT_SUSPENDED",
  "AREA_NOT_FOUND",
  "INVALID_STATE",
  "BAD_REQUEST",
]);

/** The reason a save was refused, or the screen's own "try again" text. */
export function getSaveErrorMessage(error: unknown, fallback: string): string {
  const code =
    error && typeof error === "object" && "code" in error
      ? (error as { code?: unknown }).code
      : undefined;
  return typeof code === "string" && REFUSAL_CODES.has(code)
    ? getApiErrorMessage(code)
    : fallback;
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

type ValidationEntry = { field: string | null; message: string };

const FIELD_NAME = "([a-z][a-zA-Z0-9_.]*)";
/** "الحقل email يجب أن يكون ..." */
const NAMED_FIELD = new RegExp(`^الحقل\\s+${FIELD_NAME}\\s+(.+)$`);
/** "يجب ألا تتجاوز قيمة price_nis عن ..." */
const INLINE_FIELD = new RegExp(
  `(^|\\s)(الحقل|قيمة|طول)\\s+${FIELD_NAME}(?=\\s|$)`,
);
/** "email must be an email" or "email: ..." */
const LEADING_FIELD = new RegExp(`^${FIELD_NAME}(?:\\s*:\\s*|\\s+)(.+)$`);

const INLINE_SUBJECT: Record<string, string> = {
  الحقل: "هالحقل",
  قيمة: "القيمة",
  طول: "الطول",
};

function parseValidationText(text: string): ValidationEntry {
  const named = NAMED_FIELD.exec(text);
  if (named) return { field: named[1], message: named[2] };

  const inline = INLINE_FIELD.exec(text);
  if (inline) {
    return {
      field: inline[3],
      // The technical field name means nothing to the user.
      message: text.replace(inline[0], `${inline[1]}${INLINE_SUBJECT[inline[2]]}`),
    };
  }

  const leading = LEADING_FIELD.exec(text);
  if (leading) {
    return {
      field: leading[1],
      message: hasArabicText(leading[2]) ? leading[2] : text,
    };
  }
  return { field: null, message: text };
}

/**
 * Validation messages of an error envelope or ApiError, best one first:
 * [{field, message}], [{property, constraints}] and {field: string | string[]},
 * then the backend's current sentences, the "الحقل X ..." ones before the rest.
 */
function getValidationEntries(error: unknown): ValidationEntry[] {
  const details =
    error && typeof error === "object" && "details" in error
      ? (error as { details?: unknown }).details
      : undefined;
  if (!details || typeof details !== "object") return [];

  if (process.env.NODE_ENV === "development") {
    console.debug("[api] validation error details:", details);
  }

  const structured: ValidationEntry[] = [];
  const named: ValidationEntry[] = [];
  const other: ValidationEntry[] = [];

  if (!Array.isArray(details)) {
    for (const [field, value] of Object.entries(details)) {
      const message = firstNonEmptyString(Array.isArray(value) ? value : [value]);
      if (message) structured.push({ field, message });
    }
    return structured;
  }

  for (const item of details as unknown[]) {
    if (typeof item === "string") {
      const text = item.trim();
      if (!text) continue;
      (NAMED_FIELD.test(text) ? named : other).push(parseValidationText(text));
    } else if (item && typeof item === "object") {
      const { field, message, property, constraints } = item as Record<string, unknown>;
      const name = firstNonEmptyString([field, property]);
      const text = firstNonEmptyString([
        message,
        ...Object.values(
          constraints && typeof constraints === "object" ? constraints : {},
        ),
      ]);
      if (text) structured.push({ field: name ?? null, message: text });
    }
  }
  return [...structured, ...named, ...other];
}

/** The best validation message of each field, by the backend's field name. */
export function getFieldErrors(error: unknown): Record<string, string> {
  const result: Record<string, string> = {};
  for (const { field, message } of getValidationEntries(error)) {
    if (field) result[field] ??= message;
  }
  return result;
}

/**
 * Validation messages for the fields a form can show. hasUnmatched: something
 * was refused that none of them covers, so the general alert is needed too.
 */
export function matchFieldErrors<K extends string>(
  error: unknown,
  known: readonly K[] | ((field: string) => K | null),
): { fields: Partial<Record<K, string>>; hasUnmatched: boolean } {
  const resolve =
    typeof known === "function"
      ? known
      : (field: string) =>
          // "working_hours.sunday.open" belongs to "working_hours".
          known.find((key) => field === key || field.startsWith(`${key}.`)) ?? null;

  const fields: Partial<Record<K, string>> = {};
  const entries = getValidationEntries(error);
  let hasUnmatched = entries.length === 0;
  for (const { field, message } of entries) {
    const key = field ? resolve(field) : null;
    if (key) fields[key] ??= message;
    else hasUnmatched = true;
  }
  return { fields, hasUnmatched };
}
