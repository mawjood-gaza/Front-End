"use client";

import { useState, type FormEvent } from "react";
import { PhoneIcon, PinIcon } from "@/components/icons/MawjoodIcons";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Select } from "@/components/ui/Select";
import type { VerificationMethod } from "@/lib/admin/storeApplications";

const CALL_RESULTS = [
  "التاجر رد وأكّد المعلومات",
  "الرقم شغّال والتاجر أكّد الاسم",
  "الرقم ما بيرد",
  "رقم غير صحيح",
] as const;

const VISIT_RESULTS = [
  "المتجر موجود بالعنوان",
  "تم تأكيد العنوان والواجهة",
  "العنوان غير مطابق",
  "المتجر مغلق وقت الزيارة",
] as const;

function NoteDialogContent({
  loading,
  onClose,
  onSubmit,
}: {
  loading: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    method: VerificationMethod;
    note: string;
  }) => Promise<void> | void;
}) {
  const [method, setMethod] = useState<"phone_call" | "site_visit">(
    "phone_call",
  );
  const [result, setResult] = useState<string>(CALL_RESULTS[0]);
  const [details, setDetails] = useState("");
  const [resultError, setResultError] = useState("");
  const [detailsError, setDetailsError] = useState("");

  const resultOptions =
    method === "phone_call" ? CALL_RESULTS : VISIT_RESULTS;

  function switchMethod(next: "phone_call" | "site_visit") {
    setMethod(next);
    setResult(next === "phone_call" ? CALL_RESULTS[0] : VISIT_RESULTS[0]);
    setResultError("");
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;

    let nextResultErr = "";
    let nextDetailsErr = "";
    if (!result.trim()) {
      nextResultErr = "اختار النتيجة";
    }
    if (!details.trim()) {
      nextDetailsErr = "اكتب شو تأكدت منه قبل الحفظ";
    }

    setResultError(nextResultErr);
    setDetailsError(nextDetailsErr);
    if (nextResultErr || nextDetailsErr) return;

    await onSubmit({
      method,
      note: `${result.trim()}: ${details.trim()}`,
    });
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="flex w-full flex-col gap-4">
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={loading}
          onClick={() => switchMethod("phone_call")}
          className={`flex h-12 cursor-pointer items-center justify-center gap-2 rounded-md border px-3 text-button transition-colors ${
            method === "phone_call"
              ? "border-border-focused bg-surface-elevated text-text-link"
              : "border-border-default bg-surface-field text-text-secondary hover:text-text-primary"
          }`}
        >
          <PhoneIcon className="size-4 shrink-0" />
          <span>مكالمة هاتفية</span>
        </button>

        <button
          type="button"
          disabled={loading}
          onClick={() => switchMethod("site_visit")}
          className={`flex h-12 cursor-pointer items-center justify-center gap-2 rounded-md border px-3 text-button transition-colors ${
            method === "site_visit"
              ? "border-border-focused bg-surface-elevated text-text-link"
              : "border-border-default bg-surface-field text-text-secondary hover:text-text-primary"
          }`}
        >
          <PinIcon className="size-4 shrink-0" />
          <span>زيارة ميدانية</span>
        </button>
      </div>

      <Select
        label="النتيجة"
        placeholder="اختار النتيجة"
        value={result}
        error={resultError}
        disabled={loading}
        onChange={(e) => {
          setResult(e.target.value);
          if (resultError) setResultError("");
        }}
        options={resultOptions.map((opt) => ({ value: opt, label: opt }))}
      />

      <div className="flex w-full flex-col gap-2">
        <label
          htmlFor="verification-note-details"
          className="text-start text-label text-text-primary"
        >
          شو تأكدت منه؟
        </label>
        <textarea
          id="verification-note-details"
          rows={3}
          disabled={loading}
          placeholder="الرقم شغّال والتاجر أكّد الاسم والدوام"
          value={details}
          onChange={(e) => {
            setDetails(e.target.value);
            if (detailsError) setDetailsError("");
          }}
          className={`w-full rounded-md px-4 py-3 text-start text-input text-text-field placeholder:text-text-field-placeholder focus:outline-none ${
            detailsError
              ? "border-2 border-status-unavailable bg-surface-field"
              : "border border-border-default bg-surface-field focus:border-2 focus:border-border-focused"
          }`}
        />
        {detailsError && (
          <p className="text-start text-body-sm text-status-unavailable">
            {detailsError}
          </p>
        )}
      </div>

      <div className="flex w-full items-center gap-2 pt-1">
        <Button
          type="submit"
          variant="primary"
          className="flex-1"
          loading={loading}
        >
          حفظ الملاحظة
        </Button>
        <Button
          type="button"
          variant="outline"
          className="flex-1"
          disabled={loading}
          onClick={onClose}
        >
          إلغاء
        </Button>
      </div>
    </form>
  );
}

