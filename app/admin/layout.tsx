import { Suspense, type ReactNode } from "react";
import { AdminShell } from "@/components/layout/admin/AdminShell";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
