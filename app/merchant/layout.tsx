import type { ReactNode } from "react";
import { MerchantHeader } from "@/components/layout/merchant/Header";
import { MerchantSidebar } from "@/components/layout/merchant/Sidebar";

export default function MerchantLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-background-primary text-text-primary">
      <MerchantSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <MerchantHeader />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
