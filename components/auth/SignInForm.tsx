"use client";

import { useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AuthAlert } from "@/components/auth/AuthAlert";
import { Button } from "@/components/ui/Button";
import { PasswordField } from "@/components/ui/PasswordField";
import { Spinner } from "@/components/ui/Spinner";
import { TextField } from "@/components/ui/TextField";
import { CLIENT_TIMEOUT_MS } from "@/lib/api/client";
import type { UserProfile } from "@/lib/api/constants";
import { getApiErrorMessage } from "@/lib/api/errors";
import { logout } from "@/lib/api/logout";
import { beginWakeTrack } from "@/lib/api/wakeStore";
import { resolveSafeNextForRole, sanitizeNext } from "@/lib/auth/safeNext";
import { useMe } from "@/lib/hooks/useMe";
import { resolveMerchantDestination } from "@/lib/merchant/useStoreAccess";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GOOGLE_AUTH_ENABLED = Boolean(
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim(),
);

function containsArabic(text?: string): boolean {
  return Boolean(text && /[\u0600-\u06FF]/.test(text));
}

function getSafeArabicError(code?: string, serverMessage?: string): string {
  const safeServer = containsArabic(serverMessage) ? serverMessage : undefined;
  return getApiErrorMessage(code, safeServer);
}

type AlertState = {
  variant: "error" | "info";
  title: string;
  body?: string;
  requestId?: string;
} | null;

const KEPT_FIELDS_NOTE = "بياناتك محفوظة بالحقول.";

const TIMEOUT_ALERT = {
  variant: "error",
  title: "انتهت مهلة الاتصال بالخادم",
  body: `${KEPT_FIELDS_NOTE} الخادم ممكن يكون عم يصحى، جرّب كمان شوي.`,
} as const;

const UNAVAILABLE_ALERT = {
  variant: "error",
  title: "الخدمة غير متاحة حالياً، حاول مرة أخرى",
  body: KEPT_FIELDS_NOTE,
} as const;

const OFFLINE_ALERT = {
  variant: "error",
  title: "ما قدرنا نوصل للخادم",
  body: `${KEPT_FIELDS_NOTE} افحص الإنترنت وجرّب.`,
} as const;

function initialAlert(reason: string | null): AlertState {
  if (reason === "session_expired") {
    return {
      variant: "info",
      title: "انتهت جلستك",
      body: "ادخل مرة ثانية وبنرجعك لنفس الصفحة.",
    };
  }
  if (reason === "logout_unconfirmed") {
    return {
      variant: "info",
      title: "تم تسجيل الخروج من هذا الجهاز، وتعذّر تأكيد ذلك مع الخادم",
    };
  }
  return null;
}

