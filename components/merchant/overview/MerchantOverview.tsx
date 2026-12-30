"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { BoxIcon, WifiOffIcon } from "@/components/icons/MawjoodIcons";
import { NeedsConfirmationCard } from "@/components/merchant/overview/NeedsConfirmationCard";
import { OpportunitiesBlock } from "@/components/merchant/overview/OpportunitiesBlock";
import { RecentProductsCard } from "@/components/merchant/overview/RecentProductsCard";
import { RecentUpdatesCard } from "@/components/merchant/overview/RecentUpdatesCard";
import { ActiveClosureBanner } from "@/components/merchant/store/ActiveClosureBanner";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/Toast";
import {
  formatOpportunitiesPhrase,
  formatProductsNeedConfirmText,
} from "@/lib/format/date";
import {
  getDevMockStoreProfile,
  parseStoreMockFlags,
} from "@/lib/merchant/storeProfileMock";
import { useMerchantOverview } from "@/lib/merchant/useMerchantOverview";
import { useStoreAccess } from "@/lib/merchant/useStoreAccess";
import { pickActiveOrUpcomingClosure } from "@/lib/merchant/useStoreProfile";

function buildSummarySubtitle({
  isNewStore,
  needsConfirmation,
  newOpportunities,
}: {
  isNewStore: boolean;
  needsConfirmation: number;
  newOpportunities: number;
}): string {
  if (isNewStore) {
    return "متجرك معتمد. باقي تضيف أول منتج.";
  }

  const parts: string[] = [];
  if (needsConfirmation > 0) {
    parts.push(formatProductsNeedConfirmText(needsConfirmation));
  }
  if (newOpportunities > 0) {
    parts.push(formatOpportunitiesPhrase(newOpportunities));
  }

  if (parts.length === 2) {
    return `عندك ${parts[0]}، و${parts[1]}.`;
  }
  if (parts.length === 1) {
    return `عندك ${parts[0]}.`;
  }
  return "كل منتجاتك محدّثة وما في فرص جديدة حالياً.";
}

