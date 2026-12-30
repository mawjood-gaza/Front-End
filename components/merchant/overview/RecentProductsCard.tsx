"use client";

import Link from "next/link";
import { BoxIcon } from "@/components/icons/MawjoodIcons";
import { ProductThumb } from "@/components/merchant/overview/ProductThumb";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { DashboardOfferItem } from "@/lib/merchant/overviewMock";
import { getRecentOfferEventLabel } from "@/lib/merchant/useMerchantOverview";

type RecentProductsCardProps = {
  items: DashboardOfferItem[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
};

export function RecentProductsCard({
  items,
  isLoading,
  isError,
  onRetry,
}: RecentProductsCardProps) {
  return (
    <section
      aria-labelledby="recent-products-heading"
      className="flex w-full flex-col overflow-hidden rounded-md border border-border-subtle bg-surface-default"
    >
      <div className="flex min-h-[52px] items-center justify-between gap-2 ps-4 pe-1 py-1">
        <h2
          id="recent-products-heading"
          className="text-h3 text-text-primary"
        >
          منتجات محدثة مؤخراً
        </h2>
        <Link
          href="/merchant/products"
          className="inline-flex h-12 shrink-0 items-center justify-center rounded-md px-4 text-button text-text-link transition-colors hover:bg-surface-elevated"
        >
          كل المنتجات
        </Link>
      </div>

      {isLoading ? (
        <div className="flex flex-col">
          {[1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="flex items-center gap-3 border-t border-border-subtle px-4 py-3"
            >
              <Skeleton className="size-11 shrink-0 rounded-sm" />
              <Skeleton variant="text" className="flex-1" />
              <Skeleton variant="text" className="hidden w-32 sm:block" />
              <Skeleton variant="text" className="w-16" />
              <Skeleton className="h-6 w-20 rounded-sm" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="border-t border-border-subtle">
          <ErrorState
            title="ما تحمّلت المنتجات المحدثة"
            description="باقي الصفحة شغّالة عادي."
            actionLabel="إعادة المحاولة"
            onRetry={onRetry}
          />
        </div>
      ) : items.length === 0 ? (
        <div className="border-t border-border-subtle">
          <EmptyState
            icon={<BoxIcon className="size-6" />}
            title="ما في تحديثات منتجات مؤخراً"
            description="أي تعديل بالسعر أو تأكيد للتوفر بيظهر هون."
          />
        </div>
      ) : (
        <div className="flex flex-col">
          {items.map((item) => {
            const eventText = getRecentOfferEventLabel(item);
            const badgeVariant =
              item.availabilityStatus === "available"
                ? "available"
                : "unavailable";

            return (
              <div
                key={item.id}
                className="flex flex-col gap-2 border-t border-border-subtle px-4 py-3 sm:min-h-[64px] sm:flex-row sm:items-center sm:gap-4 sm:py-2"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <ProductThumb
                    src={item.imageUrl}
                    alt={item.name}
                    size="sm"
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <p
                      dir="auto"
                      className="truncate text-label-lg text-text-primary"
                    >
                      {item.name}
                    </p>
                    <p className="text-body-sm text-text-secondary sm:hidden">
                      {eventText}
                    </p>
                  </div>
                </div>

                <p className="hidden w-[180px] shrink-0 text-start text-body-sm text-text-secondary sm:block">
                  {eventText}
                </p>

                <div className="flex items-center justify-between gap-3 sm:contents">
                  <span className="inline-flex shrink-0 items-baseline justify-end gap-1 whitespace-nowrap sm:w-[88px]">
                    <span className="text-label-lg text-text-primary">
                      {item.priceNis}
                    </span>
                    <span className="text-body-sm text-text-secondary">
                      شيكل
                    </span>
                  </span>

                  <div className="flex shrink-0 justify-end sm:w-[104px]">
                    <StatusBadge variant={badgeVariant} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
