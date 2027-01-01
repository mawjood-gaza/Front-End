"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import {
  setServiceUnavailable,
  useServerWaking,
  useServiceUnavailable,
} from "@/lib/api/wakeStore";

export function ServerWakeBanner() {
  const isWaking = useServerWaking();
  const isUnavailable = useServiceUnavailable();
  const queryClient = useQueryClient();

  if (isUnavailable && !isWaking) {
    return (
      <div
        role="alert"
        className="flex w-full flex-wrap items-center justify-center gap-3 border-b border-status-unavailable/30 bg-status-unavailable-surface px-4 py-2 text-body-sm text-status-unavailable"
      >
        <span>الخدمة غير متاحة حالياً، حاول مرة أخرى</span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            setServiceUnavailable(false);
            void queryClient.invalidateQueries();
          }}
        >
          إعادة المحاولة
        </Button>
      </div>
    );
  }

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
