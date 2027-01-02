"use client";

import { useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  LockIcon,
  LogoutIcon,
  MenuIcon,
  NavIcon,
  PanelIcon,
} from "@/components/icons/MawjoodIcons";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { logoutAndRedirect } from "@/lib/api/logout";
import { useOverlayDialog } from "@/lib/hooks/useOverlayDialog";
import { useMerchantShellCounts } from "@/lib/merchant/useMerchantOverview";
import { useUnreadNotificationsCount } from "@/lib/merchant/useNotifications";
import { isDevMockMode } from "@/lib/mock/guard";
import type { MerchantBadgeKey } from "@/lib/mock/shell";
import {
  merchantBottomNav,
  merchantPrimaryNav,
  type NavItem,
} from "@/lib/nav";

const LOCKED_PRIMARY_HREFS = new Set([
  "/merchant/products",
  "/merchant/import",
  "/merchant/opportunities",
  "/merchant/store",
]);

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/merchant") {
    return pathname === "/merchant";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function MerchantNavLink({
  item,
  active,
  collapsed,
  badge,
  locked = false,
  onNavigate,
}: {
  item: NavItem<MerchantBadgeKey>;
  active: boolean;
  collapsed: boolean;
  badge?: number;
  locked?: boolean;
  onNavigate?: () => void;
}) {
  if (locked) {
    if (collapsed) {
      return (
        <div
          aria-disabled="true"
          title={`${item.label} (مقفل حتى الاعتماد)`}
          aria-label={`${item.label} (مقفل حتى الاعتماد)`}
          className="relative flex size-12 shrink-0 cursor-not-allowed items-center justify-center rounded-md text-text-disabled"
        >
          <NavIcon name={item.icon} />
          <LockIcon className="absolute end-1.5 bottom-1.5 size-3.5 text-text-disabled" />
        </div>
      );
    }

    return (
      <div
        aria-disabled="true"
        className="relative flex h-12 w-full shrink-0 cursor-not-allowed items-center gap-3 rounded-md ps-[14px] pe-3 text-text-disabled"
      >
        <NavIcon name={item.icon} />
        <span className="min-w-0 flex-1 truncate text-start text-label-lg">
          {item.label}
        </span>
        <LockIcon className="size-4 shrink-0 text-text-disabled" />
      </div>
    );
  }

  if (collapsed) {
    return (
      <Link
        href={item.href}
        onClick={onNavigate}
        title={item.label}
        aria-label={item.label}
        aria-current={active ? "page" : undefined}
        className={`relative flex size-12 shrink-0 items-center justify-center rounded-md transition-colors ${
          active
            ? "bg-surface-header-control text-text-inverse"
            : "text-text-inverse-muted hover:bg-surface-header-control/60 hover:text-text-inverse"
        }`}
      >
        <span className={active ? "text-action-primary" : "text-current"}>
          <NavIcon name={item.icon} />
        </span>
        {active && (
          <span className="absolute start-0 top-3 h-6 w-[3px] rounded-sm bg-action-primary" />
        )}
      </Link>
    );
  }

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`relative flex h-12 w-full shrink-0 items-center gap-3 rounded-md ps-[14px] pe-3 transition-colors ${
        active
          ? "bg-surface-header-control text-text-inverse"
          : "text-text-inverse-muted hover:bg-surface-header-control/60 hover:text-text-inverse"
      }`}
    >
      <span className={active ? "text-action-primary" : "text-current"}>
        <NavIcon name={item.icon} />
      </span>
      <span className="min-w-0 flex-1 truncate text-start text-label-lg">
        {item.label}
      </span>
      {typeof badge === "number" && badge > 0 && (
        <span className="inline-flex shrink-0 items-center justify-center rounded-full bg-action-primary px-2 py-px text-label-sm text-action-on-primary">
          {badge}
        </span>
      )}
      {active && (
        <span className="absolute start-0 top-3 h-6 w-[3px] rounded-sm bg-action-primary" />
      )}
    </Link>
  );
}

