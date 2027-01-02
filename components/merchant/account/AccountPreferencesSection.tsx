"use client";

import { useState } from "react";
import { useTheme, type Theme } from "@/components/theme/ThemeProvider";
import { useToast } from "@/components/ui/Toast";
import { ApiError } from "@/lib/api/client";
import type { UserProfile } from "@/lib/api/constants";
import { getApiErrorMessage } from "@/lib/api/errors";
import type { AccountMockFailMode } from "@/lib/merchant/accountMock";
import { useUpdateLanguage } from "@/lib/merchant/useAccount";

function RadioCard({
  selected,
  title,
  subtitle,
  disabled = false,
  onSelect,
}: {
  selected: boolean;
  title: string;
  subtitle: string;
  disabled?: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onSelect}
      className={`flex w-full cursor-pointer items-center gap-3 rounded-md border px-4 py-3.5 text-start transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
        selected
          ? "border-action-primary bg-surface-elevated"
          : "border-border-default bg-surface-field hover:border-border-strong"
      }`}
    >
      <span
        className={`inline-flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${
          selected ? "border-action-primary" : "border-border-strong"
        }`}
      >
        {selected && <span className="size-2.5 rounded-full bg-action-primary" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-label-lg text-text-primary">{title}</span>
        <span className="mt-0.5 block text-body-sm text-text-secondary">
          {subtitle}
        </span>
      </span>
    </button>
  );
}

export function AccountLanguageSection({
  user,
  isMocked,
  mockFail,
}: {
  user: UserProfile;
  isMocked: boolean;
  mockFail: AccountMockFailMode | null;
}) {
  const toast = useToast();
  const updateLanguage = useUpdateLanguage({ isMocked, mockFail });
  const [selectedOverride, setSelectedOverride] = useState<"ar" | "en" | null>(
    null,
  );
  const currentLang = selectedOverride ?? user.preferred_language ?? "ar";

  function handleSelect(next: "ar" | "en") {
    if (next === currentLang || updateLanguage.isPending) return;
    const prev = currentLang;
    setSelectedOverride(next);
    updateLanguage.mutate(next, {
      onSuccess: () => {
        toast.success(
          next === "en"
            ? "انحفظت اللغة المفضلة. الواجهة الإنجليزية قريباً."
            : "تم حفظ اللغة العربية.",
        );
      },
      onError: (err) => {
        setSelectedOverride(prev);
        const msg =
          err instanceof ApiError
            ? getApiErrorMessage(err.code, err.message)
            : "ما انحفظ تغيير اللغة. جرّب مرة ثانية.";
        toast.error(msg);
      },
    });
  }

  return (
    <div className="flex flex-col gap-5 text-start">
      <div className="flex flex-col gap-1">
        <h2 className="text-h2 text-text-primary">لغة اللوحة</h2>
        <p className="text-body-sm text-text-secondary">
          بتنحفظ اللغة المفضلة على حسابك للإشعارات والتطبيق.
        </p>
      </div>

      <div role="radiogroup" aria-label="لغة اللوحة" className="flex flex-col gap-3">
        <RadioCard
          selected={currentLang === "ar"}
          title="العربية"
          subtitle="من اليمين لليسار"
          disabled={updateLanguage.isPending}
          onSelect={() => handleSelect("ar")}
        />
        <RadioCard
          selected={currentLang === "en"}
          title="English"
          subtitle="قريباً — الواجهة الإنجليزية قريباً"
          disabled={updateLanguage.isPending}
          onSelect={() => handleSelect("en")}
        />
      </div>

      {currentLang === "en" && (
        <p className="text-body-sm text-text-secondary">
          الواجهة الإنجليزية قريباً. تم حفظ تفضيلك.
        </p>
      )}
    </div>
  );
}

export function AccountAppearanceSection() {
  const { theme, setTheme } = useTheme();

  function handleSelect(next: Theme) {
    setTheme(next);
  }

  return (
    <div className="flex flex-col gap-5 text-start">
      <h2 className="text-h2 text-text-primary">مظهر اللوحة</h2>

      <div role="radiogroup" aria-label="مظهر اللوحة" className="flex flex-col gap-3">
        <RadioCard
          selected={theme === "dark"}
          title="داكن"
          subtitle="الأساسي"
          onSelect={() => handleSelect("dark")}
        />
        <RadioCard
          selected={theme === "light"}
          title="فاتح"
          subtitle="ألوان دافية ومريحة"
          onSelect={() => handleSelect("light")}
        />
      </div>
    </div>
  );
}
