"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  BoxIcon,
  CheckCircleIcon,
  CheckIcon,
  DownIcon,
  EditIcon,
  FileIcon,
  InfoIcon,
  MoreHorizontalIcon,
  SearchIcon,
  XIcon,
} from "@/components/icons/MawjoodIcons";
import { ProductThumb } from "@/components/merchant/overview/ProductThumb";
import { BulkConfirmDialog } from "@/components/merchant/products/BulkConfirmDialog";
import { OfferPriceInlineEditor } from "@/components/merchant/products/OfferPriceInlineEditor";
import { ProductDetailDrawer } from "@/components/merchant/products/ProductDetailDrawer";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { Spinner } from "@/components/ui/Spinner";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  Table,
  TBody,
  TCell,
  THCell,
  THead,
  TRow,
} from "@/components/ui/Table";
import { useToast } from "@/components/ui/Toast";
import {
  formatArabicAgo,
  formatBulkConfirmedToast,
  formatSelectedProductsText,
} from "@/lib/format/date";
import {
  getOfferStatusVariant,
  getPriceAgeText,
  type MerchantOfferItem,
  type OfferSortOption,
} from "@/lib/merchant/offers";
import {
  useMyProducts,
  type ProductsAvailFilter,
  type ProductsTab,
} from "@/lib/merchant/useMyProducts";

const AVAIL_LABELS: Record<Exclude<ProductsAvailFilter, "all">, string> = {
  available: "متوفر",
  unavailable: "غير متوفر",
  stale: "تأكيد قديم",
  unconfirmed: "غير مؤكد",
};

const SORT_LABELS: Record<OfferSortOption, string> = {
  oldest_confirmation: "الأقدم تأكيداً",
  recently_updated: "الأحدث تعديلاً",
  price_asc: "السعر من الأقل",
  name: "الاسم",
};

function formatFilteredCountText(
  filteredTotal: number,
  overallTotal: number,
): string {
  const countLabel =
    filteredTotal === 1
      ? "منتج واحد"
      : filteredTotal === 2
        ? "منتجين"
        : String(filteredTotal);
  return `${countLabel} من ${overallTotal}${filteredTotal > 2 || filteredTotal === 0 ? " منتج" : ""}`;
}

type FloatingMenuState = {
  offer: MerchantOfferItem;
  top: number;
  startX: number;
  isRtl: boolean;
} | null;

