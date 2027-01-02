"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { AuthAlert } from "@/components/auth/AuthAlert";
import { Button } from "@/components/ui/Button";
import { PasswordField } from "@/components/ui/PasswordField";
import { ApiError, apiPost } from "@/lib/api/client";
import { getApiErrorMessage, matchFieldErrors } from "@/lib/api/errors";
import type { components } from "@/lib/api/schema";

function containsArabic(text?: string): boolean {
  return Boolean(text && /[\u0600-\u06FF]/.test(text));
}

export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [loading, setLoading] = useState(false);
  const [expired, setExpired] = useState(!token);
  const [done, setDone] = useState(false);
  const [networkError, setNetworkError] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");

  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);

  if (expired) {
    return (
      <div className="flex w-full flex-col gap-4 text-start">
        <div className="flex flex-col gap-1">
          <h1 className="text-h1 text-text-primary">كلمة سر جديدة</h1>
          <p className="text-body text-text-secondary">
            اختار كلمة سر ما استخدمتها قبل.
          </p>
        </div>
        <AuthAlert
          variant="error"
          title="انتهت صلاحية الرابط"
          body="اطلب رابط جديد لتغيير كلمة السر."
        />
        <Link
          href="/forgot-password"
          className="inline-flex h-12 w-full items-center justify-center rounded-md bg-action-primary px-4 text-button text-action-on-primary transition-colors hover:bg-action-primary-hover active:bg-action-primary-pressed"
        >
          طلب رابط جديد
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="flex w-full flex-col gap-4 text-start">
        <div className="flex flex-col gap-1">
          <h1 className="text-h1 text-text-primary">تغيّرت كلمة السر</h1>
          <p className="text-body text-text-secondary">
            ادخل بكلمة السر الجديدة.
          </p>
        </div>

        <Link
          href="/login"
          className="inline-flex h-12 w-full items-center justify-center rounded-md bg-action-primary px-4 text-button text-action-on-primary transition-colors hover:bg-action-primary-hover active:bg-action-primary-pressed"
        >
          دخول
        </Link>
      </div>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    let nextPassErr = "";
    let nextConfirmErr = "";

    if (!password) {
      nextPassErr = "اكتب كلمة السر الجديدة";
    }
    if (!confirmPassword || password !== confirmPassword) {
      nextConfirmErr = "الكلمتين مش متطابقتين";
    }

    setPasswordError(nextPassErr);
    setConfirmError(nextConfirmErr);

    if (nextPassErr) {
      passwordRef.current?.focus();
      return;
    }
    if (nextConfirmErr) {
      confirmRef.current?.focus();
      return;
    }

    setNetworkError(false);
    setAlertMessage("");
    setLoading(true);

    try {
      const payload: components["schemas"]["ResetPasswordDto"] = {
        token,
        new_password: password,
      };
      await apiPost<{ reset?: boolean }>("/auth/reset-password", payload);
      setDone(true);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 0 || err.status >= 500 || err.status === 408) {
          setNetworkError(true);
          return;
        }
        if (err.code === "RESET_TOKEN_INVALID" || err.status === 401) {
          setExpired(true);
          return;
        }
        if (err.code === "VALIDATION_ERROR" || err.status === 400) {
          const { fields: fieldErrors, hasUnmatched } = matchFieldErrors(err, [
            "new_password",
            "password",
          ]);
          const newPassMsg =
            fieldErrors.new_password ?? fieldErrors.password;
          if (newPassMsg !== undefined) {
            setPasswordError(
              containsArabic(newPassMsg)
                ? newPassMsg
                : "كلمة السر ما بتطابق الشروط",
            );
            if (hasUnmatched) {
              setAlertMessage(getApiErrorMessage("VALIDATION_ERROR"));
            }
            setPassword("");
            setConfirmPassword("");
            window.setTimeout(() => passwordRef.current?.focus(), 0);
            return;
          }
          setAlertMessage(
            containsArabic(err.message)
              ? err.message
              : "يرجى التحقق من البيانات المدخلة والمحاولة مرة أخرى.",
          );
          return;
        }
        if (containsArabic(err.message)) {
          setPasswordError(err.message);
          passwordRef.current?.focus();
          return;
        }
      }
      setPasswordError("تأكد أن كلمة السر تحقق شروط الأمان المطلوبة.");
      passwordRef.current?.focus();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="flex w-full flex-col gap-4"
    >
      <div className="flex flex-col gap-1 text-start">
        <h1 className="text-h1 text-text-primary">كلمة سر جديدة</h1>
        <p className="text-body text-text-secondary">
          اختار كلمة سر ما استخدمتها قبل.
        </p>
      </div>

      {networkError && (
        <AuthAlert
          variant="error"
          title="ما قدرنا نوصل للخادم"
          body="بياناتك محفوظة بالحقول. افحص الإنترنت وجرّب."
        />
      )}

      {!networkError && alertMessage && (
        <AuthAlert variant="error" title={alertMessage} />
      )}

      <PasswordField
        ref={passwordRef}
        label="كلمة السر الجديدة"
        autoComplete="new-password"
        placeholder="كلمة السر"
        helperText="شروط كلمة السر حسب إعدادات النظام"
        value={password}
        onChange={(e) => {
          setPassword(e.target.value);
          if (passwordError) setPasswordError("");
        }}
        error={passwordError}
        disabled={loading}
      />

      <PasswordField
        ref={confirmRef}
        label="تأكيد كلمة السر"
        autoComplete="new-password"
        placeholder="أعد كتابتها"
        value={confirmPassword}
        onChange={(e) => {
          setConfirmPassword(e.target.value);
          if (confirmError) setConfirmError("");
        }}
        error={confirmError}
        disabled={loading}
      />

      <Button type="submit" variant="primary" fullWidth loading={loading}>
        {loading ? "جارٍ الحفظ" : "حفظ كلمة السر"}
      </Button>
    </form>
  );
}
