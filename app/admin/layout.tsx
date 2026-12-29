import type { ReactNode } from "react";
import { AdminHeader } from "@/components/layout/admin/Header";
import { AdminSidebar } from "@/components/layout/admin/Sidebar";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen bg-background-primary text-text-primary">
      <AdminSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminHeader />
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