function SelectionCheckbox({
  checked,
  indeterminate = false,
  ariaLabel,
  onChange,
}: {
  checked: boolean;
  indeterminate?: boolean;
  ariaLabel: string;
  onChange: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  return (
    <label className="inline-flex size-10 cursor-pointer items-center justify-center rounded-sm">
      <input
        ref={inputRef}
        type="checkbox"
        checked={checked}
        aria-label={ariaLabel}
        onChange={onChange}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className={`flex size-5 items-center justify-center rounded-sm border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-border-focused peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background-primary ${
          checked || indeterminate
            ? "border-action-primary bg-action-primary text-action-on-primary"
            : "border-border-strong bg-surface-field text-action-on-primary"
        }`}
      >
        {indeterminate ? (
          <span className="h-0.5 w-2.5 rounded-full bg-current" />
        ) : (
          checked && <CheckIcon className="size-3.5" />
        )}
      </span>
    </label>
  );
}

export function MyProductsView() {
  const searchParams = useSearchParams();
  const listQueryString = searchParams.toString();
  const toast = useToast();
  const state = useMyProducts();

  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [savedPriceIds, setSavedPriceIds] = useState<Record<string, boolean>>(
    {},
  );
  const [availFailIds, setAvailFailIds] = useState<Record<string, boolean>>({});
  const [bulkDialogOpen, setBulkDialogOpen] = useState(false);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [draftCategory, setDraftCategory] = useState(state.categoryId);
  const [draftAvail, setDraftAvail] = useState<ProductsAvailFilter>(
    state.availFilter,
  );
  const [draftSort, setDraftSort] = useState<OfferSortOption>(state.sort);
  const [menuState, setMenuState] = useState<FloatingMenuState>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuState) return;
    function handlePointerDown(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuState(null);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuState(null);
      }
    }
    function handleScroll() {
      setMenuState(null);
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleScroll, true);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [menuState]);

  function openRowMenu(
    event: React.MouseEvent<HTMLButtonElement>,
    offer: MerchantOfferItem,
  ) {
    if (menuState?.offer.id === offer.id) {
      setMenuState(null);
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const isRtl =
      document.documentElement.getAttribute("dir") !== "ltr";
    const menuHeightEstimate = offer.availabilityStatus !== "unavailable" ? 200 : 152;
    const openUpward = rect.bottom + menuHeightEstimate > window.innerHeight - 16;
    const top = openUpward
      ? Math.max(12, rect.top - menuHeightEstimate - 4)
      : rect.bottom + 4;
    const startX = isRtl
      ? Math.max(12, rect.left)
      : Math.max(12, window.innerWidth - rect.right);

    setMenuState({ offer, top, startX, isRtl });
  }

  async function handleSavePrice(offerId: string, priceNis: number) {
    try {
      await state.updatePrice({ offerId, priceNis });
      setEditingPriceId(null);
      setSavedPriceIds((prev) => ({ ...prev, [offerId]: true }));
      window.setTimeout(() => {
        setSavedPriceIds((prev) => {
          const next = { ...prev };
          delete next[offerId];
          return next;
        });
      }, 2500);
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
    setAvailFailIds((prev) => {
      if (!prev[offerId]) return prev;
      const next = { ...prev };
      delete next[offerId];
      return next;
    });
    try {
      await state.confirmAvailability({ offerId, availabilityStatus });
      if (availabilityStatus === "available") {
        toast.success("تم تأكيد التوفر. السعر ووقت تحديثه ما تغيّروا.");
      } else {
        toast.success("صار المنتج غير متوفر. بتقدر ترجّعه بأي وقت.");
      }
    } catch (err) {
      setAvailFailIds((prev) => ({ ...prev, [offerId]: true }));
      toast.error("ما قدرنا نحفظ التغيير. القيمة القديمة لسه موجودة.");
      throw err;
    }
  }

  const tabs: Array<{
    key: ProductsTab;
    label: string;
    count?: number;
  }> = [
    { key: "all", label: "الكل", count: state.tabCounts?.all },
    {
      key: "needs_confirmation",
      label: "بحاجة لتأكيد",
      count: state.tabCounts?.needsConfirmation,
    },
    { key: "available", label: "متوفر", count: state.tabCounts?.available },
    {
      key: "unavailable",
      label: "غير متوفر",
      count: state.tabCounts?.unavailable,
    },
  ];

  const categoryOptions = [
    { value: "", label: "كل الفئات" },
    ...state.categories.map((cat) => ({
      value: cat.id,
      label: cat.nameAr,
    })),
  ];

  const availOptions = [
    { value: "all", label: "كل الحالات" },
    { value: "available", label: "متوفر" },
    { value: "unavailable", label: "غير متوفر" },
    { value: "stale", label: "تأكيد قديم" },
    { value: "unconfirmed", label: "غير مؤكد" },
  ];

  const sortOptions = [
    { value: "oldest_confirmation", label: "الترتيب: الأقدم تأكيداً" },
    { value: "recently_updated", label: "الأحدث تعديلاً" },
    { value: "price_asc", label: "السعر من الأقل" },
    { value: "name", label: "الاسم" },
  ];

  const activeCategoryName =
    state.categories.find((c) => c.id === state.categoryId)?.nameAr ?? "";
  const activeFiltersCount =
    (state.categoryId ? 1 : 0) +
    (state.availFilter !== "all" ? 1 : 0) +
    (state.sort !== "oldest_confirmation" ? 1 : 0);

  const totalItems = state.meta.total;
  const totalPages = Math.max(1, Math.ceil(totalItems / state.pageLimit));
  const rangeStart =
    state.items.length === 0 ? 0 : (state.page - 1) * state.pageLimit + 1;
  const rangeEnd = rangeStart === 0 ? 0 : rangeStart + state.items.length - 1;
  const overallStoreTotal = state.tabCounts?.all ?? totalItems;

  return (
    <div className="flex w-full flex-col gap-4">
      {/* Header & Top Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-h1 text-text-primary">منتجاتي</h1>

        <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center">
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

      {/* Store has 0 products overall (pfEmpty) */}
      {state.isStoreCompletelyEmpty ? (
        <div className="flex w-full flex-col items-center justify-center gap-3 rounded-md border border-border-subtle bg-surface-default px-6 py-16 text-center">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-surface-product text-text-primary">
            <BoxIcon className="size-7" />
          </div>
          <h2 className="text-h2 text-text-primary">لسا ما عندك منتجات</h2>
          <p className="max-w-md text-body text-text-secondary">
            دوّر على المنتج بالدليل وحط سعرك، أو استورد قائمتك مرة وحدة.
          </p>
          <div className="mt-2 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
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
              استيراد من ملف أو فيديو
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* Tabs Strip */}
          <div
            role="tablist"
            aria-label="تصنيف المنتجات حسب الحالة"
            className="scrollbar-none flex w-full items-center gap-1 overflow-x-auto border-b border-border-subtle"
          >
            {tabs.map((tabItem) => {
              const active = state.tab === tabItem.key;
              return (
                <button
                  key={tabItem.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => state.setTab(tabItem.key)}
                  className={`relative inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 px-3.5 text-label whitespace-nowrap transition-colors ${
                    active
                      ? "text-text-primary"
                      : "text-text-secondary hover:text-text-primary"
                  }`}
                >
                  <span>{tabItem.label}</span>
                  {typeof tabItem.count === "number" && (
                    <span
                      className={
                        active ? "text-text-primary" : "text-text-secondary"
                      }
                    >
                      {tabItem.count}
                    </span>
                  )}
                  {active && (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 bg-action-primary" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Search & Filters */}
          <div className="flex flex-col gap-3">
            {/* Desktop filter bar */}
            <div className="hidden items-center gap-2 rounded-md border border-border-default bg-surface-default p-1.5 md:flex">
              <div className="flex h-11 min-w-0 flex-1 items-center gap-2 px-2.5">
                <SearchIcon className="size-4 shrink-0 text-text-secondary" />
                <input
                  type="search"
                  value={state.searchInput}
                  onChange={(e) => state.setSearchInput(e.target.value)}
                  placeholder="ابحث باسم المنتج أو مواصفاته"
                  aria-label="ابحث باسم المنتج أو مواصفاته"
                  className="min-w-0 flex-1 bg-transparent text-input text-text-primary placeholder:text-text-field-placeholder focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
                />
                {state.searchInput && (
                  <button
                    type="button"
                    onClick={state.clearSearch}
                    aria-label="مسح البحث"
                    className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-sm text-text-secondary hover:bg-surface-elevated hover:text-text-primary"
                  >
                    <XIcon className="size-4" />
                  </button>
                )}
              </div>

              <div className="relative flex h-11 shrink-0 items-center rounded-sm border border-border-subtle bg-surface-elevated">
                <select
                  aria-label="التصنيف"
                  value={state.categoryId}
                  onChange={(e) => state.setCategoryId(e.target.value)}
                  className="h-full cursor-pointer appearance-none bg-transparent ps-3 pe-8 text-label text-text-primary focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
                >
                  {categoryOptions.map((opt) => (
                    <option
                      key={opt.value || "all-cats"}
                      value={opt.value}
                      className="bg-surface-default text-text-primary"
                    >
                      {opt.value ? opt.label : "التصنيف: الكل"}
                    </option>
                  ))}
                </select>
                <DownIcon className="pointer-events-none absolute end-2 size-4 text-text-secondary" />
              </div>

              <div className="relative flex h-11 shrink-0 items-center rounded-sm border border-border-subtle bg-surface-elevated">
                <select
                  aria-label="حالة التوفر"
                  value={state.availFilter}
                  onChange={(e) =>
                    state.setAvailFilter(e.target.value as ProductsAvailFilter)
                  }
                  className="h-full cursor-pointer appearance-none bg-transparent ps-3 pe-8 text-label text-text-primary focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
                >
                  {availOptions.map((opt) => (
                    <option
                      key={opt.value}
                      value={opt.value}
                      className="bg-surface-default text-text-primary"
                    >
                      {opt.value === "all" ? "حالة التوفر: الكل" : opt.label}
                    </option>
                  ))}
                </select>
                <DownIcon className="pointer-events-none absolute end-2 size-4 text-text-secondary" />
              </div>

              <div className="relative flex h-11 shrink-0 items-center rounded-sm border border-border-subtle bg-surface-elevated">
                <select
                  aria-label="الترتيب"
                  value={state.sort}
                  onChange={(e) =>
                    state.setSort(e.target.value as OfferSortOption)
                  }
                  className="h-full cursor-pointer appearance-none bg-transparent ps-3 pe-8 text-label text-text-primary focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
                >
                  {sortOptions.map((opt) => (
                    <option
                      key={opt.value}
                      value={opt.value}
                      className="bg-surface-default text-text-primary"
                    >
                      {opt.label}
                    </option>
                  ))}
                </select>
                <DownIcon className="pointer-events-none absolute end-2 size-4 text-text-secondary" />
              </div>
            </div>

            {/* Mobile search + Filter sheet trigger */}
            <div className="flex items-center gap-2 md:hidden">
              <div className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-md border border-border-default bg-surface-default px-3">
                <SearchIcon className="size-4 shrink-0 text-text-secondary" />
                <input
                  type="search"
                  value={state.searchInput}
                  onChange={(e) => state.setSearchInput(e.target.value)}
                  placeholder="ابحث باسم المنتج أو مواصفاته"
                  aria-label="ابحث باسم المنتج أو مواصفاته"
                  className="min-w-0 flex-1 bg-transparent text-input text-text-primary placeholder:text-text-field-placeholder focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
                />
                {state.searchInput && (
                  <button
                    type="button"
                    onClick={state.clearSearch}
                    aria-label="مسح البحث"
                    className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-sm text-text-secondary"
                  >
                    <XIcon className="size-4" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setDraftCategory(state.categoryId);
                  setDraftAvail(state.availFilter);
                  setDraftSort(state.sort);
                  setFilterSheetOpen(true);
                }}
                className="inline-flex h-12 shrink-0 cursor-pointer items-center gap-2 rounded-md border border-border-default bg-surface-default px-3.5 text-label text-text-primary"
              >
                <span>فلترة</span>
                {activeFiltersCount > 0 && (
                  <span className="inline-flex size-5 items-center justify-center rounded-full bg-action-primary text-label-sm text-action-on-primary">
                    {activeFiltersCount}
                  </span>
                )}
              </button>
            </div>

            {/* Active filters & Search count line (pfOn / mProductsSearch) */}
            {(state.hasActiveFilters || state.hasActiveSearch) && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {state.categoryId && activeCategoryName && (
                    <button
                      type="button"
                      onClick={() => state.setCategoryId("")}
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border-default bg-surface-elevated px-3 text-body-sm text-text-primary transition-colors hover:bg-action-secondary"
                    >
                      <span>الفئة: {activeCategoryName}</span>
                      <XIcon className="size-3.5 text-text-secondary" />
                    </button>
                  )}

                  {state.availFilter !== "all" && (
                    <button
                      type="button"
                      onClick={() => state.setAvailFilter("all")}
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border-default bg-surface-elevated px-3 text-body-sm text-text-primary transition-colors hover:bg-action-secondary"
                    >
                      <span>الحالة: {AVAIL_LABELS[state.availFilter]}</span>
                      <XIcon className="size-3.5 text-text-secondary" />
                    </button>
                  )}

                  {state.sort !== "oldest_confirmation" && (
                    <button
                      type="button"
                      onClick={() => state.setSort("oldest_confirmation")}
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border-default bg-surface-elevated px-3 text-body-sm text-text-primary transition-colors hover:bg-action-secondary"
                    >
                      <span>الترتيب: {SORT_LABELS[state.sort]}</span>
                      <XIcon className="size-3.5 text-text-secondary" />
                    </button>
                  )}

                  <span className="text-body-sm text-text-secondary">
                    {formatFilteredCountText(totalItems, overallStoreTotal)}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {state.hasActiveFilters && (
                    <button
                      type="button"
                      onClick={state.clearFilters}
                      className="cursor-pointer text-label text-text-link hover:underline"
                    >
                      مسح الفلتر
                    </button>
                  )}
                  {state.hasActiveSearch && !state.hasActiveFilters && (
                    <button
                      type="button"
                      onClick={state.clearSearch}
                      className="cursor-pointer text-label text-text-link hover:underline"
                    >
                      مسح البحث
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Content states */}
          {state.isLoading ? (
            <>
              {/* Desktop Skeleton Table */}
              <div className="hidden overflow-hidden rounded-lg border border-border-default bg-surface-default lg:block">
                {[1, 2, 3, 4, 5, 6].map((row) => (
                  <div
                    key={row}
                    className="flex items-center gap-4 border-t border-border-subtle px-4 py-3.5 first:border-t-0"
                  >
                    <Skeleton className="size-11 shrink-0 rounded-sm" />
                    <div className="flex flex-1 flex-col gap-1.5">
                      <Skeleton variant="text" className="w-44" />
                      <Skeleton variant="text" className="w-28" />
                    </div>
                    <Skeleton variant="text" className="w-24" />
                    <Skeleton className="h-7 w-24 rounded-sm" />
                    <Skeleton className="h-10 w-32" />
                  </div>
                ))}
              </div>

              {/* Mobile/Tablet Skeleton Cards */}
              <div className="flex flex-col gap-3 lg:hidden">
                {[1, 2, 3, 4].map((card) => (
                  <div
                    key={card}
                    className="flex flex-col gap-3 rounded-md border border-border-subtle bg-surface-default p-4"
                  >
                    <div className="flex items-center gap-3">
                      <Skeleton className="size-14 shrink-0 rounded-sm" />
                      <div className="flex flex-1 flex-col gap-1.5">
                        <Skeleton variant="text" className="w-36" />
                        <Skeleton variant="text" className="w-24" />
                      </div>
                    </div>
                    <div className="flex justify-between">
                      <Skeleton variant="text" className="w-20" />
                      <Skeleton className="h-6 w-20 rounded-sm" />
                    </div>
                    <Skeleton className="h-11 w-full" />
                  </div>
                ))}
              </div>
            </>
          ) : state.isError ? (
            <div className="rounded-md border border-border-subtle bg-surface-default py-10">
              <ErrorState
                title="ما تحمّلت منتجاتك"
                description="افحص الإنترنت وجرّب مرة ثانية."
                actionLabel="إعادة المحاولة"
                onRetry={state.retry}
              />
            </div>
          ) : state.items.length === 0 ? (
            <div className="rounded-md border border-border-subtle bg-surface-default py-10">
              {state.hasActiveSearch ? (
                <EmptyState
                  preset="no-results"
                  title={`ما لقينا «${state.debouncedQuery.trim()}» بمنتجاتك`}
                  description="جرّب كلمة أقصر، أو ضيفه إذا عندك."
                  actionLabel="مسح البحث"
                  onAction={state.clearSearch}
                />
              ) : (
                <EmptyState
                  preset="no-results"
                  title="ما في منتجات بهالفلاتر"
                  description="جرّب تغيّر التصنيف أو حالة التوفر."
                  actionLabel="مسح الفلتر"
                  onAction={state.clearAllFiltersAndSearch}
                />
              )}
            </div>
          ) : (
            <>
              {/* Bulk Selection Bar (bkSel) */}
              {state.selectedIds.length > 0 && (
                <div
                  role="region"
                  aria-label="تحديد المنتجات"
                  className="flex flex-col gap-2.5 rounded-md border border-border-default bg-surface-default px-4 py-3 max-lg:fixed max-lg:inset-x-4 max-lg:bottom-[84px] max-lg:z-20 max-lg:shadow-xl lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="text-label text-text-primary">
                      {state.allNeedsConfirmSelectedOnPage
                        ? `${formatSelectedProductsText(state.selectedIds.length)}، كل اللي بحاجة لتأكيد بهالصفحة`
                        : formatSelectedProductsText(state.selectedIds.length)}
                    </p>
                    {state.needsConfirmOnPageIds.length > 0 &&
                      !state.allNeedsConfirmSelectedOnPage && (
                        <button
                          type="button"
                          onClick={state.selectNeedsConfirmationOnPage}
                          className="cursor-pointer text-label text-text-link hover:underline"
                        >
                          تحديد المحتاجة لتأكيد
                        </button>
                      )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setBulkDialogOpen(true)}
                      className="max-sm:flex-1"
                    >
                      تأكيد توفر المحدد
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={state.clearSelection}
                    >
                      إلغاء التحديد
                    </Button>
                  </div>
                </div>
              )}

              {/* Desktop Table (>= 1024px) */}
              <div className="hidden lg:block">
                <Table>
                  <THead>
                    <TRow>
                      <THCell className="w-12 px-3">
                        <SelectionCheckbox
                          checked={state.allPageSelected}
                          indeterminate={state.somePageSelected}
                          ariaLabel="تحديد كل المنتجات في هذه الصفحة"
                          onChange={() =>
                            state.toggleSelectAllOnPage(
                              state.items.map((item) => item.id),
                            )
                          }
                        />
                      </THCell>
                      <THCell className="px-3">المنتج</THCell>
                      <THCell className="px-3">التصنيف</THCell>
                      <THCell className="px-3">السعر</THCell>
                      <THCell className="px-3">حالة التوفر</THCell>
                      <THCell className="px-3">آخر تأكيد</THCell>
                      <THCell className="px-3 text-end">الإجراءات</THCell>
                    </TRow>
                  </THead>
                  <TBody>
                    {state.items.map((item) => {
                      const isJustConfirmed = Boolean(
                        state.justConfirmedIds[item.id],
                      );
                      const isConfirming = state.confirmingOfferId === item.id;
                      const isSavingPrice = state.savingPriceOfferId === item.id;
                      const isJustSavedPrice = Boolean(savedPriceIds[item.id]);
                      const hasAvailFailed = Boolean(availFailIds[item.id]);
                      const isEditingPrice = editingPriceId === item.id;
                      const isSelected = Boolean(state.selectedIdMap[item.id]);
                      const isUnavailable =
                        item.availabilityStatus === "unavailable";
                      const isStaleOrUnconfirmed =
                        !isUnavailable && item.freshnessTier !== "fresh";
                      const statusVariant = isJustConfirmed
                        ? "available"
                        : getOfferStatusVariant(item);
                      const confirmAgeText = isJustConfirmed
                        ? "الآن"
                        : (item.mockConfirmLabel ??
                          formatArabicAgo(item.lastConfirmedAt));

                      return (
                        <TRow key={item.id}>
                          {/* Checkbox */}
                          <TCell className="w-12 px-3">
                            <SelectionCheckbox
                              checked={isSelected}
                              ariaLabel={`تحديد ${item.name}`}
                              onChange={() => state.toggleSelectRow(item.id)}
                            />
                          </TCell>

                          {/* المنتج */}
                          <TCell className="px-3">
                            <div className="flex min-w-[200px] items-center gap-3">
                              <ProductThumb
                                src={item.imageUrl}
                                alt={item.name}
                                size="sm"
                              />
                              <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-start">
                                <button
                                  type="button"
                                  onClick={() => state.openDrawer(item.id)}
                                  dir="auto"
                                  className="cursor-pointer truncate text-start text-label-lg text-text-primary transition-colors hover:text-text-link"
                                >
                                  {item.name}
                                </button>
                                {item.specLine && (
                                  <p
                                    dir="auto"
                                    className="truncate text-body-sm text-text-secondary"
                                  >
                                    {item.specLine}
                                  </p>
                                )}
                              </div>
                            </div>
                          </TCell>

                          {/* التصنيف */}
                          <TCell className="px-3 text-body-sm whitespace-nowrap text-text-secondary">
                            {item.categoryName || "—"}
                          </TCell>

                          {/* السعر */}
                          <TCell className="w-[190px] px-3">
                            {isEditingPrice ? (
                              <OfferPriceInlineEditor
                                initialPrice={item.priceNis}
                                productName={item.name}
                                isSaving={isSavingPrice}
                                onSave={(val) => handleSavePrice(item.id, val)}
                                onCancel={() => setEditingPriceId(null)}
                              />
                            ) : (
                              <div className="flex items-center justify-between gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setEditingPriceId(item.id)}
                                  className="flex cursor-pointer flex-col items-start text-start hover:opacity-85"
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
                                    <span className="text-body-sm whitespace-nowrap text-status-available">
                                      تم حفظ السعر
                                    </span>
                                  ) : (
                                    <span className="text-body-sm whitespace-nowrap text-text-secondary">
                                      {getPriceAgeText(item)}
                                    </span>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingPriceId(item.id)}
                                  aria-label={`تعديل سعر ${item.name}`}
                                  title="تعديل السعر"
                                  className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-surface-elevated hover:text-text-primary"
                                >
                                  <EditIcon className="size-[18px]" />
                                </button>
                              </div>
                            )}
                          </TCell>

                          {/* حالة التوفر */}
                          <TCell className="px-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {item.hiddenByAdmin && (
                                <StatusBadge variant="hidden" label="مخفي" />
                              )}
                              <StatusBadge variant={statusVariant} />
                            </div>
                          </TCell>

                          {/* آخر تأكيد */}
                          <TCell className="px-3 text-body-sm whitespace-nowrap text-text-secondary">
                            {confirmAgeText}
                          </TCell>

                          {/* الإجراءات */}
                          <TCell className="px-3">
                            <div className="flex flex-col items-end gap-1">
                              <div className="flex items-center justify-end gap-1.5">
                                {isUnavailable ? (
                                  <button
                                    type="button"
                                    disabled={isConfirming || isJustConfirmed}
                                    onClick={() =>
                                      void handleConfirmAvailability(
                                        item.id,
                                        "available",
                                      )
                                    }
                                    className="inline-flex h-10 min-w-[172px] shrink-0 cursor-pointer items-center justify-center rounded-md border border-border-strong bg-transparent px-3 text-label whitespace-nowrap text-text-primary transition-colors hover:bg-surface-elevated disabled:opacity-60"
                                  >
                                    {isConfirming ? (
                                      <span className="inline-flex items-center gap-1.5">
                                        <Spinner size="sm" />
                                        <span>جارٍ التحديث</span>
                                      </span>
                                    ) : (
                                      <span>رجّعه متوفر</span>
                                    )}
                                  </button>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      disabled={isConfirming || isJustConfirmed}
                                      onClick={() =>
                                        void handleConfirmAvailability(
                                          item.id,
                                          "available",
                                        )
                                      }
                                      className={`inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 text-label whitespace-nowrap transition-colors disabled:cursor-default ${
                                        isJustConfirmed
                                          ? "bg-status-available-surface text-status-available"
                                          : isStaleOrUnconfirmed
                                            ? "bg-action-secondary text-text-primary hover:bg-border-default disabled:opacity-60"
                                            : "border border-border-default bg-transparent text-text-primary hover:bg-surface-elevated disabled:opacity-60"
                                      }`}
                                    >
                                      {isConfirming ? (
                                        <>
                                          <Spinner size="sm" />
                                          <span>جارٍ التحديث</span>
                                        </>
                                      ) : isJustConfirmed ? (
                                        <>
                                          <CheckCircleIcon className="size-4 shrink-0" />
                                          <span>تأكّد الآن</span>
                                        </>
                                      ) : (
                                        <>
                                          {isStaleOrUnconfirmed && (
                                            <CheckIcon className="size-4 shrink-0" />
                                          )}
                                          <span>تأكيد التوفر</span>
                                        </>
                                      )}
                                    </button>

                                    <button
                                      type="button"
                                      disabled={isConfirming || isJustConfirmed}
                                      onClick={() =>
                                        void handleConfirmAvailability(
                                          item.id,
                                          "unavailable",
                                        )
                                      }
                                      className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center rounded-md px-2 text-label whitespace-nowrap text-text-secondary transition-colors hover:bg-surface-elevated hover:text-text-primary disabled:pointer-events-none disabled:opacity-40"
                                    >
                                      غير متوفر
                                    </button>
                                  </>
                                )}

                                <button
                                  type="button"
                                  aria-expanded={menuState?.offer.id === item.id}
                                  aria-haspopup="menu"
                                  aria-label={`خيارات ${item.name}`}
                                  onClick={(e) => openRowMenu(e, item)}
                                  className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-secondary transition-colors hover:bg-surface-elevated hover:text-text-primary"
                                >
                                  <MoreHorizontalIcon className="size-5" />
                                </button>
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
                          </TCell>
                        </TRow>
                      );
                    })}
                  </TBody>
                </Table>
              </div>

              {/* Tablet & Mobile Card List (< 1024px) */}
              <div className="flex flex-col gap-3 lg:hidden">
                {state.items.map((item) => {
                  const isJustConfirmed = Boolean(
                    state.justConfirmedIds[item.id],
                  );
                  const isConfirming = state.confirmingOfferId === item.id;
                  const isSavingPrice = state.savingPriceOfferId === item.id;
                  const isJustSavedPrice = Boolean(savedPriceIds[item.id]);
                  const hasAvailFailed = Boolean(availFailIds[item.id]);
                  const isEditingPrice = editingPriceId === item.id;
                  const isSelected = Boolean(state.selectedIdMap[item.id]);
                  const isUnavailable =
                    item.availabilityStatus === "unavailable";
                  const isStaleOrUnconfirmed =
                    !isUnavailable && item.freshnessTier !== "fresh";
                  const statusVariant = isJustConfirmed
                    ? "available"
                    : getOfferStatusVariant(item);
                  const confirmAgeText = isJustConfirmed
                    ? "الآن"
                    : (item.mockConfirmLabel ??
                      formatArabicAgo(item.lastConfirmedAt));

                  return (
                    <article
                      key={item.id}
                      className="flex flex-col gap-3 rounded-md border border-border-subtle bg-surface-default p-4"
                    >
                      <div className="flex items-start gap-2.5">
                        <SelectionCheckbox
                          checked={isSelected}
                          ariaLabel={`تحديد ${item.name}`}
                          onChange={() => state.toggleSelectRow(item.id)}
                        />
                        <ProductThumb
                          src={item.imageUrl}
                          alt={item.name}
                          size="lg"
                        />
                        <div className="flex min-w-0 flex-1 flex-col gap-1 text-start">
                          <button
                            type="button"
                            onClick={() => state.openDrawer(item.id)}
                            dir="auto"
                            className="cursor-pointer text-start text-label-lg text-text-primary"
                          >
                            {item.name}
                          </button>
                          {item.specLine && (
                            <p
                              dir="auto"
                              className="text-body-sm text-text-secondary"
                            >
                              {item.specLine}
                            </p>
                          )}
                          {item.categoryName && (
                            <p className="text-body-sm text-text-secondary">
                              {item.categoryName}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          aria-expanded={menuState?.offer.id === item.id}
                          aria-haspopup="menu"
                          aria-label={`خيارات ${item.name}`}
                          onClick={(e) => openRowMenu(e, item)}
                          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-secondary hover:bg-surface-elevated hover:text-text-primary"
                        >
                          <MoreHorizontalIcon className="size-5" />
                        </button>
                      </div>

                      {isEditingPrice ? (
                        <OfferPriceInlineEditor
                          initialPrice={item.priceNis}
                          productName={item.name}
                          isSaving={isSavingPrice}
                          onSave={(val) => handleSavePrice(item.id, val)}
                          onCancel={() => setEditingPriceId(null)}
                        />
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingPriceId(item.id)}
                              className="flex cursor-pointer flex-col items-start text-start"
                            >
                              <span className="inline-flex items-baseline gap-1">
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
                                  {getPriceAgeText(item)}
                                </span>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingPriceId(item.id)}
                              aria-label={`تعديل سعر ${item.name}`}
                              className="flex size-10 items-center justify-center rounded-md text-text-secondary hover:bg-surface-elevated"
                            >
                              <EditIcon className="size-[18px]" />
                            </button>
                          </div>

                          <div className="flex flex-col items-end gap-1">
                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                              {item.hiddenByAdmin && (
                                <StatusBadge variant="hidden" label="مخفي" />
                              )}
                              <StatusBadge variant={statusVariant} />
                            </div>
                            <span className="text-body-sm text-text-secondary">
                              {confirmAgeText}
                            </span>
                          </div>
                        </div>
                      )}

                      {isUnavailable ? (
                        <button
                          type="button"
                          disabled={isConfirming || isJustConfirmed}
                          onClick={() =>
                            void handleConfirmAvailability(
                              item.id,
                              "available",
                            )
                          }
                          className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-border-strong bg-transparent px-4 text-label text-text-primary transition-colors hover:bg-surface-elevated disabled:opacity-60"
                        >
                          {isConfirming ? (
                            <>
                              <Spinner size="sm" />
                              <span>جارٍ التحديث</span>
                            </>
                          ) : (
                            <span>رجّعه متوفر</span>
                          )}
                        </button>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isConfirming || isJustConfirmed}
                            onClick={() =>
                              void handleConfirmAvailability(
                                item.id,
                                "available",
                              )
                            }
                            className={`flex h-12 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 rounded-md px-4 text-label transition-colors disabled:cursor-default ${
                              isJustConfirmed
                                ? "bg-status-available-surface text-status-available"
                                : isStaleOrUnconfirmed
                                  ? "bg-action-secondary text-text-primary hover:bg-border-default disabled:opacity-60"
                                  : "border border-border-default bg-transparent text-text-primary hover:bg-surface-elevated disabled:opacity-60"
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
                                {isStaleOrUnconfirmed && (
                                  <CheckIcon className="size-[18px] shrink-0" />
                                )}
                                <span>تأكيد التوفر</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={isConfirming || isJustConfirmed}
                            onClick={() =>
                              void handleConfirmAvailability(
                                item.id,
                                "unavailable",
                              )
                            }
                            className="flex h-12 shrink-0 cursor-pointer items-center justify-center rounded-md px-3 text-label text-text-secondary transition-colors hover:bg-surface-elevated hover:text-text-primary disabled:pointer-events-none disabled:opacity-40"
                          >
                            غير متوفر
                          </button>
                        </div>
                      )}

                      {hasAvailFailed && (
                        <p
                          role="alert"
                          className="text-body-sm text-status-unavailable"
                        >
                          ما تحدّث. حاول مرة ثانية
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>

              {/* Pagination */}
              {totalItems > 0 && (
                <div className="flex flex-col items-center justify-between gap-3 pt-1 sm:flex-row">
                  <p className="text-body-sm text-text-secondary">
                    {rangeStart} إلى {rangeEnd} من {totalItems} منتج
                  </p>

                  {totalPages > 1 && (
                    <nav
                      aria-label="ترقيم الصفحات"
                      className="flex flex-wrap items-center gap-1.5"
                    >
                      <button
                        type="button"
                        disabled={state.page <= 1}
                        onClick={() => state.setPage(state.page - 1)}
                        className="inline-flex h-10 cursor-pointer items-center justify-center rounded-md border border-border-default bg-surface-default px-3 text-label text-text-primary transition-colors hover:bg-surface-elevated disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        السابق
                      </button>

                      {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                        (pageNum) => {
                          const isCurrent = pageNum === state.page;
                          return (
                            <button
                              key={pageNum}
                              type="button"
                              aria-current={isCurrent ? "page" : undefined}
                              onClick={() => state.setPage(pageNum)}
                              className={`inline-flex size-10 cursor-pointer items-center justify-center rounded-md text-label transition-colors ${
                                isCurrent
                                  ? "bg-surface-elevated border border-border-strong text-text-primary"
                                  : "text-text-secondary hover:bg-surface-elevated hover:text-text-primary"
                              }`}
                            >
                              {pageNum}
                            </button>
                          );
                        },
                      )}

                      <button
                        type="button"
                        disabled={state.page >= totalPages && !state.meta.has_next}
                        onClick={() => state.setPage(state.page + 1)}
                        className="inline-flex h-10 cursor-pointer items-center justify-center rounded-md border border-border-default bg-surface-default px-3 text-label text-text-primary transition-colors hover:bg-surface-elevated disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        التالي
                      </button>
                    </nav>
                  )}
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* Floating Row Actions Menu (mMenu) */}
      {menuState && (
        <div
          ref={menuRef}
          role="menu"
          aria-label={`خيارات ${menuState.offer.name}`}
          style={{
            top: `${menuState.top}px`,
            insetInlineEnd: menuState.isRtl
              ? `${menuState.startX}px`
              : undefined,
            insetInlineStart: !menuState.isRtl
              ? `${menuState.startX}px`
              : undefined,
          }}
          className="fixed z-40 w-48 rounded-md border border-border-default bg-surface-elevated p-1.5 shadow-xl"
        >
          <Link
            href={`/merchant/products/${menuState.offer.id}${listQueryString ? `?${listQueryString}` : ""}`}
            role="menuitem"
            onClick={() => setMenuState(null)}
            className="flex h-10 w-full items-center gap-2.5 rounded-sm px-3 text-body text-text-primary transition-colors hover:bg-background-secondary"
          >
            <InfoIcon className="size-4 text-text-secondary" />
            <span>تفاصيل المنتج</span>
          </Link>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const id = menuState.offer.id;
              setMenuState(null);
              setEditingPriceId(id);
            }}
            className="flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-sm px-3 text-body text-text-primary transition-colors hover:bg-background-secondary"
          >
            <EditIcon className="size-4 text-text-secondary" />
            <span>تعديل السعر</span>
          </button>

          <Link
            href={`/merchant/products/${menuState.offer.id}/edit`}
            role="menuitem"
            onClick={() => setMenuState(null)}
            className="flex h-10 w-full items-center gap-2.5 rounded-sm px-3 text-body text-text-primary transition-colors hover:bg-background-secondary"
          >
            <FileIcon className="size-4 text-text-secondary" />
            <span>تعديل المنتج</span>
          </Link>

          {menuState.offer.availabilityStatus !== "unavailable" && (
            <>
              <div className="my-1 h-px bg-border-subtle" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  const id = menuState.offer.id;
                  setMenuState(null);
                  void handleConfirmAvailability(id, "unavailable");
                }}
                className="flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-sm px-3 text-body text-action-destructive transition-colors hover:bg-status-unavailable-surface"
              >
                <XIcon className="size-4" />
                <span>سجّل غير متوفر</span>
              </button>
            </>
          )}
        </div>
      )}

      {/* Mobile Filter Bottom Sheet */}
      <Dialog
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title="تصفية المنتجات"
        actions={
          <>
            <Button
              variant="primary"
              className="w-full md:w-auto md:flex-1"
              onClick={() => {
                state.setCategoryId(draftCategory);
                state.setAvailFilter(draftAvail);
                state.setSort(draftSort);
                setFilterSheetOpen(false);
              }}
            >
              تطبيق
            </Button>
            <Button
              variant="outline"
              className="w-full md:w-auto md:flex-1"
              onClick={() => {
                state.clearFilters();
                setFilterSheetOpen(false);
              }}
            >
              مسح الفلتر
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <Select
            label="التصنيف"
            options={categoryOptions}
            value={draftCategory}
            onChange={(e) => setDraftCategory(e.target.value)}
          />
          <Select
            label="حالة التوفر"
            options={availOptions}
            value={draftAvail}
            onChange={(e) =>
              setDraftAvail(e.target.value as ProductsAvailFilter)
            }
          />
          <Select
            label="الترتيب"
            options={sortOptions}
            value={draftSort}
            onChange={(e) => setDraftSort(e.target.value as OfferSortOption)}
          />
        </div>
      </Dialog>

      {/* Bulk Confirm Dialog (bkSum / bkRun / bkPart / bkRetry) */}
      <BulkConfirmDialog
        open={bulkDialogOpen}
        items={state.selectedItems}
        onClose={() => setBulkDialogOpen(false)}
        onRunBulkConfirm={state.runBulkConfirm}
        onComplete={(confirmedCount) => {
          setBulkDialogOpen(false);
          state.clearSelection();
          toast.success(formatBulkConfirmedToast(confirmedCount));
        }}
      />

      {/* Product Detail Drawer */}
      <ProductDetailDrawer
        open={Boolean(state.selectedOfferId)}
        onClose={state.closeDrawer}
        offer={state.drawerOffer}
        isLoading={state.drawerDetailLoading}
        historyItems={state.historyItems}
        historyHasMore={state.historyHasMore}
        historyLoading={state.historyLoading}
        historyError={state.historyError}
        onRetryHistory={state.retryHistory}
        onLoadMoreHistory={state.loadMoreHistory}
        isSavingPrice={
          Boolean(state.selectedOfferId) &&
          state.savingPriceOfferId === state.selectedOfferId
        }
        isConfirming={
          Boolean(state.selectedOfferId) &&
          state.confirmingOfferId === state.selectedOfferId
        }
        isJustConfirmed={Boolean(
          state.selectedOfferId &&
            state.justConfirmedIds[state.selectedOfferId],
        )}
        listQueryString={listQueryString}
        onSavePrice={handleSavePrice}
        onConfirmAvailability={handleConfirmAvailability}
      />
    </div>
  );
}
