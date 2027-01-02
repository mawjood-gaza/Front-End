"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import {
  BellIcon,
  DownIcon,
  GlobeIcon,
  LockIcon,
  MoonIcon,
  TrashIcon,
  UserIcon,
} from "@/components/icons/MawjoodIcons";
import { AccountDeleteSection } from "@/components/merchant/account/AccountDeleteSection";
import { AccountGoogleSection } from "@/components/merchant/account/AccountGoogleSection";
import { AccountInfoSection } from "@/components/merchant/account/AccountInfoSection";
import { AccountNotificationsSection } from "@/components/merchant/account/AccountNotificationsSection";
import { AccountPasswordSection } from "@/components/merchant/account/AccountPasswordSection";
import {
  AccountAppearanceSection,
  AccountLanguageSection,
} from "@/components/merchant/account/AccountPreferencesSection";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { LoadErrorState } from "@/components/ui/LoadErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useMe } from "@/lib/hooks/useMe";
import { useUnsavedChangesGuard } from "@/lib/hooks/useUnsavedChangesGuard";
import {
  buildMockUserProfile,
  parseAccountMockFail,
  parseAccountMockMode,
  parseAccountTab,
  tabForAccountMock,
  type AccountTabKey,
} from "@/lib/merchant/accountMock";
import { useStoreAccess } from "@/lib/merchant/useStoreAccess";

type NavEntry = {
  key: AccountTabKey;
  label: string;
  icon: (props: { className?: string }) => ReactNode;
};

const ACCOUNT_MENU_ITEMS: readonly NavEntry[] = [
  { key: "info", label: "معلومات الحساب", icon: (p) => <UserIcon {...p} /> },
  { key: "password", label: "كلمة السر", icon: (p) => <LockIcon {...p} /> },
  { key: "google", label: "حساب Google", icon: (p) => <GlobeIcon {...p} /> },
  { key: "notifications", label: "الإشعارات", icon: (p) => <BellIcon {...p} /> },
  { key: "language", label: "اللغة", icon: (p) => <GlobeIcon {...p} /> },
  { key: "appearance", label: "المظهر", icon: (p) => <MoonIcon {...p} /> },
  { key: "delete", label: "حذف الحساب", icon: (p) => <TrashIcon {...p} /> },
];

