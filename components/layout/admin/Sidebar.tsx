"use client";

import { useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  LogoutIcon,
  MenuIcon,
  NavIcon,
  PanelIcon,
  ShieldIcon,
} from "@/components/icons/MawjoodIcons";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { logoutAndRedirect } from "@/lib/api/logout";
import {
  isDevMockEnabled,
  useAdminPendingStoreCount,
} from "@/lib/admin/storeApplications";
import { useOverlayDialog } from "@/lib/hooks/useOverlayDialog";
import { adminShellMock, type AdminBadgeKey } from "@/lib/mock/shell";
import { adminNavGroups, type NavItem } from "@/lib/nav";

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/admin") {
    return pathname === "/admin";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function AdminNavLink({
  item,
  active,
  collapsed,
  badge,
  onNavigate,
}: {
  item: NavItem<AdminBadgeKey>;
  active: boolean;
  collapsed: boolean;
  badge?: number;
  onNavigate?: () => void;
}) {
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
      className={`relative flex h-12 w-full shrink-0 items-center gap-2.5 rounded-md ps-3 pe-2.5 transition-colors ${
        active
          ? "bg-surface-header-control text-text-inverse"
          : "text-text-inverse-muted hover:bg-surface-header-control/60 hover:text-text-inverse"
      }`}
    >
      <span className={active ? "text-action-primary" : "text-current"}>
        <NavIcon name={item.icon} />
      </span>
      <span className="flex-1 whitespace-nowrap text-start text-label-lg">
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

function AdminSidebarContent({
  collapsed,
  onToggleCollapse,
  onNavigate,
  collapseIcon = "panel",
  showMobileFooter = false,
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onNavigate?: () => void;
  collapseIcon?: "panel" | "menu";
  showMobileFooter?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isMock = isDevMockEnabled(searchParams.get("mock"));
  const queryClient = useQueryClient();
  const pendingStoresCount = useAdminPendingStoreCount();

  const handleLogout = () => {
    onNavigate?.();
    void logoutAndRedirect(
      (path) => router.replace(path),
      () => queryClient.clear(),
      { isMocked: isMock },
    );
  };

  return (
    <>
      <div
        className={`flex h-16 w-full shrink-0 items-center ${
          collapsed ? "justify-center" : "justify-between"
        }`}
      >
        {collapsed ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="توسيع القائمة الجانبية"
            title="توسيع القائمة الجانبية"
            className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-md text-action-primary transition-colors hover:bg-surface-header-control"
          >
            <ShieldIcon className="size-[26px]" />
          </button>
        ) : (
          <>
            <Link href="/admin" onClick={onNavigate} className="shrink-0 rounded-md">
              <Image
                src="/images/mawjood-logo.png"
                alt="موجود"
                width={104}
                height={40}
                className="h-10 w-[104px] object-contain"
                priority
              />
            </Link>
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="طي القائمة الجانبية"
              title="طي القائمة الجانبية"
              className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-inverse-muted transition-colors hover:bg-surface-header-control hover:text-text-inverse"
            >
              {collapseIcon === "menu" ? <MenuIcon /> : <PanelIcon />}
            </button>
          </>
        )}
      </div>

      <nav
        className={`-mx-1 flex flex-1 flex-col gap-[2px] overflow-y-auto px-1 py-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden ${
          collapsed ? "items-center" : "items-stretch"
        }`}
      >
        {adminNavGroups.map((group, groupIndex) => (
          <div
            key={group.title ?? "primary"}
            className={`flex flex-col gap-[2px] ${
              collapsed ? "items-center" : "items-stretch"
            }`}
          >
            {collapsed && groupIndex > 0 && (
              <div className="my-1 h-px w-10 shrink-0 bg-border-subtle" />
            )}
            {!collapsed && group.title && (
              <div className="flex w-full items-center px-3 pt-3 pb-1">
                <span className="text-body-sm text-text-inverse-muted">
                  {group.title}
                </span>
              </div>
            )}
            {group.items.map((item) => {
              const badgeValue =
                item.badgeKey === "storeRequests"
                  ? isMock
                    ? adminShellMock.badges.storeRequests
                    : pendingStoresCount
                  : isMock && item.badgeKey
                    ? adminShellMock.badges[item.badgeKey]
                    : undefined;
              return (
                <AdminNavLink
                  key={item.href}
                  item={item}
                  active={isRouteActive(pathname, item.href)}
                  collapsed={collapsed}
                  badge={badgeValue}
                  onNavigate={onNavigate}
                />
              );
            })}
          </div>
        ))}
      </nav>

      <div className="mt-2 shrink-0 border-t border-border-subtle pt-2">
        {collapsed ? (
          <button
            type="button"
            onClick={handleLogout}
            aria-label="تسجيل الخروج"
            title="تسجيل الخروج"
            className="mx-auto flex size-12 cursor-pointer items-center justify-center rounded-md text-text-inverse-muted transition-colors hover:bg-surface-header-control/60 hover:text-text-inverse"
          >
            <LogoutIcon />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleLogout}
            className="flex h-12 w-full cursor-pointer items-center gap-2.5 rounded-md ps-3 pe-2.5 text-text-inverse-muted transition-colors hover:bg-surface-header-control/60 hover:text-text-inverse"
          >
            <span className="inline-flex size-5 shrink-0 items-center justify-center">
              <LogoutIcon />
            </span>
            <span className="flex-1 text-start text-label-lg">
              تسجيل الخروج
            </span>
          </button>
        )}
      </div>

      {showMobileFooter && (
        <div className="mt-2 flex shrink-0 items-center justify-between border-t border-border-subtle pt-3">
          <div className="flex items-center gap-2">
            <ShieldIcon className="size-5 shrink-0 text-action-primary" />
            <span className="text-label text-text-inverse">
              {adminShellMock.adminName}
            </span>
          </div>
          <ThemeToggle />
        </div>
      )}
    </>
  );
}

