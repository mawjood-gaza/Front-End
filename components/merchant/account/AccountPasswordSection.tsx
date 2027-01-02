"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AuthAlert } from "@/components/auth/AuthAlert";
import { Button } from "@/components/ui/Button";
import { PasswordField } from "@/components/ui/PasswordField";
import { useToast } from "@/components/ui/Toast";
import { ApiError } from "@/lib/api/client";
import type { UserProfile } from "@/lib/api/constants";
import { getApiErrorMessage, matchFieldErrors } from "@/lib/api/errors";
import {
  PASSWORD_RULES_HINT,
  validateNewPassword,
  validatePasswordConfirm,
} from "@/lib/auth/passwordPolicy";
import type {
  AccountMockFailMode,
  AccountMockMode,
} from "@/lib/merchant/accountMock";
import { useSetPassword } from "@/lib/merchant/useAccount";

function containsArabic(text?: string): boolean {
  return Boolean(text && /[\u0600-\u06FF]/.test(text));
}

export function AccountPasswordSection({
  user,
  isMocked,
  mockMode,
  mockFail,
  onDirtyChange,
}: {
  user: UserProfile;
  isMocked: boolean;
  mockMode: AccountMockMode | null;
  mockFail: AccountMockFailMode | null;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const toast = useToast();
  const setPasswordMutation = useSetPassword({ isMocked, mockFail });

  const hasPassword = user.has_password;

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [currentError, setCurrentError] = useState(
    mockMode === "passVal" && hasPassword ? "كلمة السر الحالية غلط" : "",
  );
  const [newError, setNewError] = useState(
    mockMode === "passVal" ? "كلمة السر لازم تكون 8 أحرف على الأقل" : "",
  );
  const [confirmError, setConfirmError] = useState(
    mockMode === "passVal" ? "كلمتا السر مش متطابقتين" : "",
  );
  const [alert, setAlert] = useState<string | null>(null);

  const currentRef = useRef<HTMLInputElement>(null);
  const newRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);
  const okToastShownRef = useRef(false);

  useEffect(() => {
    const isDirty = Boolean(currentPassword || newPassword || confirmPassword);
    onDirtyChange(isDirty);
    return () => onDirtyChange(false);
  }, [confirmPassword, currentPassword, newPassword, onDirtyChange]);

  useEffect(() => {
    if (mockMode === "passOk" && !okToastShownRef.current) {
      okToastShownRef.current = true;
      toast.success("تغيّرت كلمة السر");
    }
  }, [mockMode, toast]);

  function clearPasswords() {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (setPasswordMutation.isPending) return;

    const nextCurrentErr =
      hasPassword && !currentPassword ? "اكتب كلمة السر الحالية" : "";
    const nextNewErr = validateNewPassword(newPassword) ?? "";
    const nextConfirmErr = nextNewErr
      ? ""
      : (validatePasswordConfirm(newPassword, confirmPassword) ?? "");

    setCurrentError(nextCurrentErr);
    setNewError(nextNewErr);
    setConfirmError(nextConfirmErr);
    setAlert(null);

    if (nextCurrentErr) {
      currentRef.current?.focus();
      return;
    }
    if (nextNewErr) {
      newRef.current?.focus();
      return;
    }
    if (nextConfirmErr) {
      confirmRef.current?.focus();
      return;
    }

    const payload = {
      new_password: newPassword,
      ...(hasPassword ? { current_password: currentPassword } : {}),
    };

    // Never keep passwords in state once submitted.
    clearPasswords();

    try {
      await setPasswordMutation.mutateAsync(payload);
      toast.success(hasPassword ? "تغيّرت كلمة السر" : "تم إنشاء كلمة السر");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401 || err.code === "INVALID_PASSWORD") {
          setCurrentError("كلمة السر الحالية غلط");
          window.setTimeout(() => currentRef.current?.focus(), 0);
          return;
        }
        if (err.code === "CURRENT_PASSWORD_REQUIRED") {
          setCurrentError("اكتب كلمة السر الحالية");
          window.setTimeout(() => currentRef.current?.focus(), 0);
          return;
        }
        if (err.status === 400 || err.code === "VALIDATION_ERROR") {
          const { fields, hasUnmatched } = matchFieldErrors(err, [
            "current_password",
            "new_password",
          ]);
          if (fields.current_password !== undefined) {
            setCurrentError(
              containsArabic(fields.current_password)
                ? fields.current_password
                : "كلمة السر الحالية غلط",
            );
          }
          if (fields.new_password !== undefined) {
            setNewError(
              containsArabic(fields.new_password)
                ? fields.new_password
                : "كلمة السر لازم تكون 8 أحرف على الأقل",
            );
          }
          if (
            hasUnmatched ||
            (!fields.current_password && !fields.new_password)
          ) {
            setAlert(getApiErrorMessage(err.code, err.message));
          }
          return;
        }
        setAlert(getApiErrorMessage(err.code, err.message));
        return;
      }
      setAlert(getApiErrorMessage("NETWORK_ERROR"));
    }
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="flex flex-col gap-5"
    >
      <h2 className="text-start text-h2 text-text-primary">
        {hasPassword ? "تغيير كلمة السر" : "إنشاء كلمة سر"}
      </h2>

      {alert && <AuthAlert variant="error" title={alert} />}

      {hasPassword && (
        <PasswordField
          ref={currentRef}
          label="كلمة السر الحالية"
          autoComplete="current-password"
          placeholder="كلمة السر"
          value={currentPassword}
          onChange={(e) => {
            setCurrentPassword(e.target.value);
            if (currentError) setCurrentError("");
          }}
          error={currentError}
          disabled={setPasswordMutation.isPending}
        />
      )}

      <PasswordField
        ref={newRef}
        label="كلمة السر الجديدة"
        autoComplete="new-password"
        placeholder="كلمة السر"
        helperText={PASSWORD_RULES_HINT}
        value={newPassword}
        onChange={(e) => {
          setNewPassword(e.target.value);
          if (newError) setNewError("");
        }}
        error={newError}
        disabled={setPasswordMutation.isPending}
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
        disabled={setPasswordMutation.isPending}
      />

      <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <Button
          type="submit"
          variant="primary"
          loading={setPasswordMutation.isPending}
        >
          حفظ
        </Button>

        {hasPassword && (
          <Link
            href="/forgot-password"
            className="inline-flex h-12 items-center justify-center rounded-md border border-border-strong px-4 text-button text-text-primary transition-colors hover:bg-surface-elevated"
          >
            نسيت كلمة السر
          </Link>
        )}
      </div>
    </form>
  );
}
