"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AuthAlert } from "@/components/auth/AuthAlert";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { ApiError, apiPost } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESEND_COOLDOWN_SECONDS = 60;

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [errorAlert, setErrorAlert] = useState<{
    title: string;
    body?: string;
  } | null>(null);

  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  async function submitResetRequest(targetEmail: string) {
    setErrorAlert(null);
    setLoading(true);

    try {
      const payload: components["schemas"]["ForgotPasswordDto"] = {
        email: targetEmail,
      };
      await apiPost<{ sent?: boolean }>("/auth/forgot-password", payload);
      setSent(true);
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      if (
        err instanceof ApiError &&
        (err.status === 0 || err.status >= 500 || err.status === 408)
      ) {
        setErrorAlert({
          title: "ما قدرنا نوصل للخادم",
          body: "افحص الإنترنت وجرّب مرة ثانية.",
        });
      } else if (err instanceof ApiError && err.status === 429) {
        setErrorAlert({
          title: err.message,
        });
      } else {
        // Never enumerate accounts: treat non-network responses as sent
        setSent(true);
        setCooldown(RESEND_COOLDOWN_SECONDS);
      }
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    const trimmed = email.trim();
    if (!EMAIL_REGEX.test(trimmed)) {
      setEmailError("اكتب إيميل صحيح");
      emailRef.current?.focus();
      return;
    }

    setEmailError("");
    void submitResetRequest(trimmed);
  }

  if (sent) {
    return (
      <div className="flex w-full flex-col gap-4 text-start">
        <div className="flex flex-col gap-1">
          <h1 className="text-h1 text-text-primary">افحص إيميلك</h1>
          <p className="text-body text-text-secondary">
            إذا في حساب على هالإيميل، بيوصلك رابط لتغيير كلمة السر.
          </p>
        </div>

        {errorAlert && (
          <AuthAlert
            variant="error"
            title={errorAlert.title}
            body={errorAlert.body}
          />
        )}

        <Link
          href="/login"
          className="inline-flex h-12 w-full items-center justify-center rounded-md bg-action-primary px-4 text-button text-action-on-primary transition-colors hover:bg-action-primary-hover active:bg-action-primary-pressed"
        >
          رجوع للدخول
        </Link>

        <div className="flex w-full items-center justify-center gap-1 pt-1">
          <span className="text-body text-text-secondary">ما وصلك؟</span>
          <button
            type="button"
            disabled={cooldown > 0 || loading}
            onClick={() => void submitResetRequest(email.trim())}
            className="inline-flex min-h-12 cursor-pointer items-center px-1 text-button text-text-link hover:underline disabled:cursor-not-allowed disabled:text-text-disabled disabled:no-underline"
          >
            {cooldown > 0
              ? `إرسال مرة ثانية (${cooldown})`
              : "إرسال مرة ثانية"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="flex w-full flex-col gap-4"
    >
      <div className="flex flex-col gap-1 text-start">
        <h1 className="text-h1 text-text-primary">تغيير كلمة السر</h1>
        <p className="text-body text-text-secondary">
          اكتب إيميل المتجر وبنبعتلك رابط لتغيير كلمة السر.
        </p>
      </div>

      {errorAlert && (
        <AuthAlert
          variant="error"
          title={errorAlert.title}
          body={errorAlert.body}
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

      <Button type="submit" variant="primary" fullWidth loading={loading}>
        {loading ? "جارٍ الإرسال" : "إرسال الرابط"}
      </Button>

      <div className="flex w-full items-center justify-center">
        <Link
          href="/login"
          className="inline-flex min-h-12 items-center px-3 text-button text-text-link hover:underline"
        >
          رجوع للدخول
        </Link>
      </div>
    </form>
  );
}