export function MerchantOverview() {
  const searchParams = useSearchParams();
  const storeMockFlags = parseStoreMockFlags(searchParams);
  const { store } = useStoreAccess();
  const toast = useToast();
  const overview = useMerchantOverview();

  const resolvedStoreName = overview.storeName || store?.name || "متجرك";
  const activeClosure = useMemo(() => {
    if (storeMockFlags.isMocked && storeMockFlags.scenario === "closed") {
      return getDevMockStoreProfile("closed").activeOrUpcomingClosure;
    }
    return pickActiveOrUpcomingClosure(store?.exceptional_closures);
  }, [store?.exceptional_closures, storeMockFlags.isMocked, storeMockFlags.scenario]);

  async function handleSavePrice(offerId: string, priceNis: number) {
    try {
      await overview.updatePrice({ offerId, priceNis });
      toast.success("تم حفظ السعر. وقت تأكيد التوفر ما تغيّر.");
    } catch (err) {
      toast.error("ما قدرنا نحفظ التغيير. القيمة القديمة لسه موجودة.");
      throw err;
    }
  }

  async function handleConfirmAvailability(
    offerId: string,
    availabilityStatus: "available" | "unavailable",
  ) {
    try {
      await overview.confirmAvailability({ offerId, availabilityStatus });
      if (availabilityStatus === "available") {
        toast.success("تم تأكيد التوفر. السعر ووقت تحديثه ما تغيّروا.");
      } else {
        toast.success("صار المنتج غير متوفر. بتقدر ترجّعه بأي وقت.");
      }
    } catch (err) {
      toast.error("ما قدرنا نحفظ التغيير. القيمة القديمة لسه موجودة.");
      throw err;
    }
  }

  return (
    <div className="flex w-full flex-col gap-5">
      {/* Header Row */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-h1 text-text-primary">
              أهلاً، {resolvedStoreName}
            </h1>
            <StatusBadge variant="available" label="متجر معتمد" />
          </div>
          {overview.isFullLoading ? (
            <Skeleton variant="text" className="mt-1 w-72 max-w-full" />
          ) : (
            <p className="text-body text-text-secondary">
              {buildSummarySubtitle({
                isNewStore: overview.isNewStore,
                needsConfirmation: overview.counts.needsConfirmation,
                newOpportunities: overview.counts.newOpportunities,
              })}
            </p>
          )}
        </div>

        <div className="flex w-full shrink-0 flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center">
          <Link
            href="/merchant/products/new"
            className="inline-flex h-12 w-full items-center justify-center rounded-md bg-action-primary px-4 text-button text-action-on-primary transition-colors hover:bg-action-primary-hover active:bg-action-primary-pressed sm:w-auto"
          >
            إضافة منتج
          </Link>
          <Link
            href="/merchant/import"
            className="inline-flex h-12 w-full items-center justify-center rounded-md border border-border-strong bg-transparent px-4 text-button text-text-primary transition-colors hover:bg-surface-elevated sm:w-auto"
          >
            استيراد المنتجات
          </Link>
        </div>
      </div>

      <ActiveClosureBanner
        closure={activeClosure}
        manageHref={`/merchant/store${storeMockFlags.querySuffix}`}
      />

      {/* Full Network/Offline Error (oNet) */}
      {overview.isFullOfflineError ? (
        <div className="rounded-md border border-border-subtle bg-surface-default py-10">
          <ErrorState
            icon={<WifiOffIcon className="size-6" />}
            title="ما في اتصال"
            description="افحص الإنترنت وجرّب مرة ثانية. ما ضاع شي من بياناتك."
            actionLabel="إعادة المحاولة"
            onRetry={overview.retryAll}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_328px]">
          {/* Primary Column (Start / Right in RTL) */}
          <div className="flex min-w-0 flex-col gap-5">
            {overview.isNewStore ? (
              <section
                aria-label="إضافة أول منتج"
                className="flex w-full flex-col items-center justify-center gap-3 rounded-md border border-border-subtle bg-surface-default px-6 py-14 text-center"
              >
                <div className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-surface-product text-text-primary">
                  <BoxIcon className="size-7" />
                </div>
                <h2 className="text-h2 text-text-primary">
                  متجرك معتمد. باقي تضيف أول منتج.
                </h2>
                <p className="max-w-md text-body text-text-secondary">
                  متجرك بيظهر للناس لما يكون عندك منتج واحد على الأقل بسعر
                  وتوفر.
                </p>
                <div className="mt-2 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
                  <Link
                    href="/merchant/products/new"
                    className="inline-flex h-12 w-full items-center justify-center rounded-md bg-action-primary px-4 text-button text-action-on-primary transition-colors hover:bg-action-primary-hover active:bg-action-primary-pressed sm:w-auto"
                  >
                    ضيف أول منتج
                  </Link>
                  <Link
                    href="/merchant/import"
                    className="inline-flex h-12 w-full items-center justify-center rounded-md border border-border-strong px-4 text-button text-text-primary transition-colors hover:bg-surface-elevated sm:w-auto"
                  >
                    استيراد من ملف أو فيديو
                  </Link>
                </div>
              </section>
            ) : (
              <>
                <NeedsConfirmationCard
                  items={overview.needsConfirmation.items}
                  totalCount={overview.counts.needsConfirmation}
                  isLoading={overview.needsConfirmation.isLoading}
                  isError={overview.needsConfirmation.isError}
                  onRetry={overview.needsConfirmation.retry}
                  justConfirmedIds={overview.justConfirmedIds}
                  savingPriceOfferId={overview.savingPriceOfferId}
                  confirmingOfferId={overview.confirmingOfferId}
                  onSavePrice={handleSavePrice}
                  onConfirmAvailability={handleConfirmAvailability}
                />
                <RecentProductsCard
                  items={overview.recentOffers.items}
                  isLoading={overview.recentOffers.isLoading}
                  isError={overview.recentOffers.isError}
                  onRetry={overview.recentOffers.retry}
                />
              </>
            )}
          </div>

          {/* Secondary Column (End / Left in RTL) */}
          <div className="flex min-w-0 flex-col gap-5">
            <OpportunitiesBlock
              items={overview.opportunities.items}
              totalCount={overview.counts.newOpportunities}
              isLoading={overview.opportunities.isLoading}
              isError={overview.opportunities.isError}
              onRetry={overview.opportunities.retry}
            />

            {(!overview.isNewStore ||
              overview.updates.items.length > 0 ||
              overview.updates.isLoading ||
              overview.updates.isError) && (
              <RecentUpdatesCard
                items={overview.updates.items}
                isLoading={overview.updates.isLoading}
                isError={overview.updates.isError}
                onRetry={overview.updates.retry}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
