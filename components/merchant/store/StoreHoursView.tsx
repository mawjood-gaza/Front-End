"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { AuthAlert } from "@/components/auth/AuthAlert";
import { DownIcon } from "@/components/icons/MawjoodIcons";
import {
  buildTimeOptions,
  DAYS_ORDER,
  toBackendWorkingHours,
  type DayKey,
  type WorkingHoursMap,
} from "@/components/store-application/types";
import { WorkingHoursRows } from "@/components/store-application/WorkingHoursRows";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Spinner } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import { getSaveErrorMessage } from "@/lib/api/errors";
import { useUnsavedChangesGuard } from "@/lib/hooks/useUnsavedChangesGuard";
import {
  parseStoreMockFlags,
  type StoreMockFailMode,
} from "@/lib/merchant/storeProfileMock";
import {
  useStoreProfileData,
  useUpdateStoreRoutine,
} from "@/lib/merchant/useStoreProfile";

function serializeHours(hours: WorkingHoursMap): string {
  return JSON.stringify(
    DAYS_ORDER.map(({ key }) => ({
      key,
      is_open: hours[key].is_open,
      open: hours[key].is_open ? hours[key].open : "",
      close: hours[key].is_open ? hours[key].close : "",
    })),
  );
}

function StoreHoursForm({
  initialHours,
  backHref,
  isMocked,
  mockFail,
}: {
  initialHours: WorkingHoursMap;
  backHref: string;
  isMocked: boolean;
  mockFail: StoreMockFailMode | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const timeOptions = useMemo(() => buildTimeOptions(), []);

  const [hours, setHours] = useState<WorkingHoursMap>(() =>
    structuredClone(initialHours),
  );
  const [baselineKey] = useState(() => serializeHours(initialHours));
  const [saveError, setSaveError] = useState<string | null>(null);

  const isDirty = serializeHours(hours) !== baselineKey;

  const hasOpenDay = useMemo(
    () => DAYS_ORDER.some((d) => hours[d.key].is_open),
    [hours],
  );
  const invalidDay = useMemo(
    () =>
      DAYS_ORDER.find(
        (d) => hours[d.key].is_open && hours[d.key].close <= hours[d.key].open,
      ) ?? null,
    [hours],
  );

  const guard = useUnsavedChangesGuard({
    isDirty,
    fallbackBackHref: backHref,
  });

  const updateMutation = useUpdateStoreRoutine({
    isMocked,
    mockFailSave: mockFail === "save",
  });

  function toggleDay(dayKey: DayKey) {
    setSaveError(null);
    setHours((prev) => ({
      ...prev,
      [dayKey]: {
        ...prev[dayKey],
        is_open: !prev[dayKey].is_open,
      },
    }));
  }

  function updateTime(dayKey: DayKey, field: "open" | "close", value: string) {
    setSaveError(null);
    setHours((prev) => ({
      ...prev,
      [dayKey]: {
        ...prev[dayKey],
        [field]: value,
      },
    }));
  }

  function handleCopySaturdayToAllOpenDays() {
    setSaveError(null);
    const sat = hours.sat;
    setHours((prev) => {
      const next = structuredClone(prev);
      for (const { key } of DAYS_ORDER) {
        if (key === "sat") continue;
        if (next[key].is_open) {
          next[key].open = sat.open;
          next[key].close = sat.close;
        }
      }
      return next;
    });
  }

  async function handleSave(e?: React.FormEvent) {
    e?.preventDefault();
    if (!isDirty || !hasOpenDay || invalidDay || updateMutation.isPending) {
      return;
    }

    setSaveError(null);
    try {
      // Send only working_hours here; never include exceptional_closures so existing closures are not overwritten.
      await updateMutation.mutateAsync({
        working_hours: toBackendWorkingHours(hours),
      });
      guard.allowBypass();
      toast.success("انتشر التعديل على صفحة متجرك");
      router.push(backHref);
    } catch (err) {
      setSaveError(getSaveErrorMessage(err, "تعديلك موجود. جرّب مرة ثانية."));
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

      {saveError && (
        <AuthAlert
          variant="error"
          title="ما انحفظ التعديل"
          body={saveError}
        />
      )}

      <form
        onSubmit={handleSave}
        noValidate
        className="flex flex-col gap-4 rounded-md border border-border-subtle bg-surface-default p-4 sm:p-6"
      >
        <div className="flex flex-col gap-1">
          <h1 className="text-h2 text-text-primary">أيام وساعات الدوام</h1>
          <p className="text-body-sm text-text-secondary">
            بتوقيت غزة. التعديل بينتشر فوراً.
          </p>
        </div>

        {invalidDay ? (
          <AuthAlert
            variant="error"
            title={`ساعة إغلاق ${invalidDay.label} قبل ساعة الفتح`}
            body={`عدّل وقت ${invalidDay.label} عشان تقدر تحفظ.`}
          />
        ) : !hasOpenDay ? (
          <AuthAlert
            variant="error"
            title="اختار يوم واحد على الأقل يكون فيه المتجر مفتوح."
          />
        ) : null}

        <WorkingHoursRows
          hours={hours}
          timeOptions={timeOptions}
          onToggleDay={toggleDay}
          onChangeTime={updateTime}
          invalidDayKey={invalidDay?.key ?? null}
        />

        <div className="flex flex-col gap-3 border-t border-border-subtle pt-4 sm:flex-row-reverse sm:items-center sm:justify-between">
          <Button
            type="submit"
            variant="primary"
            disabled={
              !isDirty ||
              !hasOpenDay ||
              Boolean(invalidDay) ||
              updateMutation.isPending
            }
            className="w-full gap-2 sm:w-auto sm:min-w-36"
          >
            {updateMutation.isPending ? (
              <>
                <Spinner size="sm" />
                <span>جارٍ الحفظ</span>
              </>
            ) : saveError ? (
              "إعادة المحاولة"
            ) : (
              "حفظ الدوام"
            )}
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={updateMutation.isPending}
            onClick={handleCopySaturdayToAllOpenDays}
            className="w-full sm:w-auto"
          >
            نسخ السبت لكل الأيام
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

export function StoreHoursView() {
  const searchParams = useSearchParams();
  const mockFlags = parseStoreMockFlags(searchParams);

  const backHref = !mockFlags.isMocked
    ? "/merchant/store"
    : mockFlags.noImg
      ? "/merchant/store?mock=noimg"
      : "/merchant/store?mock=1";

  const { profile, isLoading, isError } = useStoreProfileData({
    isMocked: mockFlags.isMocked,
    noImg: mockFlags.noImg,
  });

  if (isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-[760px] flex-col gap-4">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-96 w-full rounded-md" />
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
    <StoreHoursForm
      key={profile.id}
      initialHours={profile.workingHours}
      backHref={backHref}
      isMocked={mockFlags.isMocked}
      mockFail={mockFlags.mockFail}
    />
  );
}
