"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { AuthAlert } from "@/components/auth/AuthAlert";
import { DownIcon } from "@/components/icons/MawjoodIcons";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Spinner } from "@/components/ui/Spinner";
import { TextField } from "@/components/ui/TextField";
import { useToast } from "@/components/ui/Toast";
import { getSaveErrorMessage } from "@/lib/api/errors";
import { useUnsavedChangesGuard } from "@/lib/hooks/useUnsavedChangesGuard";
import { addDaysToIsoDate, returnDateToEndDate } from "@/lib/merchant/closureDates";
import { formatArabicFullDate } from "@/lib/merchant/storeChangesHelpers";
import {
  parseStoreMockFlags,
  type StoreMockScenario,
  type StoreProfileViewModel,
} from "@/lib/merchant/storeProfileMock";
import {
  getGazaTodayIsoDate,
  useStoreProfileData,
  useUpdateStoreRoutine,
} from "@/lib/merchant/useStoreProfile";

function StoreClosureFormContent({
  profile,
  backHref,
  isMocked,
  mockFailClosure,
  mockScenario,
}: {
  profile: StoreProfileViewModel;
  backHref: string;
  isMocked: boolean;
  mockFailClosure: boolean;
  mockScenario: StoreMockScenario | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const todayIso = useMemo(() => getGazaTodayIsoDate(), []);
  const defaultReturnIso = useMemo(() => addDaysToIsoDate(todayIso, 2), [todayIso]);

  const [startDate, setStartDate] = useState<string>(todayIso);
  const [returnDate, setReturnDate] = useState<string>(defaultReturnIso);
  const [reason, setReason] = useState<string>("");
  const [dateError, setDateError] = useState<string>("");
  const [startError, setStartError] = useState<string>("");
  const [publishError, setPublishError] = useState<string | null>(null);

  const isDirty =
    startDate !== todayIso ||
    returnDate !== defaultReturnIso ||
    reason.trim().length > 0;

  const guard = useUnsavedChangesGuard({
    isDirty,
    fallbackBackHref: backHref,
  });

  const updateMutation = useUpdateStoreRoutine({
    isMocked,
    mockFailSave: mockFailClosure,
    mockScenario,
  });

  async function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault();
    if (updateMutation.isPending) return;

    setStartError("");
    setDateError("");
    setPublishError(null);

    if (!startDate || startDate < todayIso) {
      setStartError("تاريخ بداية الإغلاق ما بيقدر يكون بالماضي");
      return;
    }

    if (!returnDate || returnDate <= startDate) {
      setDateError("تاريخ الرجوع لازم يكون بعد بداية الإغلاق");
      return;
    }

    // PATCH /merchant/store/routine replaces the exceptional_closures array as a whole,
    // so we MUST preserve all existing closures from GET /merchant/store (with their ids)
    // and append the new closure rather than overwriting/dropping prior ones.
    const nextClosures = [
      ...profile.rawClosures,
      {
        start_date: startDate,
        end_date: returnDateToEndDate(returnDate),
        reason: reason.trim() || undefined,
      },
    ];

    try {
      await updateMutation.mutateAsync({
        exceptional_closures: nextClosures,
      });
      guard.allowBypass();
      toast.success("انتشر الإغلاق");
      router.push(backHref);
    } catch (err) {
      setPublishError(getSaveErrorMessage(err, "بياناتك محفوظة. جرّب مرة ثانية."));
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-4">
      <div>
        <button
          type="button"
          onClick={() =>
            guard.requestLeave(() => {
              router.push(backHref);
            })
          }
          className="inline-flex h-10 cursor-pointer items-center gap-1.5 text-button text-text-link hover:underline"
        >
          <DownIcon className="size-4 -rotate-90" />
          <span>رجوع لملف المتجر</span>
        </button>
      </div>

      {publishError && (
        <AuthAlert
          variant="error"
          title="ما انتشر الإغلاق"
          body={publishError}
        />
      )}

      {(dateError || startError) && (
        <AuthAlert
          variant="error"
          title="اختار تاريخ صحيح عشان الناس تعرف متى بترجع."
          body={dateError || startError}
        />
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-col gap-5 rounded-md border border-border-subtle bg-surface-default p-4 sm:p-6"
      >
        <div className="flex flex-col gap-1">
          <h1 className="text-h2 text-text-primary">إغلاق استثنائي</h1>
          <p className="text-body-sm text-text-secondary">
            بيظهر للناس إن المتجر مغلق مؤقتاً. بينتشر فوراً بدون مراجعة.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label
              htmlFor="closure-start-date"
              className="text-start text-label text-text-primary"
            >
              من تاريخ
            </label>
            <input
              id="closure-start-date"
              type="date"
              min={todayIso}
              value={startDate}
              aria-invalid={Boolean(startError) || undefined}
              onChange={(e) => {
                setStartDate(e.target.value);
                setStartError("");
                setDateError("");
              }}
              className={`h-[56px] w-full rounded-md bg-surface-field px-4 text-start text-input text-text-field focus:outline-none ${
                startError
                  ? "border-2 border-status-unavailable"
                  : "border border-border-default focus:border-2 focus:border-border-focused"
              }`}
            />
            <span className="text-caption text-text-secondary">
              {startError || (startDate ? formatArabicFullDate(startDate) : "")}
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="closure-return-date"
              className="text-start text-label text-text-primary"
            >
              تاريخ الرجوع
            </label>
            <input
              id="closure-return-date"
              type="date"
              min={addDaysToIsoDate(startDate || todayIso, 1)}
              value={returnDate}
              aria-invalid={Boolean(dateError) || undefined}
              onChange={(e) => {
                setReturnDate(e.target.value);
                setDateError("");
              }}
              className={`h-[56px] w-full rounded-md bg-surface-field px-4 text-start text-input text-text-field focus:outline-none ${
                dateError
                  ? "border-2 border-status-unavailable"
                  : "border border-border-default focus:border-2 focus:border-border-focused"
              }`}
            />
            <span
              className={`text-caption ${
                dateError ? "text-status-unavailable" : "text-text-secondary"
              }`}
            >
              {dateError || (returnDate ? formatArabicFullDate(returnDate) : "")}
            </span>
          </div>
        </div>

        <TextField
          label="سبب يظهر للناس (اختياري)"
          placeholder="إجازة قصيرة"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />

        <div className="flex flex-col gap-3 border-t border-border-subtle pt-4 sm:flex-row-reverse sm:items-center sm:justify-start">
          <Button
            type="submit"
            variant="primary"
            disabled={updateMutation.isPending}
            className="w-full gap-2 sm:w-auto sm:min-w-40"
          >
            {updateMutation.isPending ? (
              <>
                <Spinner size="sm" />
                <span>جارٍ النشر</span>
              </>
            ) : publishError ? (
              "إعادة المحاولة"
            ) : (
              "نشر الإغلاق"
            )}
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={updateMutation.isPending}
            onClick={() =>
              guard.requestLeave(() => {
                router.push(backHref);
              })
            }
            className="w-full sm:w-auto"
          >
            إلغاء
          </Button>
        </div>
      </form>

      <Dialog
        open={guard.leaveDialogOpen}
        onClose={guard.cancelLeave}
        title="بدك تطلع بدون حفظ؟"
        description="تعديلاتك رح تضيع."
        maxWidthClassName="md:max-w-[480px]"
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={guard.confirmLeave}
              className="w-full md:flex-1"
            >
              خروج بدون حفظ
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={guard.cancelLeave}
              className="w-full md:flex-1"
            >
              كمّل التعديل
            </Button>
          </>
        }
      />
    </div>
  );
}

export function StoreClosureNewView() {
  const searchParams = useSearchParams();
  const mockFlags = parseStoreMockFlags(searchParams);

  const cleanParams = new URLSearchParams(
    mockFlags.querySuffix.startsWith("?")
      ? mockFlags.querySuffix.slice(1)
      : "",
  );
  cleanParams.delete("mockFail");
  const cleanQs = cleanParams.toString() ? `?${cleanParams.toString()}` : "";
  const backHref = `/merchant/store${cleanQs}`;

  const { profile, isLoading, isError } = useStoreProfileData({
    isMocked: mockFlags.isMocked,
    scenario: mockFlags.scenario,
  });

  if (isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-[760px] flex-col gap-4">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-80 w-full rounded-md" />
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <div className="mx-auto flex w-full max-w-[760px] flex-col gap-4">
        <div className="rounded-md border border-border-subtle bg-surface-default py-12">
          <ErrorState
            title="ما تحمّلت بيانات المتجر"
            description="افحص الإنترنت وجرّب مرة ثانية."
            actionLabel="إعادة المحاولة"
            onRetry={() => window.location.reload()}
          />
        </div>
      </div>
    );
  }

  return (
    <StoreClosureFormContent
      key={profile.id}
      profile={profile}
      backHref={backHref}
      isMocked={mockFlags.isMocked}
      mockFailClosure={mockFlags.mockFail === "closure"}
      mockScenario={mockFlags.scenario}
    />
  );
}