export function AccountSettingsView() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const mockMode = parseAccountMockMode(searchParams);
  const mockFail = parseAccountMockFail(searchParams);
  const isMocked = Boolean(mockMode);

  const rawTab = parseAccountTab(searchParams.get("tab"));
  const activeTabDesktop: AccountTabKey =
    rawTab ?? (mockMode ? tabForAccountMock(mockMode) : "info");
  // On mobile, show the menu list when neither ?tab= nor ?mock= is specified.
  const showMobileMenuList = !rawTab && !mockMode;

  const meQuery = useMe(!isMocked);
  const storeAccess = useStoreAccess();

  const [isDirty, setIsDirty] = useState(false);
  const [deletionPendingInSession, setDeletionPendingInSession] =
    useState(false);

  const guard = useUnsavedChangesGuard({
    isDirty,
    fallbackBackHref: "/merchant",
  });

  const user = useMemo(() => {
    if (mockMode) return buildMockUserProfile(mockMode);
    return meQuery.data ?? null;
  }, [meQuery.data, mockMode]);

  const storeName = storeAccess.store?.name ?? "";

  const navigateToTab = useCallback(
    (tab: AccountTabKey | null) => {
      const execute = () => {
        const next = new URLSearchParams(searchParams.toString());
        if (tab) {
          next.set("tab", tab);
        } else {
          next.delete("tab");
        }
        const qs = next.toString();
        router.push(qs ? `${pathname}?${qs}` : pathname);
      };
      guard.requestLeave(execute);
    },
    [guard, pathname, router, searchParams],
  );

  if (!isMocked && meQuery.isLoading) {
    return (
      <div className="flex w-full flex-col gap-5 md:flex-row md:items-start">
        <Skeleton className="h-[340px] w-full rounded-md md:w-[240px] md:shrink-0" />
        <Skeleton className="h-[320px] w-full max-w-[680px] flex-1 rounded-md" />
      </div>
    );
  }

  if (!isMocked && (meQuery.isError || !user)) {
    return (
      <div className="rounded-md border border-border-subtle bg-surface-default py-12">
        <LoadErrorState
          title="ما تحمّلت بيانات الحساب"
          error={meQuery.error}
          onRetry={() => void meQuery.refetch()}
        />
      </div>
    );
  }

  if (!user) return null;

  const activeLabel =
    ACCOUNT_MENU_ITEMS.find((i) => i.key === activeTabDesktop)?.label ??
    "إعدادات الحساب";

  return (
    <div className="flex w-full flex-col gap-5 md:flex-row md:items-start">
      {/* Side menu (desktop) / list menu (mobile when no tab selected) */}
      <nav
        aria-label="أقسام إعدادات الحساب"
        className={`w-full flex-col gap-1 rounded-md border border-border-subtle bg-surface-default p-2 md:flex md:w-[240px] md:shrink-0 ${
          showMobileMenuList ? "flex" : "hidden"
        }`}
      >
        {ACCOUNT_MENU_ITEMS.map((item) => {
          const active = !showMobileMenuList && item.key === activeTabDesktop;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => navigateToTab(item.key)}
              aria-current={active ? "page" : undefined}
              className={`flex h-12 w-full cursor-pointer items-center gap-3 rounded-md px-3 text-start transition-colors ${
                active
                  ? "bg-surface-elevated text-text-primary"
                  : "text-text-secondary hover:bg-surface-elevated/60 hover:text-text-primary"
              }`}
            >
              <span
                className={`inline-flex size-5 shrink-0 items-center justify-center ${
                  active ? "text-action-primary" : "text-current"
                }`}
              >
                {item.icon({ className: "size-5" })}
              </span>
              <span className="min-w-0 flex-1 truncate text-label-lg">
                {item.label}
              </span>
              <DownIcon className="size-4 shrink-0 rotate-90 text-text-secondary md:hidden" />
            </button>
          );
        })}
      </nav>

      {/* Active section panel */}
      <section
        aria-label={activeLabel}
        className={`w-full min-w-0 max-w-[680px] flex-1 flex-col gap-4 rounded-md border border-border-subtle bg-surface-default p-4 md:flex md:p-6 ${
          showMobileMenuList ? "hidden" : "flex"
        }`}
      >
        <button
          type="button"
          onClick={() => navigateToTab(null)}
          className="inline-flex w-fit cursor-pointer items-center gap-1.5 text-button text-text-secondary hover:text-text-primary md:hidden"
        >
          <DownIcon className="size-4 -rotate-90" />
          <span>رجوع للإعدادات</span>
        </button>

        {activeTabDesktop === "info" && (
          <AccountInfoSection
            key={mockMode ?? "live"}
            user={user}
            storeName={storeName}
            isMocked={isMocked}
            mockMode={mockMode}
            mockFail={mockFail}
            onDirtyChange={setIsDirty}
          />
        )}

        {activeTabDesktop === "password" && (
          <AccountPasswordSection
            key={mockMode ?? "live"}
            user={user}
            isMocked={isMocked}
            mockMode={mockMode}
            mockFail={mockFail}
            onDirtyChange={setIsDirty}
          />
        )}

        {activeTabDesktop === "google" && <AccountGoogleSection user={user} />}

        {activeTabDesktop === "notifications" && (
          <AccountNotificationsSection
            isMocked={isMocked}
            mockFail={mockFail}
          />
        )}

        {activeTabDesktop === "language" && (
          <AccountLanguageSection
            user={user}
            isMocked={isMocked}
            mockFail={mockFail}
          />
        )}

        {activeTabDesktop === "appearance" && <AccountAppearanceSection />}

        {activeTabDesktop === "delete" && (
          <AccountDeleteSection
            key={mockMode ?? "live"}
            user={user}
            isMocked={isMocked}
            mockMode={mockMode}
            mockFail={mockFail}
            pendingInSession={deletionPendingInSession}
            onMarkPending={() => setDeletionPendingInSession(true)}
            onCancel={() => navigateToTab("info")}
          />
        )}
      </section>

      <ConfirmDialog
        open={guard.leaveDialogOpen}
        onClose={guard.cancelLeave}
        onConfirm={guard.confirmLeave}
        title="مغادرة الصفحة بدون حفظ؟"
        description="عندك تعديلات غير محفوظة. إذا طلعت رح تنحذف."
        confirmLabel="مغادرة"
        cancelLabel="البقاء"
        variant="destructive"
      />
    </div>
  );
}
