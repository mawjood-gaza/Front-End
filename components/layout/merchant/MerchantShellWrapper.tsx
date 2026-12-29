"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ServerWakeBanner } from "@/components/layout/ServerWakeBanner";
import { MerchantHeader } from "@/components/layout/merchant/Header";
import { MerchantMobileNav } from "@/components/layout/merchant/MobileNav";
import { MerchantSidebar } from "@/components/layout/merchant/Sidebar";
import { Toaster } from "@/components/ui/Toast";

export function MerchantShellWrapper({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isApplicationFlow = pathname.startsWith("/merchant/store-application");

  if (isApplicationFlow) {
    return (
      <div className="flex min-h-screen w-full flex-col overflow-x-clip bg-background-primary text-text-primary">
        <ServerWakeBanner />
        {children}
        <Toaster />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full overflow-x-clip bg-background-primary text-text-primary">
      <MerchantSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <MerchantHeader />
        <ServerWakeBanner />
        <main className="min-w-0 flex-1 p-4 pb-24 md:p-6">{children}</main>
      </div>
      <MerchantMobileNav />
      <Toaster hasBottomNav />
    </div>
  );
}
