"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  BellIcon,
  BoxIcon,
  LockIcon,
  LogoutIcon,
  MenuIcon,
  OverviewIcon,
  ReqIcon,
  SettingsIcon,
  StoreIcon,
  UploadIcon,
} from "@/components/icons/MawjoodIcons";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { logoutAndRedirect } from "@/lib/api/logout";
import { useOverlayDialog } from "@/lib/hooks/useOverlayDialog";
import { useMerchantShellCounts } from "@/lib/merchant/useMerchantOverview";
import { isDevMockMode } from "@/lib/mock/guard";

const MORE_SHEET_ITEMS = [
  {
    label: "استيراد المنتجات",
    href: "/merchant/import",
    icon: UploadIcon,
    requiresApproval: true,
  },
  {
    label: "ملف المتجر",
    href: "/merchant/store",
    icon: StoreIcon,
    requiresApproval: true,
  },
  {
    label: "الإشعارات",
    href: "/merchant/notifications",
    icon: BellIcon,
    requiresApproval: false,
  },
  {
    label: "إعدادات الحساب",
    href: "/merchant/account",
    icon: SettingsIcon,
    requiresApproval: false,
  },
] as const;

function isTabActive(pathname: string, href: string): boolean {
  if (href === "/merchant") {
    return pathname === "/merchant";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function MerchantMobileNav({
  isLocked = false,
}: {
  isLocked?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const isMocked = isDevMockMode(searchParams);
  const counts = useMerchantShellCounts(!isLocked);
  const myProductsCount = counts?.needsConfirmation ?? 0;
  const opportunitiesCount = counts?.newOpportunities ?? 0;
  const [moreOpen, setMoreOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);

  const closeSheet = useCallback(() => {
    setMoreOpen(false);
  }, []);

  useOverlayDialog({
    isOpen: moreOpen,
    onClose: closeSheet,
    containerRef: sheetRef,
  });

  useEffect(() => {
    if (!moreOpen) return;
    const mq = window.matchMedia("(min-width: 768px)");
    const handleChange = () => {
      if (mq.matches) {
        setMoreOpen(false);
      }
    };
    mq.addEventListener("change", handleChange);
    return () => mq.removeEventListener("change", handleChange);
  }, [moreOpen]);

  const overviewActive = isTabActive(pathname, "/merchant");
  const productsActive =
    !isLocked && isTabActive(pathname, "/merchant/products");
  const opportunitiesActive =
    !isLocked && isTabActive(pathname, "/merchant/opportunities");
  const moreActive =
    moreOpen ||
    MORE_SHEET_ITEMS.some(
      (item) =>
        !(isLocked && item.requiresApproval) &&
        isTabActive(pathname, item.href),
    );

  return (
    <>
      <nav
        aria-label="التنقل السفلي للتاجر"
        className="fixed inset-x-0 bottom-0 z-30 flex h-[72px] items-center border-t border-border-subtle bg-surface-navigation px-2 pt-[6px] pb-[14px] md:hidden"
      >
        <Link
          href="/merchant"
          aria-current={overviewActive ? "page" : undefined}
          className="relative flex h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-[3px] rounded-md"
        >
          <OverviewIcon
            className={`size-[22px] shrink-0 ${
              overviewActive ? "text-action-primary" : "text-text-secondary"
            }`}
          />
          <span
            className={`whitespace-nowrap text-center text-label-sm ${
              overviewActive ? "text-text-primary" : "text-text-secondary"
            }`}
          >
            نظرة عامة
          </span>
        </Link>

        {isLocked ? (
          <div
            aria-disabled="true"
            className="relative flex h-[52px] min-w-0 flex-1 cursor-not-allowed flex-col items-center justify-center gap-[3px] rounded-md text-text-disabled"
          >
            <span className="relative inline-flex">
              <BoxIcon className="size-[22px] shrink-0" />
              <LockIcon className="absolute -end-2 -top-1 size-3.5" />
            </span>
            <span className="whitespace-nowrap text-center text-label-sm">
              منتجاتي
            </span>
          </div>
        ) : (
          <Link
            href="/merchant/products"
            aria-current={productsActive ? "page" : undefined}
            className="relative flex h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-[3px] rounded-md"
          >
            <span className="relative inline-flex">
              <BoxIcon
                className={`size-[22px] shrink-0 ${
                  productsActive ? "text-action-primary" : "text-text-secondary"
                }`}
              />
              {myProductsCount > 0 && (
                <span
                  aria-label={`${myProductsCount} منتجات بحاجة لتأكيد`}
                  className="absolute -end-2 -top-1 size-2 rounded-full bg-action-primary"
                />
              )}
            </span>
            <span
              className={`whitespace-nowrap text-center text-label-sm ${
                productsActive ? "text-text-primary" : "text-text-secondary"
              }`}
            >
              منتجاتي
            </span>
          </Link>
        )}

        {isLocked ? (
          <div
            aria-disabled="true"
            className="relative flex h-[52px] min-w-0 flex-1 cursor-not-allowed flex-col items-center justify-center gap-[3px] rounded-md text-text-disabled"
          >
            <span className="relative inline-flex">
              <ReqIcon className="size-[22px] shrink-0" />
              <LockIcon className="absolute -end-2 -top-1 size-3.5" />
            </span>
            <span className="whitespace-nowrap text-center text-label-sm">
              الفرص
            </span>
          </div>
        ) : (
          <Link
            href="/merchant/opportunities"
            aria-current={opportunitiesActive ? "page" : undefined}
            className="relative flex h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-[3px] rounded-md"
          >
            <span className="relative inline-flex">
              <ReqIcon
                className={`size-[22px] shrink-0 ${
                  opportunitiesActive
                    ? "text-action-primary"
                    : "text-text-secondary"
                }`}
              />
              {opportunitiesCount > 0 && (
                <span
                  aria-label={`${opportunitiesCount} فرص توفير`}
                  className="absolute -end-2 -top-1 size-2 rounded-full bg-action-primary"
                />
              )}
            </span>
            <span
              className={`whitespace-nowrap text-center text-label-sm ${
                opportunitiesActive
                  ? "text-text-primary"
                  : "text-text-secondary"
              }`}
            >
              الفرص
            </span>
          </Link>
        )}

        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          aria-expanded={moreOpen}
          aria-haspopup="dialog"
          className="relative flex h-[52px] min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-[3px] rounded-md"
        >
          <MenuIcon
            className={`size-[22px] shrink-0 ${
              moreActive ? "text-action-primary" : "text-text-secondary"
            }`}
          />
          <span
            className={`whitespace-nowrap text-center text-label-sm ${
              moreActive ? "text-text-primary" : "text-text-secondary"
            }`}
          >
            المزيد
          </span>
        </button>
      </nav>

      {moreOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            aria-hidden="true"
            onClick={closeSheet}
            className="fixed inset-0 bg-background-overlay"
          />
          <div
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-label="المزيد"
            tabIndex={-1}
            className="fixed inset-x-0 bottom-0 flex flex-col gap-3 rounded-t-xl bg-surface-default px-4 pt-[10px] pb-6 shadow-xl outline-none"
          >
            <div className="flex h-[6px] w-full shrink-0 items-center justify-center">
              <span className="h-1 w-10 rounded-full bg-border-strong" />
            </div>

            <h2 className="w-full text-start text-h2 text-text-primary">
              المزيد
            </h2>

            <div className="flex w-full flex-col">
              {MORE_SHEET_ITEMS.map((item) => {
                const Icon = item.icon;
                const disabled = isLocked && item.requiresApproval;
                const active = !disabled && isTabActive(pathname, item.href);

                if (disabled) {
                  return (
                    <div
                      key={item.href}
                      aria-disabled="true"
                      className="flex h-[52px] w-full cursor-not-allowed items-center gap-3 rounded-sm border-t border-border-subtle px-1 text-text-disabled"
                    >
                      <Icon className="size-5 shrink-0" />
                      <span className="flex-1 text-start text-label-lg">
                        {item.label}
                      </span>
                      <LockIcon className="size-4 shrink-0" />
                    </div>
                  );
                }

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={closeSheet}
                    aria-current={active ? "page" : undefined}
                    className={`flex h-[52px] w-full items-center gap-3 rounded-sm border-t border-border-subtle px-1 transition-colors ${
                      active ? "text-text-link" : "text-text-primary"
                    }`}
                  >
                    <Icon
                      className={`size-5 shrink-0 ${
                        active ? "text-text-link" : "text-text-primary"
                      }`}
                    />
                    <span className="flex-1 text-start text-label-lg">
                      {item.label}
                    </span>
                  </Link>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  closeSheet();
                  setLogoutConfirmOpen(true);
                }}
                className="flex h-[52px] w-full cursor-pointer items-center gap-3 rounded-sm border-t border-border-subtle px-1 text-text-primary transition-colors hover:text-action-destructive"
              >
                <LogoutIcon className="size-5 shrink-0" />
                <span className="flex-1 text-start text-label-lg">
                  تسجيل الخروج
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
        onConfirm={() => {
          if (loggingOut) return;
          setLoggingOut(true);
          void logoutAndRedirect(
            (path) => router.replace(path),
            () => queryClient.clear(),
            { isMocked },
          ).finally(() => {
            setLoggingOut(false);
            setLogoutConfirmOpen(false);
          });
        }}
        title="تسجيل الخروج"
        description="متأكد إنك بدك تسجل خروج؟"
        confirmLabel="تسجيل الخروج"
        cancelLabel="إلغاء"
        variant="destructive"
        loading={loggingOut}
      />
    </>
  );
}
