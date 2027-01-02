"use client";

import { useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AuthAlert } from "@/components/auth/AuthAlert";
import { Button } from "@/components/ui/Button";
import { PasswordField } from "@/components/ui/PasswordField";
import { Spinner } from "@/components/ui/Spinner";
import { TextField } from "@/components/ui/TextField";
import type { UserProfile } from "@/lib/api/constants";
import { getApiErrorMessage, matchFieldErrors } from "@/lib/api/errors";
import { beginWakeTrack } from "@/lib/api/wakeStore";
import { CLIENT_TIMEOUT_MS } from "@/lib/api/client";
import { useMe } from "@/lib/hooks/useMe";
import { resolveMerchantDestination } from "@/lib/merchant/useStoreAccess";

const REGISTER_TIMEOUT_MS = CLIENT_TIMEOUT_MS;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GOOGLE_AUTH_ENABLED = Boolean(
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim(),
);
export const PENDING_VERIFY_EMAIL_KEY = "mawjood_pending_verify_email";

function containsArabic(text?: string): boolean {
  return Boolean(text && /[\u0600-\u06FF]/.test(text));
}

export function RegisterForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: me } = useMe();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [nameError, setNameError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [networkFailed, setNetworkFailed] = useState(false);
  const [alert, setAlert] = useState<{ title: string; body?: string } | null>(
    null,
  );

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!me) return;
    let cancelled = false;
    if (me.platform_role === "ADMIN") {
      router.replace("/admin");
    } else if (me.platform_role === "MERCHANT") {
      if (!me.email_verified) {
        router.replace("/verify-email");
        return;
      }
      void resolveMerchantDestination(queryClient).then((target) => {
        if (!cancelled) {
          router.replace(target);
        }
      });
    }
    return () => {
      cancelled = true;
    };
  }, [me, queryClient, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || googleLoading) return;

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    let nextNameErr = "";
    let nextEmailErr = "";
    let nextPassErr = "";

    if (!trimmedName) {
      nextNameErr = "اكتب الاسم";
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextEmailErr = "اكتب إيميل صحيح";
    }
    if (!password) {
      nextPassErr = "كلمة السر ما بتطابق الشروط";
    }

    setNameError(nextNameErr);
    setEmailError(nextEmailErr);
    setPasswordError(nextPassErr);

    if (nextNameErr) {
      nameRef.current?.focus();
      return;
    }
    if (nextEmailErr) {
      emailRef.current?.focus();
      return;
    }
    if (nextPassErr) {
      passwordRef.current?.focus();
      return;
    }

    setAlert(null);
    setNetworkFailed(false);
    setLoading(true);

    const controller = new AbortController();
    const timeout = window.setTimeout(
      () => controller.abort(),
      REGISTER_TIMEOUT_MS,
    );
    const stopWakeTrack = beginWakeTrack();

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          full_name: trimmedName,
          email: trimmedEmail,
          password,
        }),
        signal: controller.signal,
      });

      const contentType = res.headers.get("content-type") ?? "";
      const json = contentType.includes("application/json")
        ? ((await res.json()) as {
            user?: UserProfile;
            error_code?: string;
            message?: string;
            details?: unknown;
          })
        : null;

      if (res.status >= 500) {
        setNetworkFailed(true);
        setAlert({
          title: "ما اكتمل إنشاء الحساب",
          body: "الاتصال انقطع. جرّب مرة ثانية.",
        });
        return;
      }

      if (!res.ok || !json?.user) {
        const code = json?.error_code;
        if (
          res.status === 409 ||
          code === "CONFLICT" ||
          code === "EMAIL_ALREADY_IN_USE"
        ) {
          setEmailError("هالإيميل مسجّل قبل");
          window.setTimeout(() => emailRef.current?.focus(), 0);
          return;
        }

        if (res.status === 400 || code === "VALIDATION_ERROR") {
          const { fields: fieldErrors, hasUnmatched } = matchFieldErrors(json, [
            "full_name",
            "email",
            "password",
          ]);
          const nextName =
            fieldErrors.full_name !== undefined
              ? containsArabic(fieldErrors.full_name)
                ? fieldErrors.full_name
                : "اكتب الاسم"
              : "";
          const nextEmail =
            fieldErrors.email !== undefined
              ? containsArabic(fieldErrors.email)
                ? fieldErrors.email
                : "اكتب إيميل صحيح"
              : "";
          const nextPass =
            fieldErrors.password !== undefined
              ? containsArabic(fieldErrors.password)
                ? fieldErrors.password
                : "كلمة السر ما بتطابق الشروط"
              : "";

          if (nextName || nextEmail || nextPass) {
            setNameError(nextName);
            setEmailError(nextEmail);
            setPasswordError(nextPass);
            if (hasUnmatched) {
              setAlert({ title: getApiErrorMessage("VALIDATION_ERROR") });
            }

            if (nextPass) {
              setPassword("");
            }

            if (nextName) {
              window.setTimeout(() => nameRef.current?.focus(), 0);
            } else if (nextEmail) {
              window.setTimeout(() => emailRef.current?.focus(), 0);
            } else {
              window.setTimeout(() => passwordRef.current?.focus(), 0);
            }
            return;
          }

          const fallbackMsg = containsArabic(json?.message)
            ? json?.message
            : undefined;
          setAlert({
            title: getApiErrorMessage(code ?? "VALIDATION_ERROR", fallbackMsg),
          });
          return;
        }

        const safeMessage = containsArabic(json?.message)
          ? json?.message
          : undefined;
        setAlert({
          title: getApiErrorMessage(code, safeMessage),
        });
        return;
      }

      try {
        sessionStorage.setItem(PENDING_VERIFY_EMAIL_KEY, trimmedEmail);
      } catch {
        // Ignore sessionStorage errors
      }

      queryClient.setQueryData(["auth", "me"], json.user);
      router.replace("/verify-email");
      router.refresh();
    } catch {
      setNetworkFailed(true);
      setAlert({
        title: "ما اكتمل إنشاء الحساب",
        body: "الاتصال انقطع. جرّب مرة ثانية.",
      });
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
        <h1 className="text-h1 text-text-primary">إنشاء حساب تاجر</h1>
        <p className="text-body text-text-secondary">
          بعد تأكيد الإيميل بتعبّي معلومات المتجر.
        </p>
      </div>

      {alert && (
        <AuthAlert variant="error" title={alert.title} body={alert.body} />
      )}

      <TextField
        ref={nameRef}
        label="اسم المسؤول عن المتجر"
        type="text"
        autoComplete="name"
        placeholder="الاسم الكامل"
        value={fullName}
        onChange={(e) => {
          setFullName(e.target.value);
          if (nameError) setNameError("");
        }}
        error={nameError}
        disabled={loading}
      />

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

      <Button
        type="submit"
        variant="primary"
        fullWidth
        loading={loading}
        disabled={googleLoading}
      >
        {loading
          ? "جارٍ إنشاء الحساب"
          : networkFailed
            ? "إعادة المحاولة"
            : "إنشاء الحساب"}
      </Button>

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
        <span className="text-body text-text-secondary">عندك حساب؟</span>
        <Link
          href="/login"
          className="inline-flex min-h-12 items-center px-1 text-button text-text-link hover:underline"
        >
          دخول
        </Link>
      </div>
    </form>
  );
}