export function AddVerificationNoteDialog({
  open,
  loading,
  onClose,
  onSubmit,
}: {
  open: boolean;
  loading: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    method: VerificationMethod;
    note: string;
  }) => Promise<void> | void;
}) {
  return (
    <Dialog
      open={open}
      onClose={loading ? () => {} : onClose}
      title="ملاحظة تحقق"
      description="للإدارة بس، ما بتظهر للتاجر."
      maxWidthClassName="md:max-w-[520px]"
    >
      {open && (
        <NoteDialogContent
          loading={loading}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      )}
    </Dialog>
  );
}

export function ApproveStoreDialog({
  open,
  loading,
  storeName,
  areaAndCategory,
  verificationSummary,
  onClose,
  onConfirm,
}: {
  open: boolean;
  loading: boolean;
  storeName: string;
  areaAndCategory: string;
  verificationSummary: string;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
}) {
  return (
    <Dialog
      open={open}
      onClose={loading ? () => {} : onClose}
      title={`اعتماد ${storeName}؟`}
      description="بيوصل للتاجر إشعار، وبتفتح لوحته."
      maxWidthClassName="md:max-w-[480px]"
      actions={
        <>
          <Button
            variant="primary"
            className="flex-1"
            loading={loading}
            onClick={() => void onConfirm()}
          >
            نعم، اعتمد المتجر
          </Button>
          <Button
            variant="outline"
            className="flex-1"
            disabled={loading}
            onClick={onClose}
          >
            رجوع
          </Button>
        </>
      }
    >
      <div className="flex w-full flex-col gap-2.5 border-t border-border-subtle pt-3">
        <div className="flex items-center justify-between gap-3 text-body">
          <span className="text-text-secondary">المنطقة والفئة</span>
          <span className="text-label text-text-primary">
            {areaAndCategory}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3 text-body">
          <span className="text-text-secondary">التحقق المسجّل</span>
          <span className="text-label text-text-primary">
            {verificationSummary}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3 text-body">
          <span className="text-text-secondary">متى بيظهر للناس</span>
          <span className="text-label text-text-primary">
            بعد أول منتج بسعر وتوفر
          </span>
        </div>
      </div>
    </Dialog>
  );
}

function RejectDialogContent({
  loading,
  onClose,
  onConfirm,
}: {
  loading: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void> | void;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    if (!reason.trim()) {
      setError("السبب مطلوب عشان التاجر يعرف شو يعدّل");
      return;
    }
    await onConfirm(reason.trim());
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="flex w-full flex-col gap-4">
      <div className="flex w-full flex-col gap-2">
        <label
          htmlFor="reject-store-reason"
          className="text-start text-label text-text-primary"
        >
          سبب الرفض
        </label>
        <textarea
          id="reject-store-reason"
          rows={3}
          disabled={loading}
          placeholder="صورة الواجهة مش واضحة. صوّرها كاملة مع الاسم."
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            if (error) setError("");
          }}
          className={`w-full rounded-md px-4 py-3 text-start text-input text-text-field placeholder:text-text-field-placeholder focus:outline-none ${
            error
              ? "border-2 border-status-unavailable bg-surface-field"
              : "border border-border-default bg-surface-field focus:border-2 focus:border-border-focused"
          }`}
        />
        {error && (
          <p className="text-start text-body-sm text-status-unavailable">
            {error}
          </p>
        )}
      </div>

      <div className="flex w-full items-center gap-2">
        <Button
          type="submit"
          variant="destructive"
          className="flex-1"
          loading={loading}
        >
          إرسال الرفض
        </Button>
        <Button
          type="button"
          variant="outline"
          className="flex-1"
          disabled={loading}
          onClick={onClose}
        >
          رجوع
        </Button>
      </div>
    </form>
  );
}

export function RejectStoreDialog({
  open,
  loading,
  onClose,
  onConfirm,
}: {
  open: boolean;
  loading: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void> | void;
}) {
  return (
    <Dialog
      open={open}
      onClose={loading ? () => {} : onClose}
      title="شو المطلوب من التاجر يعدّل؟"
      description="السبب بيظهر للتاجر مثل ما بتكتبه."
      maxWidthClassName="md:max-w-[520px]"
    >
      {open && (
        <RejectDialogContent
          loading={loading}
          onClose={onClose}
          onConfirm={onConfirm}
        />
      )}
    </Dialog>
  );
}

export function ImagePreviewDialog({
  open,
  imageUrl,
  storeName,
  onClose,
}: {
  open: boolean;
  imageUrl: string;
  storeName: string;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`صورة واجهة ${storeName}`}
      maxWidthClassName="md:max-w-[680px]"
      actions={
        <Button variant="outline" fullWidth onClick={onClose}>
          إغلاق
        </Button>
      }
    >
      {imageUrl && (
        <div className="flex max-h-[65vh] w-full items-center justify-center overflow-hidden rounded-md border border-border-default bg-surface-product">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={storeName}
            className="max-h-[60vh] w-full object-contain"
          />
        </div>
      )}
    </Dialog>
  );
}
