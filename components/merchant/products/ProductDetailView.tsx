"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import {
  AlertIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockSmallIcon,
  EditIcon,
} from "@/components/icons/MawjoodIcons";
import { ProductThumb } from "@/components/merchant/overview/ProductThumb";
import { OfferPriceInlineEditor } from "@/components/merchant/products/OfferPriceInlineEditor";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { SpecLine } from "@/components/ui/SpecLine";
import { Spinner } from "@/components/ui/Spinner";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/Toast";
import { ApiError } from "@/lib/api/client";
import { getSaveErrorMessage } from "@/lib/api/errors";
import {
  formatArabicAgo,
  formatArabicDateTime,
  formatOfferDecisionTime,
} from "@/lib/format/date";
import { isDevMockMode } from "@/lib/mock/guard";
import {
  getOfferStatusVariant,
  parseMockFailMode,
  useConfirmAvailability,
  useOfferAvailabilityHistory,
  useOfferDetail,
  useOfferPriceHistory,
  useUpdateOfferPrice,
  type MerchantOfferItem,
  type OfferHistoryTimelineItem,
} from "@/lib/merchant/offers";
import {
  createSpecialDetailMockOffer,
  parseProductsMockMode,
} from "@/lib/merchant/productsMock";

type DetailTab = "offer" | "price" | "availability";

function parseDetailTab(raw: string | null): DetailTab {
  if (raw === "price" || raw === "availability") return raw;
  return "offer";
}

function getAvailabilityStatusText(
  offer: MerchantOfferItem,
  isJustConfirmed: boolean,
): { label: string; className: string } {
  const variant = isJustConfirmed
    ? "available"
    : getOfferStatusVariant(offer);

  switch (variant) {
    case "available":
      return { label: "متوفر", className: "text-status-available" };
    case "outdated":
      return { label: "تأكيد قديم", className: "text-status-outdated" };
    case "unconfirmed":
      return { label: "غير مؤكد", className: "text-status-unconfirmed" };
    default:
      return { label: "غير متوفر", className: "text-status-unavailable" };
  }
}

