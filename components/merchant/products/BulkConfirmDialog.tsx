"use client";

import { useEffect, useState } from "react";
import {
  CheckCircleIcon,
  ClockSmallIcon,
  InfoIcon,
} from "@/components/icons/MawjoodIcons";
import { ProductThumb } from "@/components/merchant/overview/ProductThumb";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Spinner } from "@/components/ui/Spinner";
import { ApiError } from "@/lib/api/client";
import { getItemErrorMessage } from "@/lib/api/errors";
import {
  formatArabicAgo,
  formatBulkConfirmTitle,
  formatBulkPartialTitle,
  formatBulkRunningTitle,
} from "@/lib/format/date";
import type {
  BulkConfirmAvailabilityResponseDto,
  MerchantOfferItem,
} from "@/lib/merchant/offers";

const ITEM_FAILED_TEXT = "ما تأكد. جرّب مرة ثانية.";
const NON_RETRYABLE_ERROR_CODES = new Set([
  "OFFER_HIDDEN_BY_ADMIN",
  "STORE_SUSPENDED",
  "STORE_NOT_APPROVED",
]);

type BulkPhase = "confirm" | "running" | "partial";

type FailedItemInfo = {
  reason: string;
  code?: string;
};

export type BulkConfirmDialogProps = {
  open: boolean;
  items: MerchantOfferItem[];
  onClose: () => void;
  onRunBulkConfirm: (args: {
    offerIds: string[];
    isRetry?: boolean;
  }) => Promise<BulkConfirmAvailabilityResponseDto>;
  onComplete: (confirmedCount: number) => void;
};

