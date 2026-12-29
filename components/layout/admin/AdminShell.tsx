"use client";

import { useCallback, useState, type ReactNode } from "react";
import { ServerWakeBanner } from "@/components/layout/ServerWakeBanner";
import { AdminHeader } from "@/components/layout/admin/Header";
import { AdminSidebar } from "@/components/layout/admin/Sidebar";
import { Toaster } from "@/components/ui/Toast";

export function AdminShell({ children }: { children: ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const openMenu = useCallback(() => setMobileMenuOpen(true), []);
  const closeMenu = useCallback(() => setMobileMenuOpen(false), []);

  return (
    <div className="flex min-h-screen w-full overflow-x-clip bg-background-primary text-text-primary">
      <AdminSidebar mobileOpen={mobileMenuOpen} onCloseMobile={closeMenu} />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminHeader onOpenMenu={openMenu} />
        <ServerWakeBanner />
        <main className="min-w-0 flex-1 p-4 md:p-6">{children}</main>
      </div>
      <Toaster />
    </div>
  );
}
