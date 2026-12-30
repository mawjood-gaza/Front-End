"use client";

import Link from "next/link";
import {
  ClockSmallIcon,
  PinIcon,
  ReqIcon,
} from "@/components/icons/MawjoodIcons";
import { ProductThumb } from "@/components/merchant/overview/ProductThumb";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { SpecLine } from "@/components/ui/SpecLine";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  formatArabicDeadline,
  formatRequesterCountText,
} from "@/lib/format/date";
import type { DashboardOpportunityItem } from "@/lib/merchant/overviewMock";

type OpportunitiesBlockProps = {
  items: DashboardOpportunityItem[];
  totalCount: number;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
};

export function OpportunitiesBlock({
  items,
  totalCount,
  isLoading,
  isError,
  onRetry,
}: OpportunitiesBlockProps) {
  return (
    <section
      aria-labelledby="opportunities-heading"
      className="flex w-full flex-col gap-3"
    >
      <div className="flex min-h-[44px] items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 id="opportunities-heading" className="text-h3 text-text-primary">
            فرص توفير جديدة
          </h2>
          {!isLoading && !isError && totalCount > 0 && (
            <span className="text-label text-text-secondary">{totalCount}</span>
          )}
        </div>
        <Link
          href="/merchant/opportunities"
          className="inline-flex h-11 shrink-0 items-center justify-center rounded-md px-3 text-button text-text-link transition-colors hover:bg-surface-elevated"
        >
          كل الفرص
        </Link>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-3">
          {[1, 2].map((card) => (
            <div
              key={card}
              className="flex flex-col gap-3 rounded-md border border-border-default bg-surface-default p-4"
            >
              <div className="flex items-start gap-3">
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-6 w-16 rounded-sm" />
                  <Skeleton variant="text" className="w-40" />
                  <Skeleton variant="text" className="w-28" />
                </div>
                <Skeleton className="size-16 shrink-0 rounded-sm" />
              </div>
              <div className="flex justify-between gap-2">
                <Skeleton variant="text" className="w-24" />
                <Skeleton variant="text" className="w-24" />
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-border-subtle pt-3">
                <Skeleton variant="text" className="w-28" />
                <Skeleton className="h-11 w-28" />
              </div>
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-md border border-border-subtle bg-surface-default">
          <ErrorState
            title="ما تحمّلت الفرص"
            description="باقي الصفحة شغّالة عادي."
            actionLabel="إعادة المحاولة"
            onRetry={onRetry}
          />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-md border border-border-subtle bg-surface-default">
          <EmptyState
            icon={<ReqIcon className="size-6" />}
            title="ما في فرص جديدة"
            description="بنعلمك أول ما ينطلب منتج بفئتك ومنطقتك."
          />
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((opp) => {
            const deadlineLabel =
              opp.mockDeadlineLabel ||
              formatArabicDeadline(opp.deadlineIso) ||
              "غير محدد";

            return (
              <article
                key={opp.id}
                className="flex w-full flex-col gap-3 rounded-md border border-border-default bg-surface-default p-4"
              >
                <div className="flex items-start gap-3">
                  <div className="flex min-w-0 flex-1 flex-col items-start gap-1 text-start">
                    <StatusBadge variant="new" label="جديدة" />
                    <h3
                      dir="auto"
                      className="mt-0.5 w-full text-label-lg text-text-primary"
                    >
                      {opp.productName}
                    </h3>
                    {opp.specLine && (
                      <SpecLine
                        text={opp.specLine}
                        className="w-full text-start text-body-sm text-text-secondary"
                      />
                    )}
                  </div>
                  <ProductThumb
                    src={opp.imageUrl}
                    alt={opp.productName}
                    size="lg"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-body-sm text-text-secondary">
                  <span className="inline-flex items-center gap-1.5">
                    <PinIcon className="size-4 shrink-0" />
                    <span>{opp.areaName}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <ClockSmallIcon className="size-4 shrink-0" />
                    <span>أقرب انتهاء: {deadlineLabel}</span>
                  </span>
                </div>

                <div className="flex flex-col gap-3 border-t border-border-subtle pt-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-label text-text-primary">
                    {formatRequesterCountText(opp.requesterCount)}
                  </p>
                  <Link
                    href={`/merchant/opportunities/${opp.id}`}
                    className="inline-flex h-12 w-full shrink-0 items-center justify-center rounded-md border border-border-strong px-3.5 text-label text-text-primary transition-colors hover:bg-surface-elevated sm:h-11 sm:w-auto"
                  >
                    عرض التفاصيل
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