export function AdminSidebar({
  mobileOpen,
  onCloseMobile,
}: {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const [tabletOverlayOpen, setTabletOverlayOpen] = useState(false);
  const mobileDrawerRef = useRef<HTMLElement>(null);
  const tabletDrawerRef = useRef<HTMLElement>(null);

  const closeTabletOverlay = useCallback(() => {
    setTabletOverlayOpen(false);
  }, []);

  useOverlayDialog({
    isOpen: mobileOpen,
    onClose: onCloseMobile,
    containerRef: mobileDrawerRef,
  });

  useOverlayDialog({
    isOpen: tabletOverlayOpen,
    onClose: closeTabletOverlay,
    containerRef: tabletDrawerRef,
  });

  useEffect(() => {
    if (!mobileOpen) return;
    const mq = window.matchMedia("(max-width: 767px)");
    const handleChange = () => {
      if (!mq.matches) {
        onCloseMobile();
      }
    };
    mq.addEventListener("change", handleChange);
    return () => mq.removeEventListener("change", handleChange);
  }, [mobileOpen, onCloseMobile]);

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
      {/* Mobile overlay drawer (< 768px) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            aria-hidden="true"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-background-overlay"
          />
          <aside
            ref={mobileDrawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="القائمة الجانبية للإدارة"
            tabIndex={-1}
            className="fixed inset-y-0 start-0 flex h-full w-[256px] flex-col items-stretch border-e border-border-subtle bg-background-header px-3 pb-3 shadow-xl outline-none"
          >
            <AdminSidebarContent
              collapsed={false}
              onToggleCollapse={onCloseMobile}
              onNavigate={onCloseMobile}
              showMobileFooter
            />
          </aside>
        </div>
      )}

      {/* Tablet collapsed icon rail (768px - 1279px) */}
      <aside
        aria-label="القائمة الجانبية للإدارة"
        className="sticky top-0 hidden h-screen w-[72px] shrink-0 flex-col items-center border-e border-border-subtle bg-background-header px-3 pb-3 md:flex xl:hidden"
      >
        <AdminSidebarContent
          collapsed
          onToggleCollapse={() => setTabletOverlayOpen(true)}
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
            ref={tabletDrawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="القائمة الجانبية للإدارة"
            tabIndex={-1}
            className="fixed inset-y-0 start-0 flex h-full w-[256px] flex-col items-stretch border-e border-border-subtle bg-background-header px-3 pb-3 shadow-xl outline-none"
          >
            <AdminSidebarContent
              collapsed={false}
              onToggleCollapse={closeTabletOverlay}
              onNavigate={closeTabletOverlay}
            />
          </aside>
        </div>
      )}

      {/* Desktop full/collapsible sidebar (>= 1280px) */}
      <aside
        aria-label="القائمة الجانبية للإدارة"
        className={`sticky top-0 hidden h-screen shrink-0 flex-col border-e border-border-subtle bg-background-header px-3 pb-3 transition-[width] duration-200 xl:flex ${
          desktopCollapsed ? "w-[72px] items-center" : "w-[256px] items-stretch"
        }`}
      >
        <AdminSidebarContent
          collapsed={desktopCollapsed}
          onToggleCollapse={() => setDesktopCollapsed((prev) => !prev)}
        />
      </aside>
    </>
  );
}
