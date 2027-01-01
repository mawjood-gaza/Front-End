"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  BellIcon,
  DownIcon,
  LogoutIcon,
  SettingsIcon,
  StoreIcon,
} from "@/components/icons/MawjoodIcons";
import type { AreaDto } from "@/components/store-application/types";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { apiGet } from "@/lib/api/client";
import { logoutAndRedirect } from "@/lib/api/logout";
import { useMe } from "@/lib/hooks/useMe";
import { resolveImportStep } from "@/lib/merchant/importMock";
import { useMerchantShellCounts } from "@/lib/merchant/useMerchantOverview";
import { useStoreAccess } from "@/lib/merchant/useStoreAccess";
import { merchantShellMock } from "@/lib/mock/shell";
import { getRouteTitle, merchantAllRoutes } from "@/lib/nav";

export function MerchantHeader({
  isLocked = false,
}: {
  isLocked?: boolean;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { store, isMocked } = useStoreAccess();
  const { data: me } = useMe(!isMocked);
  const counts = useMerchantShellCounts(!isLocked);
  const hasUnreadNotifications = counts
    ? counts.unreadNotifications > 0
    : isMocked
      ? merchantShellMock.hasUnreadNotifications
      : false;
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const areasQuery = useQuery<AreaDto[]>({
    queryKey: ["public", "areas"],
    enabled: !isMocked,
    staleTime: 10 * 60 * 1000,
    queryFn: () => apiGet<AreaDto[]>("/areas"),
  });

  const importStep =
    pathname === "/merchant/import" ? resolveImportStep(searchParams) : "home";
  const title =
    importStep === "excel"
      ? "استيراد من ملف"
      : importStep === "video"
        ? "استيراد من فيديو"
        : getRouteTitle(pathname, merchantAllRoutes);
  const storeName = store?.name || me?.full_name || merchantShellMock.storeName;

  const rawStoreImg: unknown = store?.image_url;
  const rawAvatar: unknown = me?.avatar_url;
  const storeAvatar =
    typeof rawStoreImg === "string" && rawStoreImg.trim().length > 0
      ? rawStoreImg
      : typeof rawAvatar === "string" && rawAvatar.trim().length > 0
        ? rawAvatar
        : merchantShellMock.storeAvatar;

  const storeAreaId = store?.area_id;
  const storeArea = useMemo(() => {
    if (!storeAreaId) return merchantShellMock.area;
    const matched = (areasQuery.data ?? []).find((a) => a.id === storeAreaId);
    if (matched?.name_ar) return `${matched.name_ar}، غزة`;
    if (isMocked) return merchantShellMock.area;
    return merchantShellMock.area;
  }, [areasQuery.data, isMocked, storeAreaId]);

  useEffect(() => {
    if (!menuOpen) return;

    function handlePointerDown(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  return (
    <header className="flex h-[60px] w-full shrink-0 items-center gap-2 border-b border-border-subtle bg-background-primary ps-4 pe-3 md:h-[72px] md:ps-6 md:pe-4">
      {/* Mobile compact store avatar (start/right in RTL) */}
      <Link
        href={isLocked ? "/merchant/store-application/status" : "/merchant/store"}
        aria-label={storeName}
        className="shrink-0 md:hidden"
      >
        <Image
          src={storeAvatar}
          alt={storeName}
          width={36}
          height={36}
          className="size-9 rounded-sm object-cover"
        />
      </Link>

      <h1 className="min-w-0 flex-1 truncate text-start text-h2 text-text-primary">
        {title}
      </h1>

      <ThemeToggle />

      <Link
        href="/merchant/notifications"
        aria-label="الإشعارات"
        title="الإشعارات"
        className="relative inline-flex size-[44px] shrink-0 items-center justify-center rounded-md border border-border-default bg-surface-default text-text-primary transition-colors hover:bg-background-secondary"
      >
        <BellIcon />
        {hasUnreadNotifications && (
          <span className="absolute start-[10px] top-[8px] size-[9px] rounded-full bg-status-unavailable" />
        )}
      </Link>

      {/* Tablet & Desktop store identity + dropdown */}
      <div ref={menuRef} className="relative hidden shrink-0 md:block">
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          className="flex h-[52px] cursor-pointer items-center gap-[10px] rounded-md ps-1 pe-[10px] py-1 transition-colors hover:bg-surface-default"
        >
          <Image
            src={storeAvatar}
            alt={storeName}
            width={44}
            height={44}
            className="size-[44px] shrink-0 rounded-md object-cover"
          />
          <span className="flex flex-col items-start whitespace-nowrap text-start">
            <span className="text-label-lg text-text-primary">{storeName}</span>
            <span className="text-body-sm text-text-secondary">
              {storeArea}
            </span>
          </span>
          <DownIcon
            className={`size-[18px] shrink-0 text-text-primary transition-transform ${
              menuOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {menuOpen && (
          <div
            role="menu"
            aria-label="قائمة حساب التاجر"
            className="absolute end-0 top-full z-50 mt-2 w-56 rounded-md border border-border-default bg-surface-elevated p-1.5 shadow-lg"
          >
            <Link
              href={
                isLocked
                  ? "/merchant/store-application/status"
                  : "/merchant/store"
              }
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2.5 rounded-sm px-3 py-2 text-body text-text-primary transition-colors hover:bg-background-secondary"
            >
              <StoreIcon className="size-[18px] text-text-secondary" />
              <span>{isLocked ? "حالة طلب المتجر" : "ملف المتجر"}</span>
            </Link>
            <Link
              href="/merchant/settings"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2.5 rounded-sm px-3 py-2 text-body text-text-primary transition-colors hover:bg-background-secondary"
            >
              <SettingsIcon className="size-[18px] text-text-secondary" />
              <span>إعدادات الحساب</span>
            </Link>
            <div className="my-1 h-px bg-border-subtle" />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                void logoutAndRedirect(
                  (path) => router.replace(path),
                  () => queryClient.clear(),
                );
              }}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-sm px-3 py-2 text-body text-action-destructive transition-colors hover:bg-status-unavailable-surface"
            >
              <LogoutIcon className="size-[18px]" />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
