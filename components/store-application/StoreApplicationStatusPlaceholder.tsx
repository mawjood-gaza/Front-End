"use client";

import Link from "next/link";
import { StoreTopBar } from "@/components/store-application/StoreTopBar";

export function StoreApplicationStatusPlaceholder() {
  return (
    <div className="flex min-h-screen w-full flex-col bg-background-primary text-text-primary">
      <StoreTopBar />
      <main className="mx-auto flex w-full max-w-[640px] flex-1 flex-col px-4 py-8">
        <div className="flex flex-col items-center gap-3 rounded-md border border-border-subtle bg-surface-default px-6 py-10 text-center">
          <h1 className="text-h2 text-text-primary">حالة طلب المتجر</h1>
          <p className="text-body text-text-secondary">قريباً</p>
          <Link
            href="/merchant"
            className="mt-2 inline-flex h-12 items-center justify-center rounded-md border border-border-strong px-4 text-button text-text-primary transition-colors hover:bg-surface-elevated"
          >
            العودة إلى لوحة التاجر
          </Link>
        </div>
      </main>
    </div>
  );
}