export function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { data: me } = useMe();

  const rawNext = searchParams.get("next");
  const safeNext = sanitizeNext(rawNext);
  const asParam = searchParams.get("as");
  const reason = searchParams.get("reason");
  const isAdminMode =
    asParam === "admin" || Boolean(safeNext && safeNext.startsWith("/admin"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [networkFailed, setNetworkFailed] = useState(false);
  const [alert, setAlert] = useState<AlertState>(() => initialAlert(reason));

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!me) return;
    let cancelled = false;
    if (me.platform_role === "MERCHANT") {
      if (!me.email_verified) {
        router.replace("/verify-email");
        return;
      }
      void resolveMerchantDestination(queryClient, safeNext).then((target) => {
        if (!cancelled) {
          router.replace(target);
        }
      });
    } else if (me.platform_role === "ADMIN") {
      router.replace(resolveSafeNextForRole(safeNext, "ADMIN"));
    }
    return () => {
      cancelled = true;
    };
  }, [me, queryClient, router, safeNext]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || googleLoading) return;

    const trimmedEmail = email.trim();
    let nextEmailError = "";
    let nextPasswordError = "";

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextEmailError = "اكتب إيميل صحيح";
    }
    if (!password) {
      nextPasswordError = "اكتب كلمة السر";
    }

    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);

    if (nextEmailError) {
      emailRef.current?.focus();
      return;
    }
    if (nextPasswordError) {
      passwordRef.current?.focus();
      return;
    }

    setAlert(null);
    setNetworkFailed(false);
    setLoading(true);

    const controller = new AbortController();
    const timeout = window.setTimeout(
      () => controller.abort(),
      CLIENT_TIMEOUT_MS,
    );
    const stopWakeTrack = beginWakeTrack();

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          identifier: trimmedEmail,
          password,
          as: isAdminMode ? "admin" : "merchant",
        }),
        signal: controller.signal,
      });

      const contentType = res.headers.get("content-type") ?? "";
      const json = contentType.includes("application/json")
        ? ((await res.json().catch(() => null)) as {
            user?: UserProfile;
            error_code?: string;
            message?: string;
            request_id?: string;
          } | null)
        : null;

      if (!res.ok || !json?.user) {
        const code = json?.error_code;
        const requestId =
          json?.request_id ?? res.headers.get("x-request-id") ?? undefined;

        // The typed email stays in the field for every failure below.
        if (res.status === 401 || code === "INVALID_CREDENTIALS") {
          setPassword("");
          setAlert({
            variant: "error",
            title: "الإيميل أو كلمة السر غلط",
            body: "جرّب مرة ثانية أو غيّر كلمة السر.",
          });
          window.setTimeout(() => passwordRef.current?.focus(), 0);
          return;
        }

        if (res.status === 504 || code === "UPSTREAM_TIMEOUT") {
          setNetworkFailed(true);
          setAlert({ ...TIMEOUT_ALERT, requestId });
          return;
        }

        if (
          res.status === 502 ||
          res.status === 503 ||
          code === "SERVICE_UNAVAILABLE" ||
          code === "BAD_UPSTREAM_RESPONSE"
        ) {
          setNetworkFailed(true);
          setAlert({ ...UNAVAILABLE_ALERT, requestId });
          return;
        }

        if (code === "CONFIG_ERROR") {
          setAlert({
            variant: "error",
            title: "في مشكلة بإعدادات الموقع",
            body: "تواصل مع الدعم واذكر رقم الطلب.",
            requestId,
          });
          return;
        }

        if (res.status >= 500) {
          setNetworkFailed(true);
          setAlert({
            variant: "error",
            title: "صار خطأ بالخادم",
            body: `${KEPT_FIELDS_NOTE} جرّب كمان شوي.`,
            requestId,
          });
          return;
        }

        setAlert({
          variant: "error",
          title: getSafeArabicError(code, json?.message),
          requestId,
        });
        return;
      }

      const loggedUser = json.user;
      if (loggedUser.platform_role === "USER") {
        await logout();
        setAlert({
          variant: "error",
          title: "هذا الحساب مش حساب متجر",
          body: "ادخل بإيميل المتجر أو سجّل متجرك.",
        });
        return;
      }

      queryClient.setQueryData(["auth", "me"], loggedUser);
      if (loggedUser.platform_role === "ADMIN") {
        router.replace(resolveSafeNextForRole(safeNext, "ADMIN"));
      } else if (!loggedUser.email_verified) {
        router.replace("/verify-email");
      } else {
        const target = await resolveMerchantDestination(queryClient, safeNext);
        router.replace(target);
      }
      router.refresh();
    } catch (error) {
      setNetworkFailed(true);
      const timedOut =
        error instanceof DOMException && error.name === "AbortError";
      setAlert(timedOut ? TIMEOUT_ALERT : OFFLINE_ALERT);
    } finally {
      window.clearTimeout(timeout);
      stopWakeTrack();
      setLoading(false);
    }
  }

  async function handleGoogleClick() {
    if (loading || googleLoading) return;
    setGoogleLoading(true);
    setAlert(null);

    try {
      // Google Identity Services client ID is not configured in this environment yet.
      setAlert({
        variant: "error",
        title: "ما اكتمل الدخول من Google",
        body: "جرّب مرة ثانية أو ادخل بالإيميل.",
      });
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="flex w-full flex-col gap-4"
    >
      <div className="flex flex-col gap-1 text-start">
        <h1 className="text-h1 text-text-primary">
          {isAdminMode ? "دخول الإدارة" : "دخول التاجر"}
        </h1>
        <p className="text-body text-text-secondary">
          {isAdminMode ? "ادخل بحساب الإدارة." : "ادخل بإيميل المتجر وكلمة السر."}
        </p>
      </div>

      {alert && (
        <AuthAlert
          variant={alert.variant}
          title={alert.title}
          body={alert.body}
          requestId={alert.requestId}
        />
      )}

      <TextField
        ref={emailRef}
        label="الإيميل"
        type="email"
        autoComplete="email"
        placeholder="name@example.com"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          if (emailError) setEmailError("");
        }}
        error={emailError}
        disabled={loading}
      />

      <PasswordField
        ref={passwordRef}
        label="كلمة السر"
        autoComplete="current-password"
        placeholder="كلمة السر"
        value={password}
        onChange={(e) => {
          setPassword(e.target.value);
          if (passwordError) setPasswordError("");
        }}
        error={passwordError}
        disabled={loading}
      />

      <div className="flex w-full items-center justify-end">
        <Link
          href="/forgot-password"
          className="inline-flex min-h-12 items-center px-1 text-button text-text-link hover:underline"
        >
          نسيت كلمة السر؟
        </Link>
      </div>

      <Button
        type="submit"
        variant="primary"
        fullWidth
        loading={loading}
        disabled={googleLoading}
      >
        {loading
          ? "جارٍ الدخول"
          : networkFailed
            ? "إعادة المحاولة"
            : "دخول"}
      </Button>

      {!isAdminMode && (
        <>
          {GOOGLE_AUTH_ENABLED && (
            <>
              <div className="flex w-full items-center gap-3">
                <span className="h-px flex-1 bg-border-default" />
                <span className="text-body-sm text-text-secondary">أو</span>
                <span className="h-px flex-1 bg-border-default" />
              </div>

              <button
                type="button"
                onClick={handleGoogleClick}
                disabled={loading || googleLoading}
                aria-busy={googleLoading || undefined}
                className="flex h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-md border border-provider-google-border bg-provider-google-surface px-4 text-button text-provider-google-text transition-opacity hover:opacity-90 disabled:pointer-events-none disabled:opacity-60"
              >
                {googleLoading ? (
                  <Spinner size="md" />
                ) : (
                  <Image
                    src="/images/google-g.svg"
                    alt=""
                    width={20}
                    height={20}
                    className="size-5 shrink-0"
                  />
                )}
                <span>المتابعة باستخدام Google</span>
              </button>
            </>
          )}

          <div className="flex w-full items-center justify-center gap-1 pt-1">
            <span className="text-body text-text-secondary">
              متجرك مش مسجّل؟
            </span>
            <Link
              href="/register"
              className="inline-flex min-h-12 items-center px-1 text-button text-text-link hover:underline"
            >
              سجّل متجرك
            </Link>
          </div>
        </>
      )}
    </form>
  );
}
