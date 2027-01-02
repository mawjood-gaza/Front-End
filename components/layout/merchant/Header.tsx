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
import { ConfirmDialog } from "@/components/ui/Dialog";
import { Skeleton } from "@/components/ui/Skeleton";
import { apiGet } from "@/lib/api/client";
import { logoutAndRedirect } from "@/lib/api/logout";
import { useMe } from "@/lib/hooks/useMe";
import { resolveImportStep } from "@/lib/merchant/importMock";
import { useUnreadNotificationsCount } from "@/lib/merchant/useNotifications";
import { useStoreAccess } from "@/lib/merchant/useStoreAccess";
import { merchantShellMock } from "@/lib/mock/shell";
import { getRouteTitle, merchantAllRoutes } from "@/lib/nav";

function getInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "م";
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`;
  }
  return Array.from(trimmed)[0] ?? "م";
}

function StoreAvatar({
  src,
  alt,
  size,
  roundedClassName,
}: {
  src: string | null;
  alt: string;
  size: number;
  roundedClassName: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src && failedSrc !== src);

  if (showImage && src) {
    return (
      <Image
        src={src}
        alt={alt}
        width={size}
        height={size}
        onError={() => setFailedSrc(src)}
        className={`shrink-0 object-cover ${roundedClassName}`}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <span
      aria-label={alt}
      className={`inline-flex shrink-0 items-center justify-center bg-surface-product text-label-lg text-text-primary ${roundedClassName}`}
      style={{ width: size, height: size }}
    >
      {getInitials(alt)}
    </span>
  );
}

export function MerchantHeader({
  isLocked = false,
}: {
  isLocked?: boolean;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { store, isLoading: storeLoading, isMocked } = useStoreAccess();
  const { data: me, isLoading: meLoading } = useMe(!isMocked);
  const unreadNotifications = useUnreadNotificationsCount({ poll: true }) ?? 0;
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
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

  const isIdentityLoading = !isMocked && (storeLoading || (meLoading && !store));
  const storeName = isMocked
    ? store?.name || merchantShellMock.storeName
    : store?.name || me?.full_name || "";

  const rawStoreImg: unknown = store?.image_url;
  const rawAvatar: unknown = me?.avatar_url;
  const storeAvatar =
    typeof rawStoreImg === "string" && rawStoreImg.trim().length > 0
      ? rawStoreImg.trim()
      : typeof rawAvatar === "string" && rawAvatar.trim().length > 0
        ? rawAvatar.trim()
        : isMocked
          ? merchantShellMock.storeAvatar
          : null;

  const storeAreaId = store?.area_id;
  const storeArea = useMemo(() => {
    if (isMocked) return merchantShellMock.area;
    if (!storeAreaId) return "";
    const matched = (areasQuery.data ?? []).find((a) => a.id === storeAreaId);
    if (matched?.name_ar) return `${matched.name_ar}، غزة`;
    return "";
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
      {isIdentityLoading ? (
        <Skeleton className="size-9 shrink-0 rounded-sm md:hidden" />
      ) : (
        <Link
          href={isLocked ? "/merchant/store-application/status" : "/merchant/store"}
          aria-label={storeName || "المتجر"}
          className="shrink-0 md:hidden"
        >
          <StoreAvatar
            src={storeAvatar}
            alt={storeName}
            size={36}
            roundedClassName="rounded-sm"
          />
        </Link>
      )}

      <h1 className="min-w-0 flex-1 truncate text-start text-h2 text-text-primary">
        {title}
      </h1>

      <ThemeToggle />

      <Link
        href="/merchant/notifications"
        aria-label={
          unreadNotifications > 0
            ? `الإشعارات، ${unreadNotifications} غير مقروء`
            : "الإشعارات"
        }
        title="الإشعارات"
        className="relative inline-flex size-[44px] shrink-0 items-center justify-center rounded-md border border-border-default bg-surface-default text-text-primary transition-colors hover:bg-background-secondary"
      >
        <BellIcon />
        {unreadNotifications > 0 && (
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
          {isIdentityLoading ? (
            <>
              <Skeleton className="size-[44px] shrink-0 rounded-md" />
              <span className="flex flex-col items-start gap-1.5">
                <Skeleton className="h-4 w-24 rounded-sm" />
                <Skeleton className="h-3 w-16 rounded-sm" />
              </span>
            </>
          ) : (
            <>
              <StoreAvatar
                src={storeAvatar}
                alt={storeName}
                size={44}
                roundedClassName="rounded-md"
              />
              <span className="flex flex-col items-start whitespace-nowrap text-start">
                <span className="text-label-lg text-text-primary">
                  {storeName}
                </span>
                {storeArea && (
                  <span className="text-body-sm text-text-secondary">
                    {storeArea}
                  </span>
                )}
              </span>
            </>
          )}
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
              href="/merchant/account"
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
                setLogoutConfirmOpen(true);
              }}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-sm px-3 py-2 text-body text-action-destructive transition-colors hover:bg-status-unavailable-surface"
            >
              <LogoutIcon className="size-[18px]" />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        )}
      </div>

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
    </header>
  );
}
