"use client";

import Link from "next/link";
import { useState } from "react";
import {
  CheckCircleIcon,
  CheckIcon,
  EditIcon,
} from "@/components/icons/MawjoodIcons";
import { ProductThumb } from "@/components/merchant/overview/ProductThumb";
import { OfferPriceInlineEditor } from "@/components/merchant/products/OfferPriceInlineEditor";
import { Drawer } from "@/components/ui/Drawer";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { SpecLine } from "@/components/ui/SpecLine";
import { Spinner } from "@/components/ui/Spinner";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatArabicAgo } from "@/lib/format/date";
import {
  getOfferStatusVariant,
  getPriceAgeText,
  type MerchantOfferItem,
  type OfferHistoryTimelineItem,
} from "@/lib/merchant/offers";

type ProductDetailDrawerProps = {
  open: boolean;
  onClose: () => void;
  offer: MerchantOfferItem | null;
  isLoading: boolean;
  historyItems: OfferHistoryTimelineItem[];
  historyHasMore: boolean;
  historyLoading: boolean;
  historyError: boolean;
  onRetryHistory: () => void;
  onLoadMoreHistory: () => void;
  isSavingPrice: boolean;
  isConfirming: boolean;
  isJustConfirmed: boolean;
  listQueryString?: string;
  hideEditAction?: boolean;
  onSavePrice: (offerId: string, priceNis: number) => Promise<void>;
  onConfirmAvailability: (
    offerId: string,
    status: "available" | "unavailable",
  ) => Promise<void>;
};

