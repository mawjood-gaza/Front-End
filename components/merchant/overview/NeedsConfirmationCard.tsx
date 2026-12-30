"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  CheckCircleIcon,
  CheckIcon,
  EditIcon,
  MoreHorizontalIcon,
} from "@/components/icons/MawjoodIcons";
import { ProductThumb } from "@/components/merchant/overview/ProductThumb";
import { OfferPriceInlineEditor } from "@/components/merchant/products/OfferPriceInlineEditor";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { SpecLine } from "@/components/ui/SpecLine";
import { Spinner } from "@/components/ui/Spinner";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatArabicAgo } from "@/lib/format/date";
import {
  getOfferStatusVariant,
  type DashboardOfferItem,
} from "@/lib/merchant/overviewMock";

type NeedsConfirmationCardProps = {
  items: DashboardOfferItem[];
  totalCount: number;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  justConfirmedIds: Record<string, boolean>;
  savingPriceOfferId: string | null;
  confirmingOfferId: string | null;
  onSavePrice: (offerId: string, priceNis: number) => Promise<void>;
  onConfirmAvailability: (
    offerId: string,
    status: "available" | "unavailable",
  ) => Promise<void>;
};

export function NeedsConfirmationCard({
  items,
  totalCount,
  isLoading,
  isError,
  onRetry,
  justConfirmedIds,
  savingPriceOfferId,
  confirmingOfferId,
  onSavePrice,
  onConfirmAvailability,
}: NeedsConfirmationCardProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savedPriceIds, setSavedPriceIds] = useState<Record<string, boolean>>(
    {},
  );
  const [availFailIds, setAvailFailIds] = useState<Record<string, boolean>>({});
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openMenuId) return;
    function handleOutsideClick(event: MouseEvent) {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target as Node)
      ) {
        setOpenMenuId(null);
      }
    }
    function handleEsc(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenMenuId(null);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [openMenuId]);

  async function submitPrice(item: DashboardOfferItem, priceNis: number) {
    await onSavePrice(item.id, priceNis);
    setEditingId(null);
    setSavedPriceIds((prev) => ({ ...prev, [item.id]: true }));
    window.setTimeout(() => {
      setSavedPriceIds((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
    }, 2500);
  }

  async function triggerConfirm(
    offerId: string,
    status: "available" | "unavailable",
  ) {
    setAvailFailIds((prev) => {
      if (!prev[offerId]) return prev;
      const next = { ...prev };
      delete next[offerId];
      return next;
    });
    try {
      await onConfirmAvailability(offerId, status);
    } catch {
      setAvailFailIds((prev) => ({ ...prev, [offerId]: true }));
    }
  }

  return (
    <section
      aria-labelledby="needs-confirm-heading"
      className="flex w-full flex-col overflow-hidden rounded-md border border-border-subtle bg-surface-default"
    >
      <div className="flex min-h-[52px] items-center justify-between gap-2 ps-4 pe-1 py-1">
        <div className="flex items-center gap-2">
          <h2 id="needs-confirm-heading" className="text-h3 text-text-primary">
            منتجات بحاجة لتأكيد
          </h2>
          {!isLoading && !isError && totalCount > 0 && (
            <span className="text-label text-text-secondary">{totalCount}</span>
          )}
        </div>
        <Link
          href="/merchant/products?freshness=needs_confirmation"
          className="inline-flex h-12 shrink-0 items-center justify-center rounded-md px-4 text-button text-text-link transition-colors hover:bg-surface-elevated"
        >
          عرض الكل
        </Link>
      </div>

      {isLoading ? (
        <div className="flex flex-col">
          {[1, 2, 3].map((row) => (
            <div
              key={row}
              className="flex flex-col gap-3 border-t border-border-subtle p-4 lg:flex-row lg:items-center lg:gap-4"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <Skeleton className="size-16 shrink-0 rounded-sm" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton variant="text" className="w-40" />
                  <Skeleton variant="text" className="w-24" />
                  <Skeleton variant="text" className="w-32" />
                </div>
              </div>
              <Skeleton className="h-10 w-28" />
              <Skeleton className="h-11 w-full lg:w-44" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="border-t border-border-subtle">
          <ErrorState
            title="ما تحمّلت المنتجات بحاجة لتأكيد"
            description="باقي الصفحة شغّالة عادي."
            actionLabel="إعادة المحاولة"
            onRetry={onRetry}
          />
        </div>
      ) : items.length === 0 ? (
        <div className="border-t border-border-subtle">
          <EmptyState
            icon={<CheckCircleIcon className="size-6" />}
            title="ما في منتجات بحاجة لتأكيد"
            description="بنذكّرك لما يصير عمر آخر تأكيد أكثر من 3 أيام."
          />
        </div>
      ) : (
        <div className="flex flex-col">
          {items.map((item) => {
            const isEditing = editingId === item.id;
            const isSavingPrice = savingPriceOfferId === item.id;
            const isConfirming = confirmingOfferId === item.id;
            const isJustConfirmed = Boolean(justConfirmedIds[item.id]);
            const isJustSavedPrice = Boolean(savedPriceIds[item.id]);
            const hasAvailFailed = Boolean(availFailIds[item.id]);
            const statusVariant = isJustConfirmed
              ? "available"
              : getOfferStatusVariant(item);
            const confirmAgeText = isJustConfirmed
              ? "الآن"
              : (item.mockConfirmLabel ??
                `تأكّد ${formatArabicAgo(item.lastConfirmedAt)}`);
            const priceAgeText =
              item.mockPriceLabel ??
              (item.priceUpdatedAt
                ? `السعر ${formatArabicAgo(item.priceUpdatedAt)}`
                : "السعر الحالي");

            return (
              <div
                key={item.id}
                className="flex flex-col gap-3 border-t border-border-subtle p-4 lg:flex-row lg:items-center lg:gap-4"
              >
                {/* Product Info */}
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <ProductThumb
                    src={item.imageUrl}
                    alt={item.name}
                    size="lg"
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-1 text-start">
                    <p
                      dir="auto"
                      className="truncate text-label-lg text-text-primary"
                    >
                      {item.name}
                    </p>
                    {item.specLine && (
                      <SpecLine
                        text={item.specLine}
                        className="truncate text-body-sm text-text-secondary"
                      />
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge variant={statusVariant} />
                      <span className="text-body-sm text-text-secondary">
                        {confirmAgeText}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Price Cell (normal / inline edit) */}
                <div className="w-full shrink-0 lg:w-[210px]">
                  {isEditing ? (
                    <OfferPriceInlineEditor
                      initialPrice={item.priceNis}
                      productName={item.name}
                      isSaving={isSavingPrice}
                      onSave={(priceNis) => submitPrice(item, priceNis)}
                      onCancel={() => setEditingId(null)}
                    />
                  ) : (
                    <div className="flex items-center justify-between gap-2 rounded-md border border-border-subtle bg-background-secondary/40 px-3 py-2 lg:justify-end lg:border-0 lg:bg-transparent lg:p-0">
                      <button
                        type="button"
                        onClick={() => setEditingId(item.id)}
                        disabled={isJustConfirmed}
                        className="flex min-w-0 cursor-pointer flex-col items-start rounded-sm text-start transition-colors hover:opacity-85 disabled:cursor-default lg:items-end lg:text-end"
                      >
                        <span className="inline-flex items-baseline gap-1 whitespace-nowrap">
                          <span className="text-label-lg text-text-primary">
                            {item.priceNis}
                          </span>
                          <span className="text-body-sm text-text-secondary">
                            شيكل
                          </span>
                        </span>
                        {isJustSavedPrice ? (
                          <span className="text-body-sm text-status-available">
                            تم حفظ السعر
                          </span>
                        ) : (
                          <span className="text-body-sm text-text-secondary">
                            {priceAgeText}
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(item.id)}
                        disabled={isJustConfirmed}
                        aria-label={`تعديل سعر ${item.name}`}
                        title="تعديل السعر"
                        className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-surface-elevated hover:text-text-primary disabled:pointer-events-none disabled:opacity-40"
                      >
                        <EditIcon className="size-[18px]" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Availability & More Actions */}
                <div className="flex w-full shrink-0 flex-col gap-1 lg:w-auto lg:items-end">
                  <div className="flex w-full items-center gap-1.5 lg:w-auto">
                    <button
                      type="button"
                      disabled={isConfirming || isJustConfirmed}
                      onClick={() => void triggerConfirm(item.id, "available")}
                      className={`flex h-12 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 text-label transition-colors disabled:cursor-default lg:h-11 lg:flex-initial lg:min-w-[144px] ${
                        isJustConfirmed
                          ? "bg-status-available-surface text-status-available"
                          : "bg-action-secondary text-text-primary hover:bg-border-default disabled:opacity-60"
                      }`}
                    >
                      {isConfirming ? (
                        <>
                          <Spinner size="sm" />
                          <span>جارٍ التحديث</span>
                        </>
                      ) : isJustConfirmed ? (
                        <>
                          <CheckCircleIcon className="size-[18px] shrink-0" />
                          <span>تأكّد التوفر الآن</span>
                        </>
                      ) : (
                        <>
                          <CheckIcon className="size-[18px] shrink-0" />
                          <span>تأكيد التوفر</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={isConfirming || isJustConfirmed}
                      onClick={() =>
                        void triggerConfirm(item.id, "unavailable")
                      }
                      className="flex h-12 shrink-0 cursor-pointer items-center justify-center rounded-md px-2.5 text-label text-text-secondary transition-colors hover:bg-surface-elevated hover:text-text-primary disabled:pointer-events-none disabled:opacity-40 lg:h-11"
                    >
                      غير متوفر
                    </button>

                    <div
                      ref={openMenuId === item.id ? menuContainerRef : undefined}
                      className="relative shrink-0"
                    >
                      <button
                        type="button"
                        aria-expanded={openMenuId === item.id}
                        aria-haspopup="menu"
                        aria-label={`خيارات إضافية لـ ${item.name}`}
                        onClick={() =>
                          setOpenMenuId((prev) =>
                            prev === item.id ? null : item.id,
                          )
                        }
                        className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-surface-elevated hover:text-text-primary"
                      >
                        <MoreHorizontalIcon className="size-5" />
                      </button>

                      {openMenuId === item.id && (
                        <div
                          role="menu"
                          className="absolute end-0 top-full z-20 mt-1 w-44 rounded-md border border-border-default bg-surface-elevated p-1 shadow-lg"
                        >
                          <Link
                            href="/merchant/products"
                            role="menuitem"
                            onClick={() => setOpenMenuId(null)}
                            className="flex h-10 w-full items-center rounded-sm px-3 text-body text-text-primary transition-colors hover:bg-background-secondary"
                          >
                            عرض في منتجاتي
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>

                  {hasAvailFailed && (
                    <p
                      role="alert"
                      className="text-body-sm text-status-unavailable"
                    >
                      ما تحدّث. حاول مرة ثانية
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
