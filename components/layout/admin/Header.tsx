"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BellIcon, ShieldIcon } from "@/components/icons/MawjoodIcons";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { adminShellMock } from "@/lib/mock/shell";
import { adminAllRoutes, getRouteTitle } from "@/lib/nav";

export function AdminHeader() {
  const pathname = usePathname();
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
    <header className="flex h-16 w-full shrink-0 items-center gap-2 border-b border-border-subtle bg-background-primary ps-6 pe-4">
      <h1 className="min-w-0 flex-1 truncate text-start text-h2 text-text-primary">
        {title}
      </h1>

      <ThemeToggle />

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
          {adminShellMock.hasUnreadNotifications && (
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

      <div className="flex h-[44px] shrink-0 items-center gap-2 px-3">
        <ShieldIcon className="size-5 shrink-0 text-text-link" />
        <span className="whitespace-nowrap text-label text-text-primary">
          {adminShellMock.adminName}
        </span>
      </div>
    </header>
  );
}
