"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AuthAlert } from "@/components/auth/AuthAlert";
import { DownIcon, SearchIcon } from "@/components/icons/MawjoodIcons";
import {
  PriceAvailabilityStep,
  type PriceAvailabilityValue,
} from "@/components/merchant/add-product/PriceAvailabilityStep";
import {
  ProductReviewStep,
  type PublishFeedbackState,
} from "@/components/merchant/add-product/ProductReviewStep";
import {
  ProductWizardStepper,
  type ProductWizardStepNumber,
} from "@/components/merchant/add-product/ProductWizardStepper";
import { ProductThumb } from "@/components/merchant/overview/ProductThumb";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadErrorState } from "@/components/ui/LoadErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { SpecLine } from "@/components/ui/SpecLine";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TextField } from "@/components/ui/TextField";
import { useToast } from "@/components/ui/Toast";
import { formatCatalogMatchCountText } from "@/lib/format/date";
import type { CatalogProductItem } from "@/lib/merchant/addProductMock";
import { asNonEmptyString } from "@/lib/merchant/offers";
import {
  createClientIdempotencyKey,
  extractPublishErrorInfo,
  useCatalogCategoriesTree,
  useCatalogProductDetail,
  useCatalogSearch,
  useCreateMerchantOffer,
  useDebouncedValue,
  useMyCatalogOfferMap,
  usePopularCatalogProducts,
} from "@/lib/merchant/useAddProduct";
import { useStoreAccess } from "@/lib/merchant/useStoreAccess";
import { isDevMockMode } from "@/lib/mock/guard";

const emptySubscribe = () => () => {};

type CatalogDraftState = {
  step: ProductWizardStepNumber;
  subView: "search" | "specs";
  searchQuery: string;
  selectedProduct: CatalogProductItem | null;
  priceAvailability: PriceAvailabilityValue;
};

const INITIAL_CATALOG_DRAFT: CatalogDraftState = {
  step: 1,
  subView: "search",
  searchQuery: "",
  selectedProduct: null,
  priceAvailability: {
    priceText: "",
    availabilityStatus: "available",
  },
};

function readStoredCatalogDraft(): CatalogDraftState {
  if (typeof window === "undefined") return INITIAL_CATALOG_DRAFT;
  try {
    const raw = window.sessionStorage.getItem(CATALOG_DRAFT_STORAGE_KEY);
    if (!raw) return INITIAL_CATALOG_DRAFT;
    const parsed = JSON.parse(raw) as Partial<CatalogDraftState>;
    return {
      step: parsed.step === 2 || parsed.step === 3 ? parsed.step : 1,
      subView: parsed.subView === "specs" ? "specs" : "search",
      searchQuery: typeof parsed.searchQuery === "string" ? parsed.searchQuery : "",
      selectedProduct: parsed.selectedProduct ?? null,
      priceAvailability: {
        priceText:
          typeof parsed.priceAvailability?.priceText === "string"
            ? parsed.priceAvailability.priceText
            : "",
        availabilityStatus:
          parsed.priceAvailability?.availabilityStatus === "unavailable"
            ? "unavailable"
            : "available",
      },
    };
  } catch {
    return INITIAL_CATALOG_DRAFT;
  }
}

