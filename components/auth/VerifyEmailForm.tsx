"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AuthAlert } from "@/components/auth/AuthAlert";
import { PENDING_VERIFY_EMAIL_KEY } from "@/components/auth/RegisterForm";
import { CheckCircleIcon } from "@/components/icons/MawjoodIcons";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { OtpInput } from "@/components/ui/OtpInput";
import { PasswordField } from "@/components/ui/PasswordField";
import { Skeleton } from "@/components/ui/Skeleton";
import { TextField } from "@/components/ui/TextField";
import { ApiError, apiPost, CLIENT_TIMEOUT_MS } from "@/lib/api/client";
import type { UserProfile } from "@/lib/api/constants";
import type { components } from "@/lib/api/schema";
import { beginWakeTrack } from "@/lib/api/wakeStore";
import { useMe } from "@/lib/hooks/useMe";
import { fetchMyStoreOrNull } from "@/lib/merchant/useStoreAccess";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESEND_COUNTDOWN_SECONDS = 45;
const VERIFY_TIMEOUT_MS = CLIENT_TIMEOUT_MS;

function formatCountdown(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function readPendingEmail(): string {
  if (typeof window === "undefined") return "";
  try {
    return sessionStorage.getItem(PENDING_VERIFY_EMAIL_KEY) ?? "";
  } catch {
    return "";
  }
}

export function VerifyEmailForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const {
    data: me,
    isLoading: meLoading,
    isError: meFailed,
    refetch: refetchMe,
  } = useMe();

  const [view, setView] = useState<"verify" | "change-email" | "verified">(
    "verify",
  );
  const [storedEmail, setStoredEmail] = useState<string>(() => readPendingEmail());
  const [changedEmail, setChangedEmail] = useState<string>("");
  const [usingChangedEmail, setUsingChangedEmail] = useState(false);

  const [code, setCode] = useState("");
  const [otpError, setOtpError] = useState("");
  const [loading, setLoading] = useState(false);
  const [networkFailed, setNetworkFailed] = useState(false);
  const [rateLimited, setRateLimited] = useState(false);
  const [countdown, setCountdown] = useState(RESEND_COUNTDOWN_SECONDS);
  const [alert, setAlert] = useState<{
    variant: "error" | "info" | "success";
    title: string;
    body?: string;
  } | null>(null);

  const [newEmail, setNewEmail] = useState("");
  const [newEmailError, setNewEmailError] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [needsReauth, setNeedsReauth] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [changeLoading, setChangeLoading] = useState(false);

  const newEmailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const meEmail = typeof me?.email === "string" ? me.email : "";
  const activeEmail = changedEmail || storedEmail || meEmail;

  const shouldCheckStore = Boolean(
    me && me.platform_role === "MERCHANT" && me.email_verified && view === "verify",
  );

  const storeQuery = useQuery({
    queryKey: ["merchant", "store"],
    queryFn: fetchMyStoreOrNull,
    enabled: shouldCheckStore,
    retry: false,
  });

  useEffect(() => {
    if (meLoading) return;
    if (!me) {
      // Only a real "not signed in" answer leads to login, not a failed request.
      if (meFailed) return;
      router.replace("/login?next=/verify-email");
      return;
    }
    if (me.platform_role === "ADMIN") {
      router.replace("/admin");
      return;
    }
    if (shouldCheckStore && storeQuery.data) {
      router.replace(
        storeQuery.data.status === "approved"
          ? "/merchant"
          : "/merchant/store-application/status",
      );
    }
  }, [me, meFailed, meLoading, router, shouldCheckStore, storeQuery.data]);

  useEffect(() => {
    if (view !== "verify" || countdown <= 0) return;
    const timer = window.setInterval(() => {
      setCountdown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [view, countdown]);

  async function verifyCode(targetCode: string) {
    if (loading || targetCode.length !== 6 || !activeEmail) return;

    setOtpError("");
    setAlert(null);
    setNetworkFailed(false);
    setLoading(true);

    try {
      if (usingChangedEmail) {
        const payload: components["schemas"]["VerifyEmailChangeDto"] = {
          new_email: activeEmail,
          code: targetCode,
        };
        const updatedUser = await apiPost<UserProfile>(
          "/me/email/verify-change",
          payload,
        );
        queryClient.setQueryData(["auth", "me"], updatedUser);
      } else {
        const controller = new AbortController();
        const timeout = window.setTimeout(
          () => controller.abort(),
          VERIFY_TIMEOUT_MS,
        );
        const stopWakeTrack = beginWakeTrack();

        try {
          const res = await fetch("/api/auth/verify-email", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify({
              email: activeEmail,
              code: targetCode,
              full_name: me?.full_name,
            }),
            signal: controller.signal,
          });

          const contentType = res.headers.get("content-type") ?? "";
          const json = contentType.includes("application/json")
            ? ((await res.json()) as {
                user?: UserProfile;
                error_code?: string;
                message?: string;
              })
            : null;

          if (res.status >= 500) {
            throw new ApiError({
              status: res.status,
              code: "SERVER_ERROR",
              message: "ما قدرنا نتحقق من الرمز",
            });
          }

          if (!res.ok || !json?.user) {
            throw new ApiError({
              status: res.status,
              code: json?.error_code ?? "INVALID_OTP_TOKEN",
              message: json?.message ?? "الرمز غلط. افحصه وجرّب مرة ثانية.",
            });
          }

          queryClient.setQueryData(["auth", "me"], json.user);
        } finally {
          window.clearTimeout(timeout);
          stopWakeTrack();
        }
      }

      try {
        sessionStorage.removeItem(PENDING_VERIFY_EMAIL_KEY);
      } catch {
        // Ignore sessionStorage errors
      }
      setView("verified");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 0 || err.status >= 500 || err.status === 408) {
          setNetworkFailed(true);
          setAlert({
            variant: "error",
            title: "ما قدرنا نتحقق من الرمز",
            body: "افحص الإنترنت وجرّب مرة ثانية.",
          });
          return;
        }

        if (err.status === 429 || err.code === "OTP_MAX_ATTEMPTS" || err.code === "RATE_LIMITED") {
          setRateLimited(true);
          setAlert({
            variant: "error",
            title: "وصلت لحد المحاولات",
            body: "استنى شوي بعدين اطلب رمز جديد.",
          });
          return;
        }

        if (err.code === "OTP_EXPIRED") {
          setOtpError("انتهت صلاحية الرمز. اطلب رمز جديد.");
          setCode("");
          return;
        }

        setOtpError("الرمز غلط. افحصه وجرّب مرة ثانية.");
        setCode("");
        return;
      }

      setNetworkFailed(true);
      setAlert({
        variant: "error",
        title: "ما قدرنا نتحقق من الرمز",
        body: "افحص الإنترنت وجرّب مرة ثانية.",
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (loading || rateLimited || countdown > 0 || !activeEmail) return;

    setOtpError("");
    setAlert(null);
    setLoading(true);

    try {
      if (usingChangedEmail) {
        const payload: components["schemas"]["RequestEmailChangeDto"] = {
          new_email: activeEmail,
          ...(currentPassword ? { password: currentPassword } : {}),
        };
        await apiPost("/me/email/request-change", payload);
      } else {
        const payload: components["schemas"]["RequestEmailOtpDto"] = {
          email: activeEmail,
        };
        await apiPost("/auth/email-otp/request", payload);
      }

      setCountdown(RESEND_COUNTDOWN_SECONDS);
      setAlert({
        variant: "success",
        title: "بعتنا رمز جديد",
        body: "استخدم آخر رمز وصلك.",
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) {
        setRateLimited(true);
        setAlert({
          variant: "error",
          title: "وصلت لحد المحاولات",
          body: "استنى شوي بعدين اطلب رمز جديد.",
        });
      } else {
        setAlert({
          variant: "error",
          title: "ما قدرنا نبعت رمز جديد",
          body: "افحص الإنترنت وجرّب مرة ثانية.",
        });
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleChangeEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (changeLoading) return;

    const trimmed = newEmail.trim();
    if (!EMAIL_REGEX.test(trimmed)) {
      setNewEmailError("اكتب إيميل صحيح");
      newEmailRef.current?.focus();
      return;
    }

    if (needsReauth && !currentPassword) {
      setPasswordError("أدخل كلمة السر الحالية لتأكيد تغيير الإيميل");
      passwordRef.current?.focus();
      return;
    }

    setNewEmailError("");
    setPasswordError("");
    setAlert(null);
    setChangeLoading(true);

    try {
      const payload: components["schemas"]["RequestEmailChangeDto"] = {
        new_email: trimmed,
        ...(currentPassword ? { password: currentPassword } : {}),
      };
      await apiPost("/me/email/request-change", payload);

      setChangedEmail(trimmed);
      setStoredEmail(trimmed);
      setUsingChangedEmail(true);
      try {
        sessionStorage.setItem(PENDING_VERIFY_EMAIL_KEY, trimmed);
      } catch {
        // Ignore sessionStorage errors
      }
      setCode("");
      setOtpError("");
      setRateLimited(false);
      setCountdown(RESEND_COUNTDOWN_SECONDS);
      setAlert({
        variant: "success",
        title: "بعتنا رمز جديد",
        body: "استخدم آخر رمز وصلك.",
      });
      setView("verify");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 409 || err.code === "EMAIL_ALREADY_IN_USE") {
          setNewEmailError("هالإيميل مسجّل قبل");
          window.setTimeout(() => newEmailRef.current?.focus(), 0);
          return;
        }
        if (err.code === "REAUTH_REQUIRED") {
          setNeedsReauth(true);
          setPasswordError("أدخل كلمة السر الحالية لتأكيد تغيير الإيميل");
          window.setTimeout(() => passwordRef.current?.focus(), 0);
          return;
        }
        if (err.status === 401 || err.code === "INVALID_PASSWORD") {
          setNeedsReauth(true);
          setPasswordError("كلمة السر الحالية غير صحيحة");
          window.setTimeout(() => passwordRef.current?.focus(), 0);
          return;
        }
        setAlert({
          variant: "error",
          title: err.message,
        });
      } else {
        setAlert({
          variant: "error",
          title: "ما قدرنا نغيّر الإيميل",
          body: "افحص الإنترنت وجرّب مرة ثانية.",
        });
      }
    } finally {
      setChangeLoading(false);
    }
  }

  if (meLoading || (shouldCheckStore && (storeQuery.isLoading || storeQuery.isSuccess))) {
    return (
      <div className="flex w-full flex-col gap-4">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="h-6 w-64" />
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  if (!me && meFailed) {
    return (
      <ErrorState
        title="ما قدرنا نفتح صفحة التأكيد"
        description="حسابك موجود. افحص الإنترنت وجرّب مرة ثانية."
        actionLabel="إعادة المحاولة"
        onRetry={() => void refetchMe()}
      />
    );
  }

  if (view === "verified" || (shouldCheckStore && storeQuery.isError)) {
    return (
      <div className="flex w-full flex-col items-start gap-4 text-start">
        <div className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-surface-product text-status-available">
          <CheckCircleIcon className="size-[26px]" />
        </div>

        <div className="flex flex-col gap-1">
          <h1 className="text-h1 text-text-primary">تم تأكيد إيميلك</h1>
          <p className="text-body text-text-secondary">
            باقي تعبّي معلومات المتجر وتبعتها للمراجعة. تأكيد الإيميل ما يعني
            إن المتجر صار معتمد.
          </p>
        </div>

        <Link
          href="/merchant/store-application"
          className="inline-flex h-12 w-full items-center justify-center rounded-md bg-action-primary px-4 text-button text-action-on-primary transition-colors hover:bg-action-primary-hover active:bg-action-primary-pressed"
        >
          تعبئة معلومات المتجر
        </Link>
      </div>
    );
  }

  if (view === "change-email") {
    return (
      <form
        noValidate
        onSubmit={handleChangeEmailSubmit}
        className="flex w-full flex-col gap-4"
      >
        <div className="flex flex-col gap-1 text-start">
          <h1 className="text-h1 text-text-primary">تغيير الإيميل</h1>
          <p className="text-body text-text-secondary">
            بنبعت رمز جديد على الإيميل اللي بتكتبه.
          </p>
        </div>

        {alert && (
          <AuthAlert
            variant={alert.variant}
            title={alert.title}
            body={alert.body}
          />
        )}

        <TextField
          ref={newEmailRef}
          label="الإيميل الجديد"
          type="email"
          autoComplete="email"
          placeholder="name@example.com"
          value={newEmail}
          onChange={(e) => {
            setNewEmail(e.target.value);
            if (newEmailError) setNewEmailError("");
          }}
          error={newEmailError}
          disabled={changeLoading}
        />

        {needsReauth && (
          <PasswordField
            ref={passwordRef}
            label="كلمة السر الحالية"
            autoComplete="current-password"
            placeholder="كلمة السر"
            value={currentPassword}
            onChange={(e) => {
              setCurrentPassword(e.target.value);
              if (passwordError) setPasswordError("");
            }}
            error={passwordError}
            disabled={changeLoading}
          />
        )}

        <Button
          type="submit"
          variant="primary"
          fullWidth
          loading={changeLoading}
        >
          {changeLoading ? "جارٍ الإرسال" : "إرسال الرمز"}
        </Button>

        <div className="flex w-full items-center justify-center">
          <button
            type="button"
            onClick={() => {
              setAlert(null);
              setView("verify");
            }}
            className="inline-flex min-h-12 cursor-pointer items-center px-3 text-button text-text-link hover:underline"
          >
            رجوع
          </button>
        </div>
      </form>
    );
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void verifyCode(code);
      }}
      className="flex w-full flex-col gap-4"
    >
      <div className="flex flex-col gap-1 text-start">
        <h1 className="text-h1 text-text-primary">أكّد إيميلك</h1>
        <p className="text-body text-text-secondary">
          بعتنا رمز من 6 أرقام على{" "}
          <span dir="ltr" className="font-semibold text-text-primary">
            {activeEmail || "بريدك الإلكتروني"}
          </span>
        </p>
      </div>

      {alert && (
        <AuthAlert
          variant={alert.variant}
          title={alert.title}
          body={alert.body}
        />
      )}

      <OtpInput
        value={code}
        onChange={(next) => {
          setCode(next);
          if (otpError) setOtpError("");
        }}
        onComplete={(completed) => {
          void verifyCode(completed);
        }}
        error={otpError}
        disabled={loading}
        autoFocus
      />

      <Button
        type="submit"
        variant="primary"
        fullWidth
        loading={loading}
        disabled={code.length !== 6 || !activeEmail}
      >
        {loading
          ? "جارٍ التحقق"
          : networkFailed
            ? "إعادة المحاولة"
            : "تأكيد"}
      </Button>

      <div className="flex w-full items-center justify-center gap-1">
        {rateLimited ? (
          <span className="inline-flex min-h-12 items-center text-body text-text-disabled">
            إرسال رمز جديد لاحقاً
          </span>
        ) : countdown > 0 ? (
          <span className="inline-flex min-h-12 items-center text-body text-text-secondary">
            إرسال رمز جديد بعد {formatCountdown(countdown)}
          </span>
        ) : (
          <>
            <span className="text-body text-text-secondary">ما وصلك الرمز؟</span>
            <button
              type="button"
              onClick={() => void handleResend()}
              disabled={loading}
              className="inline-flex min-h-12 cursor-pointer items-center px-1 text-button text-text-link hover:underline disabled:cursor-not-allowed disabled:text-text-disabled"
            >
              إرسال رمز جديد
            </button>
          </>
        )}
      </div>

      <div className="flex w-full items-center justify-center">
        <button
          type="button"
          onClick={() => {
            setAlert(null);
            setNewEmail("");
            setNewEmailError("");
            setView("change-email");
          }}
          className="inline-flex min-h-12 cursor-pointer items-center px-3 text-button text-text-link hover:underline"
        >
          تغيير الإيميل
        </button>
      </div>
    </form>
  );
}
