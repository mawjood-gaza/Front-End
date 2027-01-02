"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import {
  AlertIcon,
  InfoIcon,
  LockIcon,
} from "@/components/icons/MawjoodIcons";
import { ServerWakeBanner } from "@/components/layout/ServerWakeBanner";
import { MerchantHeader } from "@/components/layout/merchant/Header";
import { MerchantMobileNav } from "@/components/layout/merchant/MobileNav";
import { MerchantSidebar } from "@/components/layout/merchant/Sidebar";
import { LoadErrorState } from "@/components/ui/LoadErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Toaster } from "@/components/ui/Toast";
import {
  useStoreAccess,
  type StoreAccessState,
} from "@/lib/merchant/useStoreAccess";

function getLockedBannerCopy(state: Exclude<StoreAccessState, "no_store" | "approved">) {
  if (state === "needs_changes") {
    return {
      variant: "warning" as const,
      title: "يحتاج طلبك إلى تعديل.",
      body: "المنتجات والفرص والاستيراد بيفتحوا بعد الاعتماد.",
    };
  }
  if (state === "suspended") {
    return {
      variant: "error" as const,
      title: "تم إيقاف متجرك مؤقتاً.",
      body: "متجرك ومنتجاتك مخفيين عن الناس. بياناتك محفوظة وما انحذف شي.",
    };
  }
  return {
    variant: "info" as const,
    title: "طلب اعتماد متجرك قيد المراجعة.",
    body: "المنتجات والفرص والاستيراد بيفتحوا بعد الاعتماد.",
  };
}

function LockedMerchantContent({
  state,
}: {
  state: Exclude<StoreAccessState, "no_store" | "approved">;
}) {
  const banner = getLockedBannerCopy(state);

  const bannerColors =
    banner.variant === "warning"
      ? "bg-status-outdated-surface text-status-outdated"
      : banner.variant === "error"
        ? "bg-status-unavailable-surface text-status-unavailable"
        : "bg-status-info-surface text-status-info";

  return (
    <div className="flex w-full flex-col gap-4">
      <div
        role="alert"
        className={`flex w-full items-start gap-3 rounded-md px-4 py-3 text-start ${bannerColors}`}
      >
        <span className="mt-0.5 inline-flex shrink-0">
          {banner.variant === "info" ? (
            <InfoIcon className="size-6" />
          ) : (
            <AlertIcon className="size-6" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-label">{banner.title}</p>
          <p className="mt-0.5 text-body-sm text-text-primary">{banner.body}</p>
        </div>
      </div>

      <div className="flex w-full flex-col items-center justify-center gap-3 px-4 py-14 text-center md:py-20">
        <div className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-surface-product text-text-primary">
          <LockIcon className="size-[26px]" />
        </div>

        <h2 className="text-h2 text-text-primary">اللوحة بتفتح بعد الاعتماد</h2>

        <p className="max-w-sm text-body text-text-secondary">
          بتقدر هلأ تتابع حالة الطلب وتعدّل إعدادات حسابك.
        </p>

        <div className="mt-1 flex w-full flex-col-reverse gap-3 sm:w-auto sm:flex-row sm:items-center">
          <Link
            href="/merchant/account"
            className="inline-flex h-12 items-center justify-center rounded-md border border-border-strong px-4 text-button text-text-primary transition-colors hover:bg-surface-elevated"
          >
            إعدادات الحساب
          </Link>
          <Link
            href="/merchant/store-application/status"
            className="inline-flex h-12 items-center justify-center rounded-md bg-action-primary px-4 text-button text-action-on-primary transition-colors hover:bg-action-primary-hover active:bg-action-primary-pressed"
          >
            حالة الطلب
          </Link>
        </div>
      </div>
    </div>
  );
}

export function MerchantShellWrapper({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isApplicationFlow = pathname.startsWith("/merchant/store-application");
  const isAccountRoute =
    pathname === "/merchant/account" ||
    pathname.startsWith("/merchant/account/");
  const isNotificationsRoute =
    pathname === "/merchant/notifications" ||
    pathname.startsWith("/merchant/notifications/");

  const {
    state,
    isLoading,
    isError,
    error,
    isConfirmedNoStore,
    retry,
    isMocked,
  } = useStoreAccess();

  useEffect(() => {
    if (isApplicationFlow || isAccountRoute || isLoading || isError || isMocked) {
      return;
    }
    if (isConfirmedNoStore) {
      router.replace("/merchant/store-application");
    }
  }, [
    isApplicationFlow,
    isAccountRoute,
    isLoading,
    isError,
    isConfirmedNoStore,
    isMocked,
    router,
  ]);

  if (isApplicationFlow) {
    return (
      <div className="flex min-h-screen w-full flex-col overflow-x-clip bg-background-primary text-text-primary">
        {!isMocked && <ServerWakeBanner />}
        {children}
        <Toaster />
      </div>
    );
  }

  const isLockedState =
    !isLoading &&
    (state === "pending" ||
      state === "needs_changes" ||
      state === "suspended");

  const showLockedScreen =
    isLockedState && !isAccountRoute && !isNotificationsRoute;

  return (
    <div className="flex min-h-screen w-full overflow-x-clip bg-background-primary text-text-primary">
      <MerchantSidebar isLocked={isLockedState} />
      <div className="flex min-w-0 flex-1 flex-col">
        <MerchantHeader isLocked={isLockedState} />
        {!isMocked && <ServerWakeBanner />}
        <main className="min-w-0 flex-1 p-4 pb-24 md:p-6">
          {!isAccountRoute && !isMocked && isError ? (
            <div className="rounded-md border border-border-subtle bg-surface-default py-12">
              <LoadErrorState
                title="ما قدرنا نحمّل بيانات المتجر"
                error={error}
                onRetry={retry}
              />
            </div>
          ) : !isAccountRoute &&
            (isLoading || (!isMocked && isConfirmedNoStore)) ? (
            <div className="flex flex-col gap-4">
              <Skeleton className="h-16 w-full rounded-md" />
              <Skeleton className="h-64 w-full rounded-md" />
            </div>
          ) : showLockedScreen ? (
            <LockedMerchantContent
              state={
                state as Exclude<StoreAccessState, "no_store" | "approved">
              }
            />
          ) : (
            children
          )}
        </main>
      </div>
      <MerchantMobileNav isLocked={isLockedState} />
      <Toaster hasBottomNav />
    </div>
  );
}