function clearStoredCatalogDraft() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(CATALOG_DRAFT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function CatalogProductRow({
  item,
  actionVariant = "outline",
  onSelect,
  querySuffix,
}: {
  item: CatalogProductItem;
  actionVariant?: "primary" | "outline";
  onSelect: (product: CatalogProductItem) => void;
  querySuffix: string;
}) {
  return (
    <div className="flex flex-col gap-3 p-4 transition-colors hover:bg-surface-elevated/30 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <ProductThumb src={item.imageUrl} alt={item.nameAr} size="sm" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="text-label text-text-primary">{item.nameAr}</p>
          {item.specLine && (
            <SpecLine
              text={item.specLine}
              className="truncate text-body-sm text-text-secondary"
            />
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-end gap-2.5">
        {item.existingOfferId ? (
          <>
            <StatusBadge variant="available" label="عندك بالقائمة" />
            <Link
              href={`/merchant/products/${item.existingOfferId}${querySuffix}`}
              className="inline-flex h-10 items-center justify-center rounded-md border border-border-strong px-3.5 text-button text-text-primary transition-colors hover:bg-surface-elevated"
            >
              فتح منتجك
            </Link>
          </>
        ) : (
          <Button
            type="button"
            variant={actionVariant}
            onClick={() => onSelect(item)}
            className="h-10 w-full px-4 sm:w-auto"
          >
            اختيار
          </Button>
        )}
      </div>
    </div>
  );
}

const CATALOG_DRAFT_STORAGE_KEY = "mawjood-catalog-offer-draft-v1";

export function CatalogProductFlow() {
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const searchParams = useSearchParams();
  const isDev = process.env.NODE_ENV !== "production";
  const isMocked = isDevMockMode(searchParams);
  const mockFailPublish =
    isDev && searchParams.get("mockFail") === "publish";
  const requestedCatalogId = searchParams.get("catalogId");

  const querySuffix = useMemo(() => {
    if (!isMocked) return "";
    return mockFailPublish ? "?mock=1&mockFail=publish" : "?mock=1";
  }, [isMocked, mockFailPublish]);

  const { store } = useStoreAccess();
  const storeName = store?.name ?? "متجرك";
  const primaryCategoryId = asNonEmptyString(store?.primary_category_id);

  const [draft, setDraft] = useState<CatalogDraftState>(() =>
    readStoredCatalogDraft(),
  );
  const [dismissedRequestedCatalog, setDismissedRequestedCatalog] =
    useState(false);
  const [createdOfferId, setCreatedOfferId] = useState<string | null>(null);
  const [publishFeedback, setPublishFeedback] =
    useState<PublishFeedbackState | null>(null);
  const [externalPriceError, setExternalPriceError] = useState<string>("");
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    createClientIdempotencyKey(),
  );

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!hydrated || createdOfferId) return;
    try {
      window.sessionStorage.setItem(
        CATALOG_DRAFT_STORAGE_KEY,
        JSON.stringify(draft),
      );
    } catch {
      // Ignore storage errors
    }
  }, [draft, hydrated, createdOfferId]);

  const categoriesQuery = useCatalogCategoriesTree(isMocked);
  const offerMapQuery = useMyCatalogOfferMap(isMocked);
  const categoryTree = categoriesQuery.data ?? [];
  const existingOfferMap = offerMapQuery.data ?? new Map<string, string>();

  const visibleSearchQuery = hydrated ? draft.searchQuery : "";
  const debouncedQuery = useDebouncedValue(visibleSearchQuery, 300);
  const hasSearchTerm = debouncedQuery.trim().length >= 2;

  const popularQuery = usePopularCatalogProducts({
    primaryCategoryId,
    isMocked,
    categoryTree,
    existingOfferMap,
  });

  const searchQuery = useCatalogSearch({
    query: debouncedQuery,
    isMocked,
    categoryTree,
    existingOfferMap,
  });

  const activeCatalogId =
    (!dismissedRequestedCatalog ? requestedCatalogId : null) ||
    draft.selectedProduct?.id ||
    null;

  const detailQuery = useCatalogProductDetail({
    productId:
      draft.subView === "specs" ||
      (Boolean(requestedCatalogId) && !dismissedRequestedCatalog)
        ? activeCatalogId
        : null,
    initialProduct: draft.selectedProduct,
    isMocked,
    categoryTree,
    existingOfferMap,
  });

  const resolvedProduct = detailQuery.data ?? draft.selectedProduct;
  const activeStep: ProductWizardStepNumber = hydrated ? draft.step : 1;
  const activeSubView: "search" | "specs" = !hydrated
    ? "search"
    : requestedCatalogId &&
        !dismissedRequestedCatalog &&
        draft.step === 1 &&
        resolvedProduct?.id === requestedCatalogId
      ? "specs"
      : draft.subView;
  const toast = useToast();
  const createOfferMutation = useCreateMerchantOffer({
    isMocked,
    mockFailPublish,
  });

  const customProductHref = useMemo(() => {
    const params = new URLSearchParams();
    const trimmed = draft.searchQuery.trim();
    if (trimmed) {
      params.set("name", trimmed);
    }
    if (isMocked) {
      params.set("mock", "1");
    }
    if (mockFailPublish) {
      params.set("mockFail", "publish");
    }
    const qs = params.toString();
    return `/merchant/products/new/custom${qs ? `?${qs}` : ""}`;
  }, [draft.searchQuery, isMocked, mockFailPublish]);

  function handleSelectProduct(product: CatalogProductItem) {
    setPublishFeedback(null);
    setExternalPriceError("");
    setIdempotencyKey(createClientIdempotencyKey());
    setDraft((prev) => ({
      ...prev,
      step: 1,
      subView: "specs",
      selectedProduct: product,
    }));
  }

  function handleResetWizard() {
    clearStoredCatalogDraft();
    setCreatedOfferId(null);
    setPublishFeedback(null);
    setExternalPriceError("");
    setIdempotencyKey(createClientIdempotencyKey());
    setDraft(INITIAL_CATALOG_DRAFT);
  }

  async function handlePublish() {
    if (!resolvedProduct) return;
    const priceNumeric = Number(draft.priceAvailability.priceText.trim());
    setPublishFeedback(null);
    setExternalPriceError("");

    try {
      const created = await createOfferMutation.mutateAsync({
        idempotencyKey,
        payload: {
          catalog_product_id: resolvedProduct.id,
          price_nis: priceNumeric,
          availability_status: draft.priceAvailability.availabilityStatus,
          visible: true,
        },
      });
      clearStoredCatalogDraft();
      setCreatedOfferId(created.id);
    } catch (error) {
      const parsed = extractPublishErrorInfo(
        error,
        resolvedProduct.existingOfferId,
      );
      if (parsed.fieldErrors.price_nis) {
        setExternalPriceError(parsed.fieldErrors.price_nis);
        setDraft((prev) => ({ ...prev, step: 2 }));
        if (parsed.hasUnmatchedErrors) toast.error(parsed.genericBody);
        return;
      }
      setPublishFeedback({
        isDuplicate: parsed.isDuplicate,
        existingOfferId: parsed.existingOfferId,
        contentRuleMessage: parsed.contentRuleMessage,
        genericTitle: parsed.genericTitle,
        genericBody: parsed.genericBody,
      });
    }
  }

  const maxReachableStep: ProductWizardStepNumber = resolvedProduct
    ? activeStep === 3
      ? 3
      : 2
    : 1;

  const isSpecsView =
    activeStep === 1 && activeSubView === "specs" && Boolean(resolvedProduct);

  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-5">
      {/* Contextual Top Back Link */}
      {!createdOfferId && (
        <div className="flex items-center justify-between gap-2">
          {activeStep === 1 && !isSpecsView && (
            <Link
              href={`/merchant/products${querySuffix}`}
              className="inline-flex items-center gap-1.5 text-label text-text-link hover:underline"
            >
              <DownIcon className="size-4 -rotate-90" />
              <span>رجوع لمنتجاتي</span>
            </Link>
          )}
          {isSpecsView && (
            <button
              type="button"
              onClick={() => {
                setDismissedRequestedCatalog(true);
                setDraft((prev) => ({ ...prev, subView: "search" }));
              }}
              className="inline-flex items-center gap-1.5 text-label text-text-link hover:underline"
            >
              <DownIcon className="size-4 -rotate-90" />
              <span>رجوع للنتائج</span>
            </button>
          )}
          {activeStep === 2 && (
            <button
              type="button"
              onClick={() =>
                setDraft((prev) => ({ ...prev, step: 1, subView: "specs" }))
              }
              className="inline-flex items-center gap-1.5 text-label text-text-link hover:underline"
            >
              <DownIcon className="size-4 -rotate-90" />
              <span>رجوع للمواصفات</span>
            </button>
          )}
          {activeStep === 3 && (
            <button
              type="button"
              onClick={() => setDraft((prev) => ({ ...prev, step: 2 }))}
              className="inline-flex items-center gap-1.5 text-label text-text-link hover:underline"
            >
              <DownIcon className="size-4 -rotate-90" />
              <span>رجوع للسعر</span>
            </button>
          )}
        </div>
      )}

      {/* 3-Step Stepper */}
      {!createdOfferId && (
        <ProductWizardStepper
          currentStep={activeStep}
          maxReachableStep={maxReachableStep}
          onStepClick={(step) => {
            if (step === 1) {
              setDraft((prev) => ({
                ...prev,
                step: 1,
                subView: prev.selectedProduct ? "specs" : "search",
              }));
            } else if (step === 2 && resolvedProduct) {
              setDraft((prev) => ({ ...prev, step: 2 }));
            }
          }}
        />
      )}

      {/* STEP 1 — Search or Popular */}
      {activeStep === 1 && !isSpecsView && (
        <div className="flex flex-col gap-5">
          {/* Search box card */}
          <section className="flex flex-col gap-3 rounded-md border border-border-subtle bg-surface-default p-4 sm:p-6">
            <div className="flex flex-col gap-1">
              <h1 className="text-h2 text-text-primary">
                شو المنتج اللي بدك تضيفه؟
              </h1>
              <p className="text-body-sm text-text-secondary">
                دوّر عليه بدليل موجود. المواصفات والصورة جاهزة، وإنت بتحط سعرك
                وتوفرك.
              </p>
            </div>

            <TextField
              ref={searchInputRef}
              value={visibleSearchQuery}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  searchQuery: e.target.value,
                }))
              }
              placeholder="اسم المنتج أو الموديل"
              aria-label="اسم المنتج أو الموديل"
              startIcon={<SearchIcon className="size-5" />}
            />
          </section>

          {/* Search results or Loading or Popular */}
          {hasSearchTerm ? (
            searchQuery.isLoading ||
            (searchQuery.isFetching && !searchQuery.data) ? (
              <section
                aria-label="جارٍ البحث بالدليل"
                className="flex flex-col divide-y divide-border-subtle rounded-md border border-border-subtle bg-surface-default"
              >
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-3 p-4"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <Skeleton className="size-11 shrink-0 rounded-sm" />
                      <div className="flex flex-1 flex-col gap-1.5">
                        <Skeleton variant="text" className="w-44 max-w-full" />
                        <Skeleton variant="text" className="w-32 max-w-full" />
                      </div>
                    </div>
                    <Skeleton className="h-10 w-20 rounded-md" />
                  </div>
                ))}
              </section>
            ) : searchQuery.isError ? (
              <div className="rounded-md border border-border-subtle bg-surface-default py-8">
                <LoadErrorState
                  title="ما قدرنا نبحث بالدليل"
                  error={searchQuery.error}
                  onRetry={() => void searchQuery.refetch()}
                />
              </div>
            ) : (searchQuery.data?.exactMatches.length ?? 0) === 0 &&
              (searchQuery.data?.nearMatches.length ?? 0) === 0 ? (
              <section className="rounded-md border border-border-subtle bg-surface-default px-4 py-10">
                <EmptyState
                  preset="no-results"
                  title="مش موجود بالدليل"
                  description="بتقدر تضيفه كمنتج مخصّص. الإدارة ممكن تدمجه مع منتج مشابه بعدين."
                  actionLabel="بحث ثاني"
                  onAction={() => {
                    setDraft((prev) => ({ ...prev, searchQuery: "" }));
                    window.setTimeout(() => searchInputRef.current?.focus(), 0);
                  }}
                />
                <div className="mt-2 flex justify-center">
                  <Link
                    href={customProductHref}
                    className="inline-flex h-12 items-center justify-center rounded-md border border-border-strong px-5 text-button text-text-primary transition-colors hover:bg-surface-elevated"
                  >
                    إضافة منتج مخصّص
                  </Link>
                </div>
              </section>
            ) : (
              <div className="flex flex-col gap-4">
                {(searchQuery.data?.exactMatches.length ?? 0) > 0 && (
                  <section className="overflow-hidden rounded-md border border-border-subtle bg-surface-default">
                    <div className="border-b border-border-subtle px-4 py-3">
                      <h2 className="text-label text-text-primary">
                        {formatCatalogMatchCountText(
                          searchQuery.data!.exactMatches.length,
                        )}
                      </h2>
                    </div>
                    <div className="divide-y divide-border-subtle">
                      {searchQuery.data!.exactMatches.map((item) => (
                        <CatalogProductRow
                          key={item.id}
                          item={item}
                          actionVariant="primary"
                          onSelect={handleSelectProduct}
                          querySuffix={querySuffix}
                        />
                      ))}
                    </div>
                  </section>
                )}

                {(searchQuery.data?.nearMatches.length ?? 0) > 0 && (
                  <section className="overflow-hidden rounded-md border border-border-subtle bg-surface-default">
                    <div className="border-b border-border-subtle px-4 py-3">
                      <h2 className="text-label text-text-secondary">
                        منتجات قريبة
                      </h2>
                    </div>
                    <div className="divide-y divide-border-subtle">
                      {searchQuery.data!.nearMatches.map((item) => (
                        <CatalogProductRow
                          key={item.id}
                          item={item}
                          actionVariant="outline"
                          onSelect={handleSelectProduct}
                          querySuffix={querySuffix}
                        />
                      ))}
                    </div>
                  </section>
                )}

                {/* Custom fallback footer */}
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-body-sm">
                  <span className="text-text-secondary">مش لاقي منتجك؟</span>
                  <Link
                    href={customProductHref}
                    className="text-label text-text-link hover:underline"
                  >
                    إضافة منتج مخصّص
                  </Link>
                </div>
              </div>
            )
          ) : (
            <div className="flex flex-col gap-4">
              <section className="overflow-hidden rounded-md border border-border-subtle bg-surface-default">
                <div className="border-b border-border-subtle px-4 py-3">
                  <h2 className="text-label text-text-primary">
                    منتجات شائعة بفئتك
                  </h2>
                </div>

                {popularQuery.isLoading ? (
                  <div className="divide-y divide-border-subtle">
                    {Array.from({ length: 3 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-3 p-4"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <Skeleton className="size-11 shrink-0 rounded-sm" />
                          <div className="flex flex-1 flex-col gap-1.5">
                            <Skeleton
                              variant="text"
                              className="w-40 max-w-full"
                            />
                            <Skeleton
                              variant="text"
                              className="w-28 max-w-full"
                            />
                          </div>
                        </div>
                        <Skeleton className="h-10 w-20 rounded-md" />
                      </div>
                    ))}
                  </div>
                ) : popularQuery.isError ? (
                  <div className="py-8">
                    <ErrorState
                      title="ما تحمّلت المنتجات الشائعة"
                      description="بتقدر تبحث فوق أو تجرب مرة ثانية."
                      actionLabel="إعادة المحاولة"
                      onRetry={() => void popularQuery.refetch()}
                    />
                  </div>
                ) : (popularQuery.data?.length ?? 0) === 0 ? (
                  <div className="px-4 py-8 text-center text-body-sm text-text-secondary">
                    اكتب اسم المنتج أو الموديل فوق للبحث في الدليل.
                  </div>
                ) : (
                  <div className="divide-y divide-border-subtle">
                    {popularQuery.data!.map((item) => (
                      <CatalogProductRow
                        key={item.id}
                        item={item}
                        actionVariant="outline"
                        onSelect={handleSelectProduct}
                        querySuffix={querySuffix}
                      />
                    ))}
                  </div>
                )}
              </section>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-body-sm">
                <span className="text-text-secondary">مش لاقي منتجك؟</span>
                <Link
                  href={customProductHref}
                  className="text-label text-text-link hover:underline"
                >
                  إضافة منتج مخصّص
                </Link>
              </div>
            </div>
          )}
        </div>
      )}

      {/* STEP 1 — Confirm Specs (adSpecs) */}
      {isSpecsView && resolvedProduct && (
        <section className="flex flex-col gap-5 rounded-md border border-border-subtle bg-surface-default p-4 sm:p-6">
          <div className="flex items-center gap-3.5">
            <ProductThumb
              src={resolvedProduct.imageUrl}
              alt={resolvedProduct.nameAr}
              size="lg"
            />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <h1 className="text-h2 text-text-primary">
                {resolvedProduct.nameAr}
              </h1>
              {resolvedProduct.brand && (
                <SpecLine
                  text={resolvedProduct.brand}
                  className="text-start text-body-sm text-text-secondary"
                />
              )}
            </div>
          </div>

          {resolvedProduct.specEntries.length > 0 && (
            <dl className="divide-y divide-border-subtle border-y border-border-subtle">
              {resolvedProduct.specEntries.map((entry) => (
                <div
                  key={`${entry.label}-${entry.value}`}
                  className="flex flex-wrap items-center justify-between gap-2 py-3"
                >
                  <dt className="text-body-sm text-text-secondary">
                    {entry.label}
                  </dt>
                  <SpecLine
                    as="dd"
                    text={entry.value}
                    className="text-label text-text-primary"
                  />
                </div>
              ))}
            </dl>
          )}

          <AuthAlert
            variant="info"
            title="تأكد إن المواصفات نفس اللي عندك"
            body="مواصفات الدليل بتعدّلها الإدارة بس. إذا في فرق، اختار منتج ثاني أو ضيف منتج مخصّص."
          />

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button
              type="button"
              variant="primary"
              onClick={() =>
                setDraft((prev) => ({
                  ...prev,
                  selectedProduct: resolvedProduct,
                  step: 2,
                }))
              }
              className="w-full sm:w-auto sm:min-w-44"
            >
              نعم، نفس المنتج
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setDismissedRequestedCatalog(true);
                setDraft((prev) => ({
                  ...prev,
                  subView: "search",
                }));
              }}
              className="w-full sm:w-auto"
            >
              مش نفسه
            </Button>
          </div>
        </section>
      )}

      {/* STEP 2 — Price & Availability */}
      {activeStep === 2 && resolvedProduct && (
        <PriceAvailabilityStep
          productName={resolvedProduct.nameAr}
          productImageUrl={resolvedProduct.imageUrl}
          summaryLine={resolvedProduct.specLine}
          value={draft.priceAvailability}
          onChange={(next) => {
            setIdempotencyKey(createClientIdempotencyKey());
            setPublishFeedback(null);
            setExternalPriceError("");
            setDraft((prev) => ({ ...prev, priceAvailability: next }));
          }}
          onBack={() =>
            setDraft((prev) => ({ ...prev, step: 1, subView: "specs" }))
          }
          onNext={() => setDraft((prev) => ({ ...prev, step: 3 }))}
          backLabel="رجوع للمواصفات"
          externalPriceError={externalPriceError}
        />
      )}

      {/* STEP 3 — Review & Publish */}
      {activeStep === 3 && resolvedProduct && (
        <ProductReviewStep
          mode="catalog"
          productName={resolvedProduct.nameAr}
          productImageUrl={resolvedProduct.imageUrl}
          previewSubtitle={resolvedProduct.specLine}
          storeName={storeName}
          priceNis={Number(draft.priceAvailability.priceText.trim()) || 0}
          availabilityStatus={draft.priceAvailability.availabilityStatus}
          isPublishing={createOfferMutation.isPending}
          publishError={publishFeedback}
          createdOfferId={createdOfferId}
          onPublish={() => void handlePublish()}
          onBack={() => setDraft((prev) => ({ ...prev, step: 2 }))}
          onAddAnother={handleResetWizard}
        />
      )}
    </div>
  );
}
