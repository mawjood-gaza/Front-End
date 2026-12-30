"use client";

import Link from "next/link";
import {
  AlertIcon,
  BellIcon,
  CheckCircleIcon,
  ClockSmallIcon,
  UploadIcon,
} from "@/components/icons/MawjoodIcons";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import type {
  DashboardUpdateItem,
  DashboardUpdateKind,
} from "@/lib/merchant/overviewMock";

function UpdateKindIcon({ kind }: { kind: DashboardUpdateKind }) {
  switch (kind) {
    case "approved":
      return (
        <CheckCircleIcon className="mt-0.5 size-5 shrink-0 text-status-available" />
      );
    case "clarification":
      return (
        <AlertIcon className="mt-0.5 size-5 shrink-0 text-status-outdated" />
      );
    case "import":
      return <UploadIcon className="mt-0.5 size-5 shrink-0 text-text-secondary" />;
    case "pending":
      return (
        <ClockSmallIcon className="mt-0.5 size-5 shrink-0 text-text-secondary" />
      );
    default:
      return <BellIcon className="mt-0.5 size-5 shrink-0 text-text-secondary" />;
  }
}

type RecentUpdatesCardProps = {
  items: DashboardUpdateItem[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
};

export function RecentUpdatesCard({
  items,
  isLoading,
  isError,
  onRetry,
}: RecentUpdatesCardProps) {
  return (
    <section
      aria-labelledby="recent-updates-heading"
      className="flex w-full flex-col overflow-hidden rounded-md border border-border-subtle bg-surface-default"
    >
      <div className="flex min-h-[52px] items-center justify-between gap-2 ps-4 pe-1 py-1">
        <h2 id="recent-updates-heading" className="text-h3 text-text-primary">
          آخر التحديثات
        </h2>
        <Link
          href="/merchant/notifications"
          className="inline-flex h-11 shrink-0 items-center justify-center rounded-md px-3 text-button text-text-link transition-colors hover:bg-surface-elevated"
        >
          عرض الكل
        </Link>
      </div>

      {isLoading ? (
        <div className="flex flex-col">
          {[1, 2, 3].map((row) => (
            <div
              key={row}
              className="flex items-start gap-3 border-t border-border-subtle px-4 py-3"
            >
              <Skeleton className="size-5 shrink-0 rounded-full" />
              <div className="flex flex-1 flex-col gap-1.5">
                <Skeleton variant="text" className="w-4/5" />
                <Skeleton variant="text" className="w-24" />
              </div>
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="border-t border-border-subtle">
          <ErrorState
            title="ما تحمّلت التحديثات"
            description="باقي الصفحة شغّالة عادي."
            actionLabel="إعادة المحاولة"
            onRetry={onRetry}
          />
        </div>
      ) : items.length === 0 ? (
        <div className="border-t border-border-subtle">
          <EmptyState
            icon={<BellIcon className="size-6" />}
            title="ما في تحديثات جديدة"
            description="أي قرار أو إشعار لمتجرك بيظهر هون."
          />
        </div>
      ) : (
        <div className="flex flex-col">
          {items.map((item) => {
            const content = (
              <div className="flex w-full items-start gap-3 border-t border-border-subtle px-4 py-2.5 text-start transition-colors hover:bg-surface-elevated/60">
                <UpdateKindIcon kind={item.kind} />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <p dir="auto" className="text-body text-text-primary">
                    {item.title}
                  </p>
                  <p className="text-body-sm text-text-secondary">
                    {item.timeLabel}
                  </p>
                </div>
              </div>
            );

            if (item.href) {
              return (
                <Link key={item.id} href={item.href} className="block w-full">
                  {content}
                </Link>
              );
            }

            return <div key={item.id}>{content}</div>;
          })}
        </div>
      )}
    </section>
  );
}