function MerchantSidebarContent({
  collapsed,
  isLocked,
  onToggleCollapse,
  onNavigate,
  onRequestLogout,
}: {
  collapsed: boolean;
  isLocked: boolean;
  onToggleCollapse: () => void;
  onNavigate?: () => void;
  onRequestLogout: () => void;
}) {
  const pathname = usePathname();
  const counts = useMerchantShellCounts(!isLocked);

  const unreadNotifications = useUnreadNotificationsCount();

  const badgeMap: Partial<Record<MerchantBadgeKey, number>> = {
    myProducts: counts?.needsConfirmation,
    opportunities: counts?.newOpportunities,
    notifications: unreadNotifications,
  };

  return (
    <>
      {collapsed ? (
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label="توسيع القائمة الجانبية"
          title="توسيع القائمة الجانبية"
          className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-inverse-muted transition-colors hover:bg-surface-header-control hover:text-text-inverse"
        >
          <MenuIcon />
        </button>
      ) : (
        <div className="flex w-full shrink-0 items-center justify-between">
          <Link
            href="/merchant"
            onClick={onNavigate}
            className="shrink-0 rounded-md"
          >
            <Image
              src="/images/mawjood-logo.png"
              alt="موجود"
              width={130}
              height={50}
              className="h-[50px] w-[130px] object-contain"
              priority
            />
          </Link>
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="طي القائمة الجانبية"
            title="طي القائمة الجانبية"
            className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-inverse-muted transition-colors hover:bg-surface-header-control hover:text-text-inverse"
          >
            <PanelIcon />
          </button>
        </div>
      )}

      <div className="h-4 w-2 shrink-0" />

      <nav className="flex w-full flex-col gap-1">
        {merchantPrimaryNav.map((item) => {
          const itemLocked = isLocked && LOCKED_PRIMARY_HREFS.has(item.href);
          return (
            <MerchantNavLink
              key={item.href}
              item={item}
              active={!itemLocked && isRouteActive(pathname, item.href)}
              collapsed={collapsed}
              locked={itemLocked}
              badge={
                !itemLocked && item.badgeKey
                  ? badgeMap[item.badgeKey]
                  : undefined
              }
              onNavigate={onNavigate}
            />
          );
        })}
      </nav>

      <div className="flex-1" />

      <div className="h-px w-full shrink-0 bg-border-default" />
      <div className="h-1 w-2 shrink-0" />

      <nav className="flex w-full flex-col gap-1">
        {merchantBottomNav.map((item) => (
          <MerchantNavLink
            key={item.href}
            item={item}
            active={isRouteActive(pathname, item.href)}
            collapsed={collapsed}
            badge={item.badgeKey ? badgeMap[item.badgeKey] : undefined}
            onNavigate={onNavigate}
          />
        ))}

        {collapsed ? (
          <button
            type="button"
            onClick={() => {
              onNavigate?.();
              onRequestLogout();
            }}
            aria-label="تسجيل الخروج"
            title="تسجيل الخروج"
            className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-inverse-muted transition-colors hover:bg-surface-header-control/60 hover:text-text-inverse"
          >
            <LogoutIcon />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              onNavigate?.();
              onRequestLogout();
            }}
            className="flex h-12 w-full shrink-0 cursor-pointer items-center gap-3 rounded-md ps-[14px] pe-3 text-text-inverse-muted transition-colors hover:bg-surface-header-control/60 hover:text-text-inverse"
          >
            <span className="inline-flex size-5 shrink-0 items-center justify-center">
              <LogoutIcon />
            </span>
            <span className="flex-1 text-start text-label-lg">
              تسجيل الخروج
            </span>
          </button>
        )}
      </nav>
    </>
  );
}

export function MerchantSidebar({
  isLocked = false,
}: {
  isLocked?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const isMocked = isDevMockMode(searchParams);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const [tabletOverlayOpen, setTabletOverlayOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const drawerRef = useRef<HTMLElement>(null);

  const openLogoutConfirm = useCallback(() => {
    setLogoutConfirmOpen(true);
  }, []);

  const closeTabletOverlay = useCallback(() => {
    setTabletOverlayOpen(false);
  }, []);

  useOverlayDialog({
    isOpen: tabletOverlayOpen,
    onClose: closeTabletOverlay,
    containerRef: drawerRef,
  });

  useEffect(() => {
    if (!tabletOverlayOpen) return;
    const mq = window.matchMedia("(min-width: 768px) and (max-width: 1279px)");
    const handleChange = () => {
      if (!mq.matches) {
        setTabletOverlayOpen(false);
      }
    };
    mq.addEventListener("change", handleChange);
    return () => mq.removeEventListener("change", handleChange);
  }, [tabletOverlayOpen]);

  return (
    <>
      {/* Tablet collapsed icon rail (768px - 1279px) */}
      <aside
        aria-label="القائمة الجانبية للتاجر"
        className="sticky top-0 hidden h-screen w-[72px] shrink-0 flex-col items-center gap-1 border-e border-border-subtle bg-background-header px-3 pt-4 pb-6 md:flex xl:hidden"
      >
        <MerchantSidebarContent
          collapsed
          isLocked={isLocked}
          onToggleCollapse={() => setTabletOverlayOpen(true)}
          onRequestLogout={openLogoutConfirm}
        />
      </aside>

      {/* Tablet expanded overlay drawer */}
      {tabletOverlayOpen && (
        <div className="fixed inset-0 z-50 hidden md:block xl:hidden">
          <div
            aria-hidden="true"
            onClick={closeTabletOverlay}
            className="fixed inset-0 bg-background-overlay"
          />
          <aside
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="القائمة الجانبية للتاجر"
            tabIndex={-1}
            className="fixed inset-y-0 start-0 flex h-full w-[256px] flex-col items-stretch gap-1 border-e border-border-subtle bg-background-header px-4 pt-4 pb-6 shadow-xl outline-none"
          >
            <MerchantSidebarContent
              collapsed={false}
              isLocked={isLocked}
              onToggleCollapse={closeTabletOverlay}
              onNavigate={closeTabletOverlay}
              onRequestLogout={openLogoutConfirm}
            />
          </aside>
        </div>
      )}

      {/* Desktop full/collapsible sidebar (>= 1280px) */}
      <aside
        aria-label="القائمة الجانبية للتاجر"
        className={`sticky top-0 hidden h-screen shrink-0 flex-col gap-1 border-e border-border-subtle bg-background-header pt-4 pb-6 transition-[width] duration-200 xl:flex ${
          desktopCollapsed
            ? "w-[72px] items-center px-3"
            : "w-[256px] items-stretch px-4"
        }`}
      >
        <MerchantSidebarContent
          collapsed={desktopCollapsed}
          isLocked={isLocked}
          onToggleCollapse={() => setDesktopCollapsed((prev) => !prev)}
          onRequestLogout={openLogoutConfirm}
        />
      </aside>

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
