"use client";

import { LoadErrorState } from "@/components/ui/LoadErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { getApiErrorMessage } from "@/lib/api/errors";
import { ApiError } from "@/lib/api/client";
import type { AccountMockFailMode } from "@/lib/merchant/accountMock";
import {
  useNotificationPreferences,
  useUpdateNotificationPreference,
  type UpdateNotificationPreferencesDto,
} from "@/lib/merchant/useAccount";

function ToggleSwitch({
  checked,
  disabled = false,
  label,
  onToggle,
}: {
  checked: boolean;
  disabled?: boolean;
  label: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onToggle}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-border-focused ${
        checked ? "justify-end" : "justify-start"
      } ${
        disabled
          ? "cursor-not-allowed bg-action-disabled opacity-60"
          : checked
            ? "cursor-pointer bg-action-primary"
            : "cursor-pointer border border-border-default bg-surface-field"
      }`}
    >
      <span
        className={`inline-block size-5 rounded-full transition-colors ${
          disabled
            ? "bg-text-disabled"
            : checked
              ? "bg-action-on-primary"
              : "bg-text-primary"
        }`}
      />
    </button>
  );
}

export function AccountNotificationsSection({
  isMocked,
  mockFail,
}: {
  isMocked: boolean;
  mockFail: AccountMockFailMode | null;
}) {
  const toast = useToast();
  const prefsQuery = useNotificationPreferences({ isMocked });
  const updatePref = useUpdateNotificationPreference({ isMocked, mockFail });

  if (prefsQuery.isLoading) {
    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-40 rounded-sm" />
          <Skeleton className="h-4 w-64 rounded-sm" />
        </div>
        <div className="flex flex-col gap-4">
          <Skeleton className="h-14 w-full rounded-md" />
          <Skeleton className="h-14 w-full rounded-md" />
          <Skeleton className="h-14 w-full rounded-md" />
          <Skeleton className="h-14 w-full rounded-md" />
        </div>
      </div>
    );
  }

  if (prefsQuery.isError || !prefsQuery.data) {
    return (
      <LoadErrorState
        title="ما تحمّلت إعدادات الإشعارات"
        error={prefsQuery.error}
        onRetry={() => void prefsQuery.refetch()}
      />
    );
  }

  const prefs = prefsQuery.data;

  function applyPatch(patch: UpdateNotificationPreferencesDto) {
    updatePref.mutate(patch, {
      onError: (err) => {
        const msg =
          err instanceof ApiError
            ? getApiErrorMessage(err.code, err.message)
            : "ما انحفظ التعديل. جرّب مرة ثانية.";
        toast.error(msg);
      },
    });
  }

  const opportunitiesOn = prefs.types?.opportunities ?? true;
  const remindersOn = prefs.types?.confirmation_reminders ?? true;
  const emailOn = prefs.email_enabled ?? false;

  return (
    <div className="flex flex-col gap-6 text-start">
      <div className="flex flex-col gap-1">
        <h2 className="text-h2 text-text-primary">شو بدك يوصلك؟</h2>
        <p className="text-body-sm text-text-secondary">
          قرارات الإدارة وطلبات التوضيح بتوصلك دايماً.
        </p>
      </div>

      <div className="flex flex-col divide-y divide-border-subtle">
        <div className="flex items-center justify-between gap-4 py-4 first:pt-0">
          <div className="min-w-0 flex-1">
            <p className="text-label-lg text-text-primary">
              فرص التوفير الجديدة
            </p>
            <p className="mt-0.5 text-body-sm text-text-secondary">
              لما ينطلب منتج بفئتك ومنطقتك
            </p>
          </div>
          <ToggleSwitch
            label="فرص التوفير الجديدة"
            checked={opportunitiesOn}
            onToggle={() =>
              applyPatch({ types: { opportunities: !opportunitiesOn } })
            }
          />
        </div>

        <div className="flex items-center justify-between gap-4 py-4">
          <div className="min-w-0 flex-1">
            <p className="text-label-lg text-text-primary">
              تذكير تأكيد التوفر
            </p>
            <p className="mt-0.5 text-body-sm text-text-secondary">
              لما يصير آخر تأكيد أقدم من 3 أيام
            </p>
          </div>
          <ToggleSwitch
            label="تذكير تأكيد التوفر"
            checked={remindersOn}
            onToggle={() =>
              applyPatch({ types: { confirmation_reminders: !remindersOn } })
            }
          />
        </div>

        <div className="flex items-center justify-between gap-4 py-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-label-lg text-text-disabled">
                مسودات الاستيراد
              </p>
              <span className="rounded-sm bg-surface-elevated px-2 py-0.5 text-label-sm text-text-secondary">
                قريباً
              </span>
            </div>
            <p className="mt-0.5 text-body-sm text-text-secondary">
              لما تجهز المنتجات للمراجعة
            </p>
          </div>
          <ToggleSwitch
            label="مسودات الاستيراد"
            checked={false}
            disabled
            onToggle={() => {}}
          />
        </div>

        <div className="flex items-center justify-between gap-4 py-4 last:pb-0">
          <div className="min-w-0 flex-1">
            <p className="text-label-lg text-text-primary">نسخة على الإيميل</p>
            <p className="mt-0.5 text-body-sm text-text-secondary">
              نفس الإشعارات المهمة
            </p>
          </div>
          <ToggleSwitch
            label="نسخة على الإيميل"
            checked={emailOn}
            onToggle={() => applyPatch({ email_enabled: !emailOn })}
          />
        </div>
      </div>
    </div>
  );
}
