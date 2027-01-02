"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  BellIcon,
  MenuIcon,
  ShieldIcon,
} from "@/components/icons/MawjoodIcons";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { isDevMockEnabled } from "@/lib/admin/storeApplications";
import { adminShellMock } from "@/lib/mock/shell";
import { adminAllRoutes, getRouteTitle } from "@/lib/nav";

export function AdminHeader({ onOpenMenu }: { onOpenMenu: () => void }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isMock = isDevMockEnabled(searchParams.get("mock"));
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const title = getRouteTitle(pathname, adminAllRoutes);

  useEffect(() => {
    if (!notifOpen) return;

    function handlePointerDown(event: MouseEvent) {
      if (
        notifRef.current &&
        !notifRef.current.contains(event.target as Node)
      ) {
        setNotifOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setNotifOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [notifOpen]);

  return (
    <header className="flex h-[60px] w-full shrink-0 items-center gap-2 border-b border-border-subtle bg-background-primary ps-2 pe-4 md:h-16 md:ps-6 md:pe-4">
      <button
        type="button"
        onClick={onOpenMenu}
        aria-label="فتح القائمة الجانبية"
        title="القائمة"
        className="inline-flex size-[44px] shrink-0 cursor-pointer items-center justify-center rounded-md text-text-primary transition-colors hover:bg-surface-default md:hidden"
      >
        <MenuIcon />
      </button>

      <h1 className="min-w-0 flex-1 truncate text-start text-h3 text-text-primary md:text-h2">
        {title}
      </h1>

      <div className="hidden md:block">
        <ThemeToggle />
      </div>

      <div ref={notifRef} className="relative shrink-0">
        <button
          type="button"
          onClick={() => setNotifOpen((prev) => !prev)}
          aria-label="الإشعارات"
          aria-expanded={notifOpen}
          title="الإشعارات"
          className="relative inline-flex size-[44px] cursor-pointer items-center justify-center rounded-md border border-border-default bg-surface-default text-text-primary transition-colors hover:bg-background-secondary"
        >
          <BellIcon />
          {isMock && adminShellMock.hasUnreadNotifications && (
            <span className="absolute start-[10px] top-[8px] size-[9px] rounded-full bg-status-unavailable" />
          )}
        </button>

        {notifOpen && (
          <div className="absolute end-0 top-full z-50 mt-2 w-64 rounded-md border border-border-default bg-surface-elevated p-4 text-start shadow-lg">
            <p className="text-label text-text-primary">الإشعارات</p>
            <p className="mt-1 text-body-sm text-text-secondary">قريباً</p>
          </div>
        )}
      </div>

      <div className="hidden h-[44px] shrink-0 items-center gap-2 px-3 md:flex">
        <ShieldIcon className="size-5 shrink-0 text-text-link" />
        <span className="whitespace-nowrap text-label text-text-primary">
          {adminShellMock.adminName}
        </span>
      </div>
    </header>
  );
}
