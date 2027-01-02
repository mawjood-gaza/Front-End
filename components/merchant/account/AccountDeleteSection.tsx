"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent } from "react";
import { AuthAlert } from "@/components/auth/AuthAlert";
import { AlertIcon, ClockIcon } from "@/components/icons/MawjoodIcons";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { PasswordField } from "@/components/ui/PasswordField";
import { ApiError } from "@/lib/api/client";
import type { UserProfile } from "@/lib/api/constants";
import { getApiErrorMessage } from "@/lib/api/errors";
import { logoutAndRedirect } from "@/lib/api/logout";
import type {
  AccountMockFailMode,
  AccountMockMode,
} from "@/lib/merchant/accountMock";
import { useDeleteAccount } from "@/lib/merchant/useAccount";

export function AccountDeleteSection({
  user,
  isMocked,
  mockMode,
  mockFail,
  pendingInSession,
  onMarkPending,
  onCancel,
}: {
  user: UserProfile;
  isMocked: boolean;
  mockMode: AccountMockMode | null;
  mockFail: AccountMockFailMode | null;
  pendingInSession: boolean;
  onMarkPending: () => void;
  onCancel: () => void;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const deleteAccount = useDeleteAccount({ isMocked, mockFail });

  const [dialogOpen, setDialogOpen] = useState(mockMode === "delAsk");
  const [sentView, setSentView] = useState(
    mockMode === "delSent" || pendingInSession,
  );
  const [password, setPassword] = useState("");
  const [reason, setReason] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [alert, setAlert] = useState<string | null>(null);

  const passwordRef = useRef<HTMLInputElement>(null);
  const deleteFormId = useId();

  function closeDialog() {
    if (deleteAccount.isPending) return;
    setDialogOpen(false);
    setPassword("");
    setReason("");
    setPasswordError("");
    setAlert(null);
  }

  async function handleSubmitDelete(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (deleteAccount.isPending) return;

    if (!user.has_password) {
      setAlert("تأكيد الحذف عبر Google قريباً. أنشئ كلمة سر أولاً لإرسال الطلب.");
      return;
    }

    if (!password) {
      setPasswordError("اكتب كلمة السر للتأكيد");
      passwordRef.current?.focus();
      return;
    }

    const passwordToSend = password;
    const trimmedReason = reason.trim();
    // Never keep passwords in state once submitted.
    setPassword("");
    setPasswordError("");
    setAlert(null);

    try {
      const res = await deleteAccount.mutateAsync({
        password: passwordToSend,
        ...(trimmedReason ? { reason: trimmedReason } : {}),
      });

      if (res.deleted) {
        setDialogOpen(false);
        await logoutAndRedirect(
          (path) => router.replace(path),
          () => queryClient.clear(),
          { isMocked },
        );
        return;
      }

      if (res.deletion_request_pending) {
        setDialogOpen(false);
        setReason("");
        onMarkPending();
        setSentView(true);
        return;
      }

      setDialogOpen(false);
      setReason("");
      onMarkPending();
      setSentView(true);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401 || err.code === "INVALID_PASSWORD") {
          setPasswordError("كلمة السر غلط");
          window.setTimeout(() => passwordRef.current?.focus(), 0);
          return;
        }
        if (err.status === 409 || err.code === "CONFLICT") {
          setDialogOpen(false);
          onMarkPending();
          setSentView(true);
          return;
        }
        setAlert(getApiErrorMessage(err.code, err.message));
        return;
      }
      setAlert(getApiErrorMessage("NETWORK_ERROR"));
    }
  }

  if (sentView) {
    return (
      <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
        <div className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-surface-product text-text-primary">
          <ClockIcon className="size-[26px]" />
        </div>
        <h2 className="text-h2 text-text-primary">وصل طلب الحذف</h2>
        <p className="max-w-md text-body text-text-secondary">
          رح تتواصل الإدارة على الإيميل بالخطوة الجاية. متجرك مخفي حالياً عن
          الناس لحين انتهاء المراجعة.
        </p>
        <div className="mt-1">
          <Button type="button" variant="outline" onClick={onCancel}>
            رجوع للحساب
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 text-start">
      <div className="flex flex-col gap-1">
        <h2 className="text-h2 text-text-primary">حذف حساب المتجر</h2>
        <p className="text-body-sm text-text-secondary">
          بيختفي متجرك وعروضك عن الناس فور إرسال الطلب. تفاصيل مدة الاحتفاظ
          بالبيانات بتتحدد حسب سياسة المنصة المعتمدة.
        </p>
      </div>

      <div
        role="alert"
        className="flex w-full items-start gap-3 rounded-md bg-status-outdated-surface px-4 py-3 text-start"
      >
        <AlertIcon className="mt-0.5 size-6 shrink-0 text-status-outdated" />
        <div className="min-w-0 flex-1">
          <p className="text-label text-status-outdated">تنبيه قبل الإرسال</p>
          <p className="mt-0.5 text-body-sm text-text-primary">
            بمجرد إرسال طلب الحذف، رح ينخفى متجرك ومنتجاتك عن الناس فوراً (تعليق
            مؤقت) لحين ما تراجع الإدارة الطلب.
          </p>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <Button
          type="button"
          variant="destructive"
          onClick={() => setDialogOpen(true)}
        >
          طلب حذف الحساب
        </Button>

        <Button type="button" variant="outline" onClick={onCancel}>
          إلغاء
        </Button>
      </div>

      <Dialog
        open={dialogOpen}
        onClose={closeDialog}
        title="متأكد من حذف الحساب؟"
        description="بعد إرسال الطلب رح ينخفى متجرك عن الناس فوراً لحين مراجعة الإدارة. اكتب كلمة السر للتأكيد."
        maxWidthClassName="md:max-w-[400px]"
        actions={
          <>
            <Button
              type="submit"
              form={deleteFormId}
              variant="destructive"
              className="w-full md:w-auto md:flex-1"
              loading={deleteAccount.isPending}
              disabled={!user.has_password}
            >
              إرسال طلب الحذف
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full md:w-auto md:flex-1"
              onClick={closeDialog}
              disabled={deleteAccount.isPending}
            >
              إلغاء
            </Button>
          </>
        }
      >
        <form
          id={deleteFormId}
          noValidate
          onSubmit={handleSubmitDelete}
          className="flex flex-col gap-4"
        >
          {alert && <AuthAlert variant="error" title={alert} />}

          {user.has_password ? (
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
              disabled={deleteAccount.isPending}
            />
          ) : (
            <AuthAlert
              variant="info"
              title="حسابك بدون كلمة سر"
              body="تأكيد الحذف عبر Google قريباً. أنشئ كلمة سر أولاً من قسم كلمة السر."
            />
          )}

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="delete-account-reason"
              className="text-start text-label text-text-primary"
            >
              السبب (اختياري)
            </label>
            <textarea
              id="delete-account-reason"
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={deleteAccount.isPending}
              placeholder="سبب طلب حذف الحساب"
              className="w-full rounded-md border border-border-default bg-surface-field px-3.5 py-2.5 text-input text-text-field placeholder:text-text-field-placeholder focus:border-2 focus:border-border-focused focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>
        </form>
      </Dialog>
    </div>
  );
}
