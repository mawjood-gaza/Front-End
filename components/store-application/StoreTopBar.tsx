"use client";

import { useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { STORE_DRAFT_STORAGE_KEY } from "@/components/store-application/types";

export function StoreTopBar({
  hasUnsavedData = false,
}: {
  hasUnsavedData?: boolean;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function performLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Proceed to login even if backend logout fails
    } finally {
      try {
        localStorage.removeItem(STORE_DRAFT_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      queryClient.clear();
      router.replace("/login");
      router.refresh();
    }
  }

  function handleLogoutClick() {
    if (hasUnsavedData) {
      setConfirmOpen(true);
      return;
    }
    void performLogout();
  }

  return (
    <>
      <header className="flex h-[72px] w-full shrink-0 items-center justify-between border-b border-border-subtle bg-surface-default px-4 md:px-8">
        <span className="inline-flex rounded-md [[data-theme=light]_&]:bg-background-header [[data-theme=light]_&]:px-3 [[data-theme=light]_&]:py-1.5">
          <Image
            src="/images/mawjood-logo.png"
            alt="موجود"
            width={130}
            height={50}
            className="h-[42px] w-auto object-contain md:h-[50px]"
            priority
          />
        </span>

        <Button
          variant="text"
          onClick={handleLogoutClick}
          loading={loggingOut && !confirmOpen}
        >
          خروج
        </Button>
      </header>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => void performLogout()}
        title="تسجيل الخروج"
        description="عندك بيانات غير مرسلة في طلب المتجر. إذا خرجت بتنحذف المسودة من هذا الجهاز."
        confirmLabel="خروج"
        cancelLabel="البقاء"
        variant="destructive"
        loading={loggingOut}
      />
    </>
  );
}
