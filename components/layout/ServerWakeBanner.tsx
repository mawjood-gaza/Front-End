"use client";

import { Spinner } from "@/components/ui/Spinner";
import { useServerWaking } from "@/lib/api/wakeStore";

export function ServerWakeBanner() {
  const isWaking = useServerWaking();

  if (!isWaking) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex w-full items-center justify-center gap-2 border-b border-border-subtle bg-status-info-surface px-4 py-2 text-body-sm text-status-info"
    >
      <Spinner size="sm" />
      <span>السيرفر عم يصحى، لحظة...</span>
    </div>
  );
}