export function BulkConfirmDialog({
  open,
  items,
  onClose,
  onRunBulkConfirm,
  onComplete,
}: BulkConfirmDialogProps) {
  const [phase, setPhase] = useState<BulkPhase>("confirm");
  const [isRetrying, setIsRetrying] = useState(false);
  const [runItems, setRunItems] = useState<MerchantOfferItem[] | null>(null);
  const [succeededSet, setSucceededSet] = useState<Record<string, boolean>>({});
  /** Offer id to the reason and error code it failed with. */
  const [failedSet, setFailedSet] = useState<Record<string, FailedItemInfo>>(
    {},
  );
  const [activeRunningIds, setActiveRunningIds] = useState<
    Record<string, boolean>
  >({});

  const isRunning = phase === "running";
  const displayItems = runItems ?? items;

  useEffect(() => {
    if (!open || !isRunning) return;
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isRunning, open]);

  function resetAndClose() {
    if (isRunning) return;
    setPhase("confirm");
    setIsRetrying(false);
    setRunItems(null);
    setSucceededSet({});
    setFailedSet({});
    setActiveRunningIds({});
    onClose();
  }

  async function runBatch(targetIds: string[], retryMode: boolean) {
    const activeItems = runItems ?? items;
    if (!retryMode) {
      setRunItems(items);
    }

    setPhase("running");
    setIsRetrying(retryMode);

    const runningMap: Record<string, boolean> = {};
    for (const id of targetIds) {
      runningMap[id] = true;
    }
    setActiveRunningIds(runningMap);

    // On retry, keep any non-retryable failures that were not re-submitted.
    const keptNonRetryable: Record<string, FailedItemInfo> = {};
    if (retryMode) {
      for (const [id, info] of Object.entries(failedSet)) {
        if (!targetIds.includes(id)) {
          keptNonRetryable[id] = info;
        }
      }
      setFailedSet(keptNonRetryable);
    }

    try {
      const res = await onRunBulkConfirm({
        offerIds: targetIds,
        isRetry: retryMode,
      });

      const nextSucceeded: Record<string, boolean> = {
        ...(retryMode ? succeededSet : {}),
      };
      for (const id of res.succeeded) {
        nextSucceeded[id] = true;
      }

      const nextFailed: Record<string, FailedItemInfo> = {
        ...keptNonRetryable,
      };
      for (const f of res.failed) {
        if (!nextSucceeded[f.offer_id]) {
          nextFailed[f.offer_id] = {
            reason: getItemErrorMessage(f.error_code, ITEM_FAILED_TEXT),
            code: f.error_code,
          };
        }
      }

      setSucceededSet(nextSucceeded);
      setFailedSet(nextFailed);
      setActiveRunningIds({});

      const failedCount = Object.keys(nextFailed).length;
      if (failedCount === 0) {
        const completedCount = activeItems.length;
        setPhase("confirm");
        setIsRetrying(false);
        setRunItems(null);
        setSucceededSet({});
        setFailedSet({});
        onComplete(completedCount);
      } else {
        setPhase("partial");
      }
    } catch (err) {
      const reason = err instanceof ApiError ? err.message : ITEM_FAILED_TEXT;
      const code = err instanceof ApiError ? err.code : undefined;
      const nextFailed: Record<string, FailedItemInfo> = {
        ...keptNonRetryable,
      };
      for (const id of targetIds) {
        if (!succeededSet[id]) {
          nextFailed[id] = { reason, code };
        }
      }
      setFailedSet(nextFailed);
      setActiveRunningIds({});
      setPhase("partial");
    }
  }

  const succeededCount = Object.keys(succeededSet).length;
  const failedIds = Object.keys(failedSet);
  const retryableFailedIds = failedIds.filter((id) => {
    const code = failedSet[id]?.code;
    return !code || !NON_RETRYABLE_ERROR_CODES.has(code);
  });
  const hasRetryableFailures = retryableFailedIds.length > 0;
  const failedCount = failedIds.length;
  const retryingCount = Object.keys(activeRunningIds).length;

  let title = formatBulkConfirmTitle(displayItems.length);
  let description = "السعر ما بيتغيّر. بيتحدّث وقت آخر تأكيد بس.";

  if (phase === "running") {
    title = isRetrying
      ? retryingCount === 1
        ? "جارٍ تأكيد المنتج الباقي"
        : formatBulkRunningTitle(retryingCount)
      : formatBulkRunningTitle(displayItems.length);
    description = isRetrying
      ? "ما بنعيد تأكيد المنتجات اللي نجحت."
      : "خلّي الصفحة مفتوحة لحد ما يخلص.";
  } else if (phase === "partial") {
    title = formatBulkPartialTitle(succeededCount, failedCount);
    description = hasRetryableFailures
      ? "المنتجات اللي تأكدت انحفظت. جرّب الباقي مرة ثانية."
      : "المنتجات اللي تأكدت انحفظت. باقي المنتجات ما بنفع نعيد تأكيدها هلأ.";
  }

  return (
    <Dialog
      open={open}
      onClose={resetAndClose}
      title={title}
      description={description}
      maxWidthClassName="md:max-w-[440px]"
      actions={
        phase === "confirm" ? (
          <>
            <Button
              variant="primary"
              className="w-full md:w-auto md:flex-1"
              onClick={() =>
                void runBatch(
                  displayItems.map((i) => i.id),
                  false,
                )
              }
            >
              نعم، كلهم متوفرين
            </Button>
            <Button
              variant="outline"
              className="w-full md:w-auto md:flex-1"
              onClick={resetAndClose}
            >
              رجوع
            </Button>
          </>
        ) : phase === "partial" ? (
          <>
            {hasRetryableFailures && (
              <Button
                variant="primary"
                className="w-full md:w-auto md:flex-1"
                onClick={() => void runBatch(retryableFailedIds, true)}
              >
                إعادة المحاولة للباقي
              </Button>
            )}
            <Button
              variant={hasRetryableFailures ? "outline" : "primary"}
              className="w-full md:w-auto md:flex-1"
              onClick={resetAndClose}
            >
              إغلاق
            </Button>
          </>
        ) : null
      }
    >
      <div className="flex max-h-[300px] flex-col gap-2.5 overflow-y-auto py-1">
        {displayItems.map((item) => {
          const isSucceeded = Boolean(succeededSet[item.id]);
          const failReason = failedSet[item.id]?.reason;
          const isFailed = Boolean(failReason);
          const isItemRunning = Boolean(activeRunningIds[item.id]);
          const confirmAgeText =
            item.mockConfirmLabel ?? formatArabicAgo(item.lastConfirmedAt);

          return (
            <div
              key={item.id}
              className="flex items-center gap-3 rounded-md border border-border-subtle bg-background-secondary/40 px-3 py-2"
            >
              <ProductThumb src={item.imageUrl} alt={item.name} size="sm" />
              <div className="flex min-w-0 flex-1 flex-col text-start">
                <p dir="auto" className="truncate text-label text-text-primary">
                  {item.name}
                </p>
                <p className="text-body-sm text-text-secondary">
                  آخر تأكيد {confirmAgeText}
                </p>
                {isFailed && phase === "partial" && (
                  <p className="text-body-sm text-status-unavailable">
                    {failReason}
                  </p>
                )}
              </div>

              {phase !== "confirm" && (
                <div className="shrink-0">
                  {isSucceeded ? (
                    <span className="inline-flex items-center gap-1 rounded-sm bg-status-available-surface px-2 py-0.5 text-label-sm text-status-available">
                      <CheckCircleIcon className="size-3.5" />
                      <span>تم</span>
                    </span>
                  ) : isFailed ? (
                    <span className="inline-flex items-center gap-1 rounded-sm bg-status-unavailable-surface px-2 py-0.5 text-label-sm text-status-unavailable">
                      <InfoIcon className="size-3.5" />
                      <span>فشل</span>
                    </span>
                  ) : isItemRunning ? (
                    <span className="inline-flex items-center gap-1.5 text-body-sm text-text-secondary">
                      <Spinner size="sm" />
                      <span>جارٍ التأكيد</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-body-sm text-text-secondary">
                      <ClockSmallIcon className="size-3.5" />
                      <span>بالانتظار</span>
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Dialog>
  );
}
