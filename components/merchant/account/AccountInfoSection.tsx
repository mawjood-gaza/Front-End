"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AuthAlert } from "@/components/auth/AuthAlert";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { OtpInput } from "@/components/ui/OtpInput";
import { PasswordField } from "@/components/ui/PasswordField";
import { TextField } from "@/components/ui/TextField";
import { useToast } from "@/components/ui/Toast";
import { ApiError } from "@/lib/api/client";
import type { UserProfile } from "@/lib/api/constants";
import { getApiErrorMessage, matchFieldErrors } from "@/lib/api/errors";
import { logoutAndRedirect } from "@/lib/api/logout";
import type {
  AccountMockFailMode,
  AccountMockMode,
} from "@/lib/merchant/accountMock";
import {
  useRequestEmailChange,
  useVerifyEmailChange,
} from "@/lib/merchant/useAccount";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESEND_COOLDOWN_SECONDS = 60;

type InfoStep = "view" | "email" | "code";

function readEmailText(email: unknown): string {
  return typeof email === "string" ? email : "";
}

function containsArabic(text?: string): boolean {
  return Boolean(text && /[\u0600-\u06FF]/.test(text));
}

export function AccountInfoSection({
  user,
  storeName,
  isMocked,
  mockMode,
  mockFail,
  onDirtyChange,
}: {
  user: UserProfile;
  storeName: string;
  isMocked: boolean;
  mockMode: AccountMockMode | null;
  mockFail: AccountMockFailMode | null;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const toast = useToast();

  const requestChange = useRequestEmailChange({ isMocked, mockFail });
  const verifyChange = useVerifyEmailChange({ isMocked, mockFail });

  const initialStep: InfoStep =
    mockMode === "email" ? "email" : mockMode === "code" ? "code" : "view";

  const [step, setStep] = useState<InfoStep>(initialStep);
  const [newEmail, setNewEmail] = useState(
    mockMode === "code" ? "new@example.com" : "",
  );
  const [currentPassword, setCurrentPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [otpError, setOtpError] = useState("");
  const [alert, setAlert] = useState<{ title: string; body?: string } | null>(
    null,
  );
  const [cooldown, setCooldown] = useState(
    mockMode === "code" ? RESEND_COOLDOWN_SECONDS : 0,
  );
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [displayEmailOverride, setDisplayEmailOverride] = useState<
    string | null
  >(null);

  const emailInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const emailOkToastShownRef = useRef(false);

  const currentEmail = displayEmailOverride ?? readEmailText(user.email);

  useEffect(() => {
    const isDirty =
      (step === "email" &&
        (newEmail.trim().length > 0 || currentPassword.length > 0)) ||
      (step === "code" && otpCode.length > 0);
    onDirtyChange(isDirty);
    return () => onDirtyChange(false);
  }, [currentPassword, newEmail, onDirtyChange, otpCode, step]);

  useEffect(() => {
    if (mockMode === "emailOk" && !emailOkToastShownRef.current) {
      emailOkToastShownRef.current = true;
      toast.success("تغيّر الإيميل بنجاح");
    }
  }, [mockMode, toast]);

  useEffect(() => {
    if (step !== "code" || cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown, step]);

  function resetEmailFlow() {
    setStep("view");
    setNewEmail("");
    setCurrentPassword("");
    setOtpCode("");
    setEmailError("");
    setPasswordError("");
    setOtpError("");
    setAlert(null);
    setCooldown(0);
  }

  async function submitEmailRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (requestChange.isPending) return;

    const trimmedEmail = newEmail.trim();
    let nextEmailErr = "";
    let nextPassErr = "";

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextEmailErr = "اكتب إيميل صحيح";
    } else if (
      currentEmail &&
      trimmedEmail.toLowerCase() === currentEmail.toLowerCase()
    ) {
      nextEmailErr = "هذا نفس الإيميل الحالي";
    }

    if (user.has_password && !currentPassword) {
      nextPassErr = "اكتب كلمة السر الحالية";
    }

    setEmailError(nextEmailErr);
    setPasswordError(nextPassErr);
    setAlert(null);

    if (nextEmailErr) {
      emailInputRef.current?.focus();
      return;
    }
    if (nextPassErr) {
      passwordInputRef.current?.focus();
      return;
    }

    if (!user.has_password) {
      setAlert({
        title: "تغيير الإيميل يحتاج كلمة سر أو ربط Google",
        body: "أنشئ كلمة سر أولاً من قسم كلمة السر، وبعدها غيّر الإيميل.",
      });
      return;
    }

    const passwordToSend = currentPassword;
    setCurrentPassword("");

    try {
      await requestChange.mutateAsync({
        new_email: trimmedEmail,
        password: passwordToSend,
      });
      setNewEmail(trimmedEmail);
      setOtpCode("");
      setOtpError("");
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setStep("code");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401 || err.code === "INVALID_PASSWORD") {
          setPasswordError("كلمة السر الحالية غلط");
          window.setTimeout(() => passwordInputRef.current?.focus(), 0);
          return;
        }
        if (err.status === 409 || err.code === "EMAIL_ALREADY_IN_USE") {
          setEmailError(getApiErrorMessage("EMAIL_ALREADY_IN_USE"));
          window.setTimeout(() => emailInputRef.current?.focus(), 0);
          return;
        }
        if (err.status === 400 || err.code === "VALIDATION_ERROR") {
          const { fields, hasUnmatched } = matchFieldErrors(err, [
            "new_email",
            "password",
          ]);
          if (fields.new_email !== undefined) {
            setEmailError(
              containsArabic(fields.new_email)
                ? fields.new_email
                : "اكتب إيميل صحيح",
            );
          }
          if (fields.password !== undefined) {
            setPasswordError(
              containsArabic(fields.password)
                ? fields.password
                : "كلمة السر الحالية غلط",
            );
          }
          if (hasUnmatched || (!fields.new_email && !fields.password)) {
            setAlert({ title: getApiErrorMessage(err.code, err.message) });
          }
          return;
        }
        setAlert({ title: getApiErrorMessage(err.code, err.message) });
        return;
      }
      setAlert({ title: getApiErrorMessage("NETWORK_ERROR") });
    }
  }

  async function submitOtpVerification(codeOverride?: string) {
    if (verifyChange.isPending) return;
    const finalCode = (codeOverride ?? otpCode).trim();
    if (finalCode.length !== 6) {
      setOtpError("اكتب الرمز المكوّن من 6 أرقام");
      return;
    }

    setOtpError("");
    setAlert(null);

    try {
      await verifyChange.mutateAsync({
        new_email: newEmail.trim(),
        code: finalCode,
      });
      if (isMocked) {
        setDisplayEmailOverride(newEmail.trim());
      }
      resetEmailFlow();
      toast.success("تغيّر الإيميل بنجاح");
    } catch (err) {
      setOtpCode("");
      if (err instanceof ApiError) {
        if (
          err.code === "INVALID_OTP_TOKEN" ||
          err.code === "OTP_EXPIRED" ||
          err.code === "OTP_MAX_ATTEMPTS"
        ) {
          setOtpError(getApiErrorMessage(err.code, err.message));
          return;
        }
        if (err.status === 409 || err.code === "EMAIL_ALREADY_IN_USE") {
          setOtpError(getApiErrorMessage("EMAIL_ALREADY_IN_USE"));
          return;
        }
        setOtpError(getApiErrorMessage(err.code, err.message));
        return;
      }
      setOtpError(getApiErrorMessage("NETWORK_ERROR"));
    }
  }

  async function handleResend() {
    if (cooldown > 0 || requestChange.isPending) return;
    setAlert({
      title: "لإعادة إرسال الرمز، أعد إدخال كلمة السر الحالية",
    });
    setOtpCode("");
    setOtpError("");
    setStep("email");
  }

  if (step === "email") {
    return (
      <form
        noValidate
        onSubmit={submitEmailRequest}
        className="flex flex-col gap-5"
      >
        <div className="flex flex-col gap-1 text-start">
          <h2 className="text-h2 text-text-primary">تغيير الإيميل</h2>
          <p className="text-body-sm text-text-secondary">
            بيوصل إيميلك الحالي إشعار لما تتأكد من الإيميل الجديد.
          </p>
        </div>

        {alert && (
          <AuthAlert variant="error" title={alert.title} body={alert.body} />
        )}

        <TextField
          ref={emailInputRef}
          label="الإيميل الجديد"
          type="email"
          autoComplete="email"
          dir="ltr"
          placeholder="new@example.com"
          value={newEmail}
          onChange={(e) => {
            setNewEmail(e.target.value);
            if (emailError) setEmailError("");
          }}
          error={emailError}
          disabled={requestChange.isPending}
        />

        {user.has_password ? (
          <PasswordField
            ref={passwordInputRef}
            label="كلمة السر الحالية"
            autoComplete="current-password"
            placeholder="كلمة السر"
            value={currentPassword}
            onChange={(e) => {
              setCurrentPassword(e.target.value);
              if (passwordError) setPasswordError("");
            }}
            error={passwordError}
            disabled={requestChange.isPending}
          />
        ) : (
          <AuthAlert
            variant="info"
            title="حسابك مرتبط بـ Google بدون كلمة سر"
            body="تأكيد التغيير عبر Google قريباً. أنشئ كلمة سر أولاً لتغيير الإيميل."
          />
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={resetEmailFlow}
            disabled={requestChange.isPending}
          >
            إلغاء
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={requestChange.isPending}
            disabled={!user.has_password}
          >
            إرسال الرمز
          </Button>
        </div>
      </form>
    );
  }

  if (step === "code") {
    return (
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void submitOtpVerification();
        }}
        className="flex flex-col gap-5"
      >
        <div className="flex flex-col gap-1 text-start">
          <h2 className="text-h2 text-text-primary">أكّد الإيميل الجديد</h2>
          <p className="text-body-sm text-text-secondary">
            بعتنا رمز من 6 أرقام على{" "}
            <bdi className="font-medium text-text-primary">
              {newEmail || "new@example.com"}
            </bdi>
          </p>
        </div>

        {alert && (
          <AuthAlert variant="info" title={alert.title} body={alert.body} />
        )}

        <OtpInput
          value={otpCode}
          onChange={(val) => {
            setOtpCode(val);
            if (otpError) setOtpError("");
          }}
          onComplete={(val) => {
            void submitOtpVerification(val);
          }}
          error={otpError}
          disabled={verifyChange.isPending}
          autoFocus
        />

        <div className="flex items-center justify-center">
          {cooldown > 0 ? (
            <p className="text-body-sm text-text-secondary">
              إعادة الإرسال بعد {cooldown} ثانية
            </p>
          ) : (
            <button
              type="button"
              onClick={() => void handleResend()}
              className="cursor-pointer text-button text-text-link hover:underline"
            >
              إرسال رمز جديد
            </button>
          )}
        </div>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={resetEmailFlow}
            disabled={verifyChange.isPending}
          >
            إلغاء
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={verifyChange.isPending}
          >
            تأكيد
          </Button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <h2 className="text-start text-h2 text-text-primary">معلومات الحساب</h2>

      <dl className="flex flex-col gap-3.5 text-start">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <dt className="text-body text-text-secondary">اسم المسؤول</dt>
          <dd className="text-label-lg text-text-primary">{user.full_name}</dd>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <dt className="text-body text-text-secondary">الإيميل</dt>
          <dd className="text-label-lg text-text-primary">
            <bdi>{currentEmail || "—"}</bdi>
          </dd>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <dt className="text-body text-text-secondary">حالة الإيميل</dt>
          <dd
            className={`text-label-lg ${
              user.email_verified
                ? "text-status-available"
                : "text-status-outdated"
            }`}
          >
            {user.email_verified ? "مؤكد" : "غير مؤكد"}
          </dd>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <dt className="text-body text-text-secondary">المتجر</dt>
          <dd className="text-label-lg text-text-primary">
            {storeName ? `${storeName}، فرع واحد` : "—"}
          </dd>
        </div>
      </dl>

      <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <Button
          type="button"
          variant="outline"
          onClick={() => setLogoutOpen(true)}
        >
          تسجيل الخروج
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setAlert(null);
            setEmailError("");
            setPasswordError("");
            setNewEmail("");
            setCurrentPassword("");
            setStep("email");
          }}
        >
          تغيير الإيميل
        </Button>
      </div>

      <ConfirmDialog
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={() => {
          if (loggingOut) return;
          setLoggingOut(true);
          void logoutAndRedirect(
            (path) => router.replace(path),
            () => queryClient.clear(),
            { isMocked },
          ).finally(() => {
            setLoggingOut(false);
            setLogoutOpen(false);
          });
        }}
        title="تسجيل الخروج"
        description="متأكد إنك بدك تسجل خروج؟"
        confirmLabel="تسجيل الخروج"
        cancelLabel="إلغاء"
        variant="destructive"
        loading={loggingOut}
      />
    </div>
  );
}
