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