export function ProductDetailView({ offerId }: { offerId: string }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();

  const hasAnyDevMock = isDevMockMode(searchParams);
  const mockMode =
    parseProductsMockMode(searchParams.get("mock")) ??
    (hasAnyDevMock ? "1" : null);
  const mockFail = parseMockFailMode(searchParams.get("mockFail"));
  const isMocked = Boolean(mockMode);
  const activeTab = parseDetailTab(searchParams.get("tab"));

  // Preserve list query params when navigating back
  const listQueryString = useMemo(() => {
    const next = new URLSearchParams(searchParams.toString());
    const tabParam = next.get("tab");
    if (tabParam === "price" || tabParam === "availability") {
      next.delete("tab");
    }
    return next.toString();
  }, [searchParams]);

  const backToListHref = listQueryString
    ? `/merchant/products?${listQueryString}`
    : "/merchant/products";

  const setTab = useCallback(
    (nextTab: DetailTab) => {
      const next = new URLSearchParams(searchParams.toString());
      if (nextTab === "offer") {
        next.delete("tab");
      } else {
        next.set("tab", nextTab);
      }
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  // Mock state for dev visual checks (?mock=1)
  const initialMockBundle = useMemo(
    () => (isMocked ? createSpecialDetailMockOffer(offerId) : null),
    [isMocked, offerId],
  );

  const [mockOfferOverride, setMockOfferOverride] =
    useState<MerchantOfferItem | null>(null);
  const [mockHistoryOverrides, setMockHistoryOverrides] = useState<
    OfferHistoryTimelineItem[] | null
  >(null);

  const [showActionsPanel, setShowActionsPanel] = useState(false);
  const [editingPrice, setEditingPrice] = useState(false);
  const [justSavedPrice, setJustSavedPrice] = useState(false);
  const [justConfirmed, setJustConfirmed] = useState(false);
  const [availFailed, setAvailFailed] = useState(false);

  const liveEnabled = !isMocked;

  const offerQuery = useOfferDetail(offerId, { enabled: liveEnabled });
  const priceHistoryQuery = useOfferPriceHistory(offerId, 25, liveEnabled);
  const availHistoryQuery = useOfferAvailabilityHistory(
    offerId,
    25,
    liveEnabled,
  );

  const currentMockOffer = mockOfferOverride ?? initialMockBundle?.offer ?? null;
  const currentMockHistory = useMemo(
    () => mockHistoryOverrides ?? initialMockBundle?.history ?? [],
    [initialMockBundle?.history, mockHistoryOverrides],
  );

  const priceMutation = useUpdateOfferPrice({
    isMocked,
    mockFail,
    onMockMutate: (_id, priceNis) => {
      const snapshot = {
        offer: currentMockOffer,
        history: currentMockHistory,
      };
      if (!currentMockOffer) return snapshot;
      const nowIso = new Date().toISOString();
      const entry: OfferHistoryTimelineItem = {
        id: `h-detail-p-${Date.now()}`,
        kind: "price",
        timestamp: nowIso,
        priceNis,
        previousPriceNis: currentMockOffer.priceNis,
        label: `السعر صار ${priceNis} شيكل`,
        sourceLabel: "تعديل من اللوحة",
        mockTimeLabel: "الآن",
        mockDateTimeLabel: "الآن",
      };
      setMockOfferOverride({
        ...currentMockOffer,
        priceNis,
        updatedAt: nowIso,
        priceUpdatedAt: nowIso,
        mockPriceLabel: "قبل قليل",
      });
      setMockHistoryOverrides([entry, ...currentMockHistory]);
      return snapshot;
    },
    onMockRollback: (snapshot) => {
      const snap = snapshot as {
        offer: MerchantOfferItem | null;
        history: OfferHistoryTimelineItem[];
      } | null;
      if (snap) {
        setMockOfferOverride(snap.offer);
        setMockHistoryOverrides(snap.history);
      }
    },
  });

  const confirmMutation = useConfirmAvailability({
    isMocked,
    mockFail,
    onMockMutate: (_id, availabilityStatus) => {
      const snapshot = {
        offer: currentMockOffer,
        history: currentMockHistory,
      };
      if (!currentMockOffer) return snapshot;
      const nowIso = new Date().toISOString();
      const entry: OfferHistoryTimelineItem = {
        id: `h-detail-a-${Date.now()}`,
        kind: "availability",
        timestamp: nowIso,
        availabilityStatus,
        label:
          availabilityStatus === "available"
            ? currentMockOffer.availabilityStatus === "unavailable"
              ? "رجع متوفر"
              : "تأكد التوفر"
            : "صار غير متوفر",
        sourceLabel: "من صفحة تفاصيل المنتج",
        mockTimeLabel: "الآن",
        mockDateTimeLabel: "الآن",
      };
      setMockOfferOverride({
        ...currentMockOffer,
        availabilityStatus,
        freshnessTier:
          availabilityStatus === "available"
            ? "fresh"
            : currentMockOffer.freshnessTier,
        lastConfirmedAt: nowIso,
        mockConfirmLabel: "الآن",
      });
      setMockHistoryOverrides([entry, ...currentMockHistory]);
      return snapshot;
    },
    onMockRollback: (snapshot) => {
      const snap = snapshot as {
        offer: MerchantOfferItem | null;
        history: OfferHistoryTimelineItem[];
      } | null;
      if (snap) {
        setMockOfferOverride(snap.offer);
        setMockHistoryOverrides(snap.history);
      }
    },
  });

  async function handleSavePrice(priceNis: number) {
    try {
      await priceMutation.mutateAsync({ offerId, priceNis });
      setEditingPrice(false);
      setJustSavedPrice(true);
      toast.success("تم حفظ السعر. وقت تأكيد التوفر ما تغيّر.");
    } catch (err) {
      toast.error(
        getSaveErrorMessage(err, "ما قدرنا نحفظ التغيير. القيمة القديمة لسه موجودة."),
      );
      throw err;
    }
  }

  async function handleConfirmAvailability(
    availabilityStatus: "available" | "unavailable",
  ) {
    setAvailFailed(false);
    try {
      await confirmMutation.mutateAsync({ offerId, availabilityStatus });
      if (availabilityStatus === "available") {
        setJustConfirmed(true);
        toast.success("تم تأكيد التوفر. السعر ووقت تحديثه ما تغيّروا.");
      } else {
        setJustConfirmed(false);
        toast.success("صار المنتج غير متوفر. بتقدر ترجّعه بأي وقت.");
      }
    } catch (err) {
      setAvailFailed(true);
      toast.error(
        getSaveErrorMessage(err, "ما قدرنا نحفظ التغيير. القيمة القديمة لسه موجودة."),
      );
    }
  }

  const offer = isMocked ? currentMockOffer : (offerQuery.data ?? null);
  const priceHistory = useMemo(
    () =>
      isMocked
        ? currentMockHistory.filter((item) => item.kind === "price")
        : (priceHistoryQuery.data?.items ?? []),
    [currentMockHistory, isMocked, priceHistoryQuery.data?.items],
  );
  const availHistory = useMemo(
    () =>
      isMocked
        ? currentMockHistory.filter((item) => item.kind === "availability")
        : (availHistoryQuery.data?.items ?? []),
    [availHistoryQuery.data?.items, currentMockHistory, isMocked],
  );

  const isLoading = isMocked ? false : offerQuery.isLoading;
  const isNotFound = isMocked
    ? !offer
    : offerQuery.error instanceof ApiError && offerQuery.error.status === 404;
  const isError = isMocked ? false : offerQuery.isError && !isNotFound;

  if (isLoading) {
    return (
      <div className="flex w-full flex-col gap-5">
        <Skeleton variant="text" className="w-28" />
        <Skeleton className="h-28 w-full rounded-md" />
        <Skeleton className="h-11 w-72" />
        <Skeleton className="h-56 w-full rounded-md" />
      </div>
    );
  }

  if (isNotFound) {
    return (
      <div className="flex w-full flex-col gap-4">
        <div className="rounded-md border border-border-subtle bg-surface-default py-12">
          <ErrorState
            preset="404"
            title="المنتج غير موجود"
            description="المنتج اللي فتحته مش موجود أو ما إلك صلاحية عليه."
            actionLabel="رجوع لمنتجاتي"
            actionHref={backToListHref}
          />
        </div>
      </div>
    );
  }

  if (isError || !offer) {
    return (
      <div className="flex w-full flex-col gap-4">
        <div className="rounded-md border border-border-subtle bg-surface-default py-12">
          <ErrorState
            title="ما تحمّلت تفاصيل المنتج"
            description="افحص الإنترنت وجرّب مرة ثانية."
            actionLabel="إعادة المحاولة"
            onRetry={() => void offerQuery.refetch()}
          />
        </div>
      </div>
    );
  }

  const isHiddenByAdmin = Boolean(offer.hiddenByAdmin);

  // Admin-hidden offer screen (pfHidden)
  if (isHiddenByAdmin) {
    const decisionTime =
      offer.mockDecisionTimeLabel ?? formatOfferDecisionTime(offer.updatedAt);

    return (
      <div className="flex w-full flex-col gap-4">
        <div>
          <Link
            href={backToListHref}
            className="inline-flex h-10 items-center text-button text-text-link hover:underline"
          >
            رجوع لمنتجاتي
          </Link>
        </div>

        <div
          role="alert"
          className="flex w-full items-start gap-3 rounded-md border border-status-unavailable/30 bg-status-unavailable-surface px-4 py-3 text-start"
        >
          <AlertIcon className="mt-0.5 size-5 shrink-0 text-status-unavailable" />
          <div className="min-w-0 flex-1">
            <p className="text-label text-status-unavailable">
              الإدارة أخفت هالعرض
            </p>
            <p className="mt-0.5 text-body-sm text-text-primary">
              الناس ما بتشوفه حالياً. باقي منتجاتك ظاهرة عادي.
            </p>
          </div>
        </div>

        <section className="flex w-full flex-col gap-5 rounded-md border border-border-default bg-surface-default p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <ProductThumb src={offer.imageUrl} alt={offer.name} size="lg" />
              <div className="flex min-w-0 flex-col items-start gap-1 text-start">
                <h1 dir="auto" className="text-h2 text-text-primary">
                  {offer.name}
                </h1>
                <SpecLine
                  text={`${offer.priceNis} شيكل${offer.specLine ? `، ${offer.specLine}` : ""}`}
                  className="text-body-sm text-text-secondary"
                />
              </div>
            </div>

            <div className="shrink-0">
              <StatusBadge variant="hidden" label="مخفي" />
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-border-subtle pt-4">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-body-sm text-text-secondary">
                سبب الإخفاء
              </span>
              <span className="text-label text-text-primary">
                {offer.hiddenReason || "مخفي من الإدارة للمراجعة."}
              </span>
            </div>

            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-body-sm text-text-secondary">
                وقت القرار
              </span>
              <span className="text-label text-text-primary">
                {decisionTime}
              </span>
            </div>
          </div>

          {/* 3-step timeline */}
          <ol className="flex flex-col gap-3 border-t border-border-subtle pt-4">
            <li className="flex items-center gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-status-available-surface text-status-available">
                <CheckCircleIcon className="size-4" />
              </span>
              <span className="text-body text-text-primary">
                وصلت بلاغات على العرض
              </span>
            </li>
            <li className="flex items-center gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-status-available-surface text-status-available">
                <CheckCircleIcon className="size-4" />
              </span>
              <span className="text-body text-text-primary">
                الإدارة أخفت العرض
              </span>
            </li>
            <li className="flex items-center gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-action-primary text-action-on-primary">
                <ClockSmallIcon className="size-3.5" />
              </span>
              <span className="text-label text-text-primary">
                بانتظار ردّك
              </span>
            </li>
          </ol>

          {editingPrice && (
            <div className="border-t border-border-subtle pt-4">
              <OfferPriceInlineEditor
                initialPrice={offer.priceNis}
                productName={offer.name}
                isSaving={priceMutation.isPending}
                onSave={handleSavePrice}
                onCancel={() => setEditingPrice(false)}
              />
            </div>
          )}

          <div className="flex flex-col-reverse gap-2.5 border-t border-border-subtle pt-4 sm:flex-row sm:items-center sm:justify-between">
            <Button
              variant="outline"
              onClick={() => setEditingPrice((prev) => !prev)}
            >
              تعديل السعر
            </Button>

            <Link
              href="/merchant/notifications"
              className="inline-flex h-12 items-center justify-center rounded-md bg-action-primary px-4 text-button text-action-on-primary transition-colors hover:bg-action-primary-hover active:bg-action-primary-pressed"
            >
              الرد على الإدارة
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const subMeta = [offer.specLine, offer.categoryName].filter(Boolean).join("، ");
  const statusVariant = justConfirmed
    ? "available"
    : getOfferStatusVariant(offer);
  const availStatusDisplay = getAvailabilityStatusText(offer, justConfirmed);
  const lastPriceAge = justSavedPrice
    ? "الآن"
    : offer.mockPriceLabel
      ? offer.mockPriceLabel.replace("السعر ", "")
      : offer.priceUpdatedAt
        ? formatArabicAgo(offer.priceUpdatedAt)
        : "غير مسجل";
  const lastConfirmAge = justConfirmed
    ? "الآن"
    : (offer.mockConfirmLabel ?? formatArabicAgo(offer.lastConfirmedAt));

  return (
    <div className="flex w-full flex-col gap-4">
      <div>
        <Link
          href={backToListHref}
          className="inline-flex h-10 items-center text-button text-text-link hover:underline"
        >
          رجوع لمنتجاتي
        </Link>
      </div>

      {/* Product Identity Card */}
      <section className="flex flex-col gap-4 rounded-md border border-border-default bg-surface-default p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <ProductThumb src={offer.imageUrl} alt={offer.name} size="lg" />
          <div className="flex min-w-0 flex-1 flex-col items-start gap-1 text-start">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 dir="auto" className="text-h2 text-text-primary">
                {offer.name}
              </h1>
              <StatusBadge variant={statusVariant} />
            </div>
            {subMeta && (
              <SpecLine
                text={subMeta}
                className="text-body-sm text-text-secondary"
              />
            )}
          </div>
        </div>

        <Link
          href={`/merchant/products/${offer.id}/edit${listQueryString ? `?${listQueryString}` : ""}`}
          className="inline-flex h-11 w-full shrink-0 items-center justify-center rounded-md border border-border-strong bg-transparent px-4 text-button text-text-primary transition-colors hover:bg-surface-elevated sm:w-auto"
        >
          تعديل المنتج
        </Link>
      </section>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="تفاصيل العرض وسجل التغييرات"
        className="scrollbar-none flex w-full items-center gap-1 overflow-x-auto border-b border-border-subtle"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "offer"}
          onClick={() => setTab("offer")}
          className={`relative inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 px-3.5 text-label whitespace-nowrap transition-colors ${
            activeTab === "offer"
              ? "text-text-primary"
              : "text-text-secondary hover:text-text-primary"
          }`}
        >
          <span>عرضي الحالي</span>
          {activeTab === "offer" && (
            <span className="absolute inset-x-0 bottom-0 h-0.5 bg-action-primary" />
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "price"}
          onClick={() => setTab("price")}
          className={`relative inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 px-3.5 text-label whitespace-nowrap transition-colors ${
            activeTab === "price"
              ? "text-text-primary"
              : "text-text-secondary hover:text-text-primary"
          }`}
        >
          <span>سجل السعر</span>
          {priceHistory.length > 0 && (
            <span className="text-text-secondary">{priceHistory.length}</span>
          )}
          {activeTab === "price" && (
            <span className="absolute inset-x-0 bottom-0 h-0.5 bg-action-primary" />
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "availability"}
          onClick={() => setTab("availability")}
          className={`relative inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 px-3.5 text-label whitespace-nowrap transition-colors ${
            activeTab === "availability"
              ? "text-text-primary"
              : "text-text-secondary hover:text-text-primary"
          }`}
        >
          <span>سجل التوفر</span>
          {availHistory.length > 0 && (
            <span className="text-text-secondary">{availHistory.length}</span>
          )}
          {activeTab === "availability" && (
            <span className="absolute inset-x-0 bottom-0 h-0.5 bg-action-primary" />
          )}
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === "offer" && (
        <section className="flex w-full flex-col gap-4 rounded-md border border-border-default bg-surface-default p-5">
          <dl className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-body-sm text-text-secondary">السعر الحالي</dt>
              <dd className="flex items-center gap-2">
                <span className="text-label-lg text-text-primary">
                  {offer.priceNis} شيكل
                </span>
                {justSavedPrice && (
                  <span className="text-body-sm text-status-available">
                    تم حفظ السعر
                  </span>
                )}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4">
              <dt className="text-body-sm text-text-secondary">
                آخر تعديل للسعر
              </dt>
              <dd className="text-label text-text-primary">{lastPriceAge}</dd>
            </div>

            <div className="flex items-center justify-between gap-4">
              <dt className="text-body-sm text-text-secondary">حالة التوفر</dt>
              <dd className={`text-label ${availStatusDisplay.className}`}>
                {availStatusDisplay.label}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-4">
              <dt className="text-body-sm text-text-secondary">
                آخر تأكيد للتوفر
              </dt>
              <dd className="text-label text-text-primary">{lastConfirmAge}</dd>
            </div>
          </dl>

          {!showActionsPanel ? (
            <div className="pt-1">
              <Button
                variant="primary"
                onClick={() => setShowActionsPanel(true)}
                className="w-full sm:w-auto"
              >
                تعديل السعر أو التوفر
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-4 border-t border-border-subtle pt-4">
              {/* Inline price section */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-label text-text-primary">تعديل السعر</span>
                  {!editingPrice && (
                    <button
                      type="button"
                      onClick={() => {
                        setJustSavedPrice(false);
                        setEditingPrice(true);
                      }}
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-label text-text-link hover:bg-surface-elevated"
                    >
                      <EditIcon className="size-4" />
                      <span>تغيير السعر</span>
                    </button>
                  )}
                </div>

                {editingPrice && (
                  <OfferPriceInlineEditor
                    initialPrice={offer.priceNis}
                    productName={offer.name}
                    isSaving={priceMutation.isPending}
                    onSave={handleSavePrice}
                    onCancel={() => setEditingPrice(false)}
                  />
                )}
              </div>

              {/* Availability buttons */}
              <div className="flex flex-col gap-2">
                <span className="text-label text-text-primary">
                  تأكيد التوفر
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={confirmMutation.isPending}
                    onClick={() => void handleConfirmAvailability("available")}
                    className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-md bg-action-primary px-4 text-button text-action-on-primary transition-colors hover:bg-action-primary-hover disabled:opacity-60 sm:flex-initial"
                  >
                    {confirmMutation.isPending ? (
                      <>
                        <Spinner size="sm" />
                        <span>جارٍ التحديث</span>
                      </>
                    ) : (
                      <>
                        <CheckIcon className="size-[18px]" />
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
                      disabled={confirmMutation.isPending}
                      onClick={() =>
                        void handleConfirmAvailability("unavailable")
                      }
                      className="inline-flex h-11 cursor-pointer items-center justify-center rounded-md border border-border-default px-4 text-label text-text-secondary transition-colors hover:bg-surface-elevated hover:text-text-primary disabled:opacity-40"
                    >
                      غير متوفر
                    </button>
                  )}
                </div>
                {availFailed && (
                  <p
                    role="alert"
                    className="text-body-sm text-status-unavailable"
                  >
                    ما تحدّث. حاول مرة ثانية
                  </p>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {activeTab === "price" && (
        <section className="rounded-md border border-border-default bg-surface-default p-5">
          {!isMocked && priceHistoryQuery.isLoading ? (
            <div className="flex flex-col gap-3">
              {[1, 2, 3].map((idx) => (
                <div key={idx} className="flex justify-between">
                  <Skeleton variant="text" className="w-40" />
                  <Skeleton variant="text" className="w-28" />
                </div>
              ))}
            </div>
          ) : !isMocked && priceHistoryQuery.isError ? (
            <ErrorState
              title="ما تحمّل سجل السعر"
              description="جرّب إعادة المحاولة."
              actionLabel="إعادة المحاولة"
              onRetry={() => void priceHistoryQuery.refetch()}
            />
          ) : priceHistory.length === 0 ? (
            <EmptyState
              title="لسا ما في سجل"
              description="أول تعديل رح يظهر هون."
            />
          ) : (
            <div className="flex flex-col">
              {priceHistory.map((entry) => {
                const dateLabel =
                  entry.mockDateTimeLabel ??
                  formatArabicDateTime(entry.timestamp);
                const subParts: string[] = [];
                if (entry.previousPriceNis !== undefined) {
                  subParts.push(`كان ${entry.previousPriceNis} شيكل`);
                }
                if (entry.sourceLabel) {
                  subParts.push(entry.sourceLabel);
                }

                return (
                  <div
                    key={entry.id}
                    className="flex flex-col gap-1 border-t border-border-subtle py-3.5 first:border-t-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="mt-2 size-2 shrink-0 rounded-full bg-action-primary" />
                      <div className="flex flex-col gap-0.5">
                        <p className="text-label text-text-primary">
                          {entry.label}
                        </p>
                        {subParts.length > 0 && (
                          <p className="text-body-sm text-text-secondary">
                            {subParts.join("، ")}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="text-body-sm text-text-secondary">
                      {dateLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {activeTab === "availability" && (
        <section className="rounded-md border border-border-default bg-surface-default p-5">
          {!isMocked && availHistoryQuery.isLoading ? (
            <div className="flex flex-col gap-3">
              {[1, 2, 3].map((idx) => (
                <div key={idx} className="flex justify-between">
                  <Skeleton variant="text" className="w-40" />
                  <Skeleton variant="text" className="w-28" />
                </div>
              ))}
            </div>
          ) : !isMocked && availHistoryQuery.isError ? (
            <ErrorState
              title="ما تحمّل سجل التوفر"
              description="جرّب إعادة المحاولة."
              actionLabel="إعادة المحاولة"
              onRetry={() => void availHistoryQuery.refetch()}
            />
          ) : availHistory.length === 0 ? (
            <EmptyState
              title="لسا ما في سجل"
              description="أول تعديل رح يظهر هون."
            />
          ) : (
            <div className="flex flex-col">
              {availHistory.map((entry) => {
                const dateLabel =
                  entry.mockDateTimeLabel ??
                  formatArabicDateTime(entry.timestamp);
                const dotColor =
                  entry.availabilityStatus === "available"
                    ? "bg-status-available"
                    : "bg-status-unavailable";

                return (
                  <div
                    key={entry.id}
                    className="flex flex-col gap-1 border-t border-border-subtle py-3.5 first:border-t-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-2.5">
                      <span
                        className={`mt-2 size-2 shrink-0 rounded-full ${dotColor}`}
                      />
                      <div className="flex flex-col gap-0.5">
                        <p className="text-label text-text-primary">
                          {entry.label}
                        </p>
                        {entry.sourceLabel && (
                          <p className="text-body-sm text-text-secondary">
                            {entry.sourceLabel}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="text-body-sm text-text-secondary">
                      {dateLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