export function ProductDetailDrawer({
  open,
  onClose,
  offer,
  isLoading,
  historyItems,
  historyHasMore,
  historyLoading,
  historyError,
  onRetryHistory,
  onLoadMoreHistory,
  isSavingPrice,
  isConfirming,
  isJustConfirmed,
  listQueryString,
  hideEditAction = false,
  onSavePrice,
  onConfirmAvailability,
}: ProductDetailDrawerProps) {
  const [editingForOfferId, setEditingForOfferId] = useState<string | null>(
    null,
  );
  const [savedForOfferId, setSavedForOfferId] = useState<string | null>(null);
  const [availFailForOfferId, setAvailFailForOfferId] = useState<string | null>(
    null,
  );

  const offerId = offer?.id ?? null;
  const editingPrice = Boolean(open && offerId && editingForOfferId === offerId);
  const justSavedPrice = Boolean(open && offerId && savedForOfferId === offerId);
  const availFailed = Boolean(open && offerId && availFailForOfferId === offerId);

  const statusVariant = offer
    ? isJustConfirmed
      ? "available"
      : getOfferStatusVariant(offer)
    : "available";

  const lastConfirmedText = offer
    ? isJustConfirmed
      ? "آخر تأكيد الآن"
      : `آخر تأكيد ${offer.mockConfirmLabel ?? formatArabicAgo(offer.lastConfirmedAt)}`
    : "";

  const priceUpdatedText = offer
    ? justSavedPrice
      ? "آخر تحديث الآن"
      : offer.mockPriceLabel
        ? offer.mockPriceLabel.replace("السعر ", "آخر تحديث ")
        : offer.priceUpdatedAt
          ? `آخر تحديث ${formatArabicAgo(offer.priceUpdatedAt)}`
          : getPriceAgeText(offer)
    : "";

  async function handleSave(priceNis: number) {
    if (!offer) return;
    await onSavePrice(offer.id, priceNis);
    setEditingForOfferId(null);
    setSavedForOfferId(offer.id);
  }

  async function handleConfirm(status: "available" | "unavailable") {
    if (!offer) return;
    setAvailFailForOfferId(null);
    try {
      await onConfirmAvailability(offer.id, status);
    } catch {
      setAvailFailForOfferId(offer.id);
    }
  }

  const detailsHref = offer
    ? `/merchant/products/${offer.id}${listQueryString ? `?${listQueryString}` : ""}`
    : "/merchant/products";

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="تفاصيل المنتج"
      footer={
        offer ? (
          <div className="flex w-full gap-2">
            <Link
              href={detailsHref}
              onClick={onClose}
              className="inline-flex h-12 min-w-0 flex-1 items-center justify-center rounded-md bg-action-primary px-3 text-button text-action-on-primary transition-colors hover:bg-action-primary-hover"
            >
              عرض كل التفاصيل
            </Link>
            {!hideEditAction && (
              <Link
                href={`/merchant/products/${offer.id}/edit${listQueryString ? `?${listQueryString}` : ""}`}
                className="inline-flex h-12 min-w-0 flex-1 items-center justify-center rounded-md border border-border-strong bg-transparent px-3 text-button text-text-primary transition-colors hover:bg-surface-elevated"
              >
                تعديل المنتج
              </Link>
            )}
          </div>
        ) : undefined
      }
    >
      {isLoading || !offer ? (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <Skeleton className="size-16 shrink-0 rounded-sm" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton variant="text" className="w-40" />
              <Skeleton variant="text" className="w-24" />
            </div>
          </div>
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {/* Product identity */}
          <div className="flex items-start gap-3">
            <ProductThumb src={offer.imageUrl} alt={offer.name} size="lg" />
            <div className="flex min-w-0 flex-1 flex-col items-start gap-1 text-start">
              <h3
                dir="auto"
                className="w-full text-h3 text-text-primary"
              >
                {offer.name}
              </h3>
              {offer.specLine && (
                <SpecLine
                  text={offer.specLine}
                  className="w-full text-body-sm text-text-secondary"
                />
              )}
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                <StatusBadge variant={statusVariant} />
                {offer.categoryName && (
                  <span className="text-body-sm text-text-secondary">
                    {offer.categoryName}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Section: Availability */}
          <section className="flex flex-col gap-2.5 border-t border-border-subtle pt-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-label text-text-primary">التوفر</span>
              <span
                className={`text-body-sm ${
                  isJustConfirmed
                    ? "text-status-available"
                    : "text-text-secondary"
                }`}
              >
                {lastConfirmedText}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isConfirming || isJustConfirmed}
                onClick={() => void handleConfirm("available")}
                className={`flex h-11 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 text-label transition-colors disabled:cursor-default ${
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
                    <span>
                      {offer.availabilityStatus === "unavailable"
                        ? "رجّعه متوفر"
                        : "تأكيد التوفر"}
                    </span>
                  </>
                )}
              </button>

              {offer.availabilityStatus !== "unavailable" && (
                <button
                  type="button"
                  disabled={isConfirming || isJustConfirmed}
                  onClick={() => void handleConfirm("unavailable")}
                  className="flex h-11 shrink-0 cursor-pointer items-center justify-center rounded-md px-3 text-label text-text-secondary transition-colors hover:bg-surface-elevated hover:text-text-primary disabled:pointer-events-none disabled:opacity-40"
                >
                  غير متوفر
                </button>
              )}
            </div>

            {availFailed ? (
              <p role="alert" className="text-body-sm text-status-unavailable">
                ما تحدّث. حاول مرة ثانية
              </p>
            ) : (
              <p className="text-body-sm text-text-secondary">
                تأكيد التوفر ما بيغيّر السعر.
              </p>
            )}
          </section>

          {/* Section: Current Price */}
          <section className="flex flex-col gap-2.5 border-t border-border-subtle pt-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-label text-text-primary">السعر الحالي</span>
              <span
                className={`text-body-sm ${
                  justSavedPrice
                    ? "text-status-available"
                    : "text-text-secondary"
                }`}
              >
                {priceUpdatedText}
              </span>
            </div>

            {editingPrice ? (
              <OfferPriceInlineEditor
                initialPrice={offer.priceNis}
                productName={offer.name}
                isSaving={isSavingPrice}
                onSave={handleSave}
                onCancel={() => setEditingForOfferId(null)}
              />
            ) : (
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-col items-start gap-0.5">
                  <span className="inline-flex items-baseline gap-1.5">
                    <span className="text-label-lg text-text-primary">
                      {offer.priceNis}
                    </span>
                    <span className="text-body-sm text-text-secondary">
                      شيكل
                    </span>
                  </span>
                  {justSavedPrice && (
                    <span className="text-body-sm text-status-available">
                      تم حفظ السعر
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSavedForOfferId(null);
                    setEditingForOfferId(offer.id);
                  }}
                  aria-label="تعديل السعر"
                  title="تعديل السعر"
                  className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-surface-elevated hover:text-text-primary"
                >
                  <EditIcon className="size-[18px]" />
                </button>
              </div>
            )}
          </section>

          {/* Section: Specs */}
          {offer.specEntries.length > 0 && (
            <section className="flex flex-col gap-2 border-t border-border-subtle pt-4">
              <h4 className="text-label text-text-primary">المواصفات</h4>
              <dl className="flex flex-col">
                {offer.specEntries.map((spec) => (
                  <div
                    key={spec.label}
                    className="flex items-center justify-between gap-3 border-t border-border-subtle py-2.5 first:border-t-0"
                  >
                    <dt className="text-body-sm text-text-secondary">
                      {spec.label}
                    </dt>
                    <SpecLine
                      as="dd"
                      text={spec.value}
                      className="text-body text-text-primary"
                    />
                  </div>
                ))}
              </dl>
            </section>
          )}

          {/* Section: Price & Availability History */}
          <section className="flex flex-col gap-2 border-t border-border-subtle pt-4">
            <h4 className="text-label text-text-primary">سجل السعر والتوفر</h4>

            {historyLoading ? (
              <div className="flex flex-col gap-2.5 py-2">
                {[1, 2, 3].map((idx) => (
                  <div key={idx} className="flex items-center justify-between">
                    <Skeleton variant="text" className="w-32" />
                    <Skeleton variant="text" className="w-20" />
                  </div>
                ))}
              </div>
            ) : historyError ? (
              <ErrorState
                title="ما تحمّل السجل"
                description="جرّب إعادة التحميل."
                actionLabel="إعادة المحاولة"
                onRetry={onRetryHistory}
              />
            ) : historyItems.length === 0 ? (
              <p className="py-2 text-body-sm text-text-secondary">
                لسا ما في سجل تعديلات لهالمنتج.
              </p>
            ) : (
              <div className="flex flex-col">
                {historyItems.map((entry) => {
                  const timeLabel =
                    entry.mockTimeLabel ?? formatArabicAgo(entry.timestamp);
                  const dotClass =
                    entry.kind === "price"
                      ? "bg-action-primary"
                      : entry.availabilityStatus === "available"
                        ? "bg-status-available"
                        : "bg-status-unavailable";

                  return (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-3 border-t border-border-subtle py-2.5 first:border-t-0"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`size-2 shrink-0 rounded-full ${dotClass}`}
                        />
                        <span className="truncate text-body text-text-primary">
                          {entry.label}
                        </span>
                      </div>
                      <span className="shrink-0 text-body-sm text-text-secondary">
                        {timeLabel}
                      </span>
                    </div>
                  );
                })}

                {historyHasMore && (
                  <button
                    type="button"
                    onClick={onLoadMoreHistory}
                    className="mt-1 inline-flex h-10 cursor-pointer items-center justify-center rounded-md text-button text-text-link transition-colors hover:bg-surface-elevated"
                  >
                    عرض المزيد
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </Drawer>
  );
}
