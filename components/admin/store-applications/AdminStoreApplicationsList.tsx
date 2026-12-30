"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ClockSmallIcon,
  InfoIcon,
  SearchIcon,
  StoreIcon,
  XIcon,
} from "@/components/icons/MawjoodIcons";
import type { AreaDto, CategoryDto, StoreDto } from "@/components/store-application/types";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  buildDevMockAdminStores,
  getStoreDisplayFields,
  isDevMockEnabled,
  isStoreResubmitted,
  isStoreWaitingOneDay,
  STORE_STATUS_LABELS,
  summarizeVerificationCount,
  type AdminStoreItem,
  type AdminStoreStatus,
} from "@/lib/admin/storeApplications";
import { apiGet, apiGetList } from "@/lib/api/client";
import { formatArabicDateTime, formatArabicRelativeTime } from "@/lib/format/date";

type TabKey = "all" | "new" | "resubmitted" | "waiting";
type StatusFilter = "all" | AdminStoreStatus;
type SortOrder = "oldest" | "newest";

const STATUS_FILTER_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "كل الحالات" },
  { value: "pending", label: "قيد المراجعة" },
  { value: "rejected", label: "مرفوض، بانتظار التعديل" },
  { value: "approved", label: "معتمد" },
];

const SORT_OPTIONS: Array<{ value: SortOrder; label: string }> = [
  { value: "oldest", label: "الأقدم" },
  { value: "newest", label: "الأحدث" },
];

function parseTab(raw: string | null): TabKey {
  if (raw === "new" || raw === "resubmitted" || raw === "waiting") return raw;
  return "all";
}

function parseStatus(raw: string | null): StatusFilter {
  if (
    raw === "all" ||
    raw === "pending" ||
    raw === "rejected" ||
    raw === "approved" ||
    raw === "suspended"
  ) {
    return raw;
  }
  return "pending";
}

function parseSort(raw: string | null): SortOrder {
  return raw === "newest" ? "newest" : "oldest";
}

function StoreRow({
  store,
  areaName,
  categoryName,
  isSelected,
  isOldest,
  isResubmitted,
  href,
  onSelectDesktop,
}: {
  store: AdminStoreItem;
  areaName: string;
  categoryName: string;
  isSelected: boolean;
  isOldest: boolean;
  isResubmitted: boolean;
  href: string;
  onSelectDesktop: () => void;
}) {
  const router = useRouter();

  function handleClick() {
    if (typeof window !== "undefined" && window.innerWidth >= 1280) {
      onSelectDesktop();
      return;
    }
    router.push(href);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`flex w-full cursor-pointer items-center gap-3 border-t border-border-subtle px-3.5 py-3 text-start transition-colors first:border-t-0 ${
        isSelected
          ? "border-s-[3px] border-s-action-primary bg-surface-product"
          : "bg-surface-default hover:bg-surface-elevated"
      }`}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-surface-elevated text-text-primary">
        <StoreIcon className="size-5" />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-label-lg text-text-primary">
          {store.name}
        </span>
        <span className="mt-0.5 block truncate text-body-sm text-text-secondary">
          {areaName}، {categoryName}
        </span>
      </span>

      <span className="flex shrink-0 flex-col items-end gap-1.5">
        {isOldest && (
          <span className="inline-flex items-center gap-1.5 rounded-sm bg-status-outdated-surface px-2 py-0.5 text-label-sm text-status-outdated">
            <ClockSmallIcon className="size-3.5" />
            <span>الأقدم</span>
          </span>
        )}
        {isResubmitted && (
          <span className="inline-flex items-center gap-1.5 rounded-sm bg-status-info-surface px-2 py-0.5 text-label-sm text-status-info">
            <InfoIcon className="size-3.5" />
            <span>أُعيد إرساله</span>
          </span>
        )}
        <span className="text-body-sm text-text-secondary">
          {formatArabicRelativeTime(store.submitted_at)}
        </span>
      </span>
    </button>
  );
}

export function AdminStoreApplicationsList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const isMock = isDevMockEnabled(searchParams.get("mock"));
  const tab = parseTab(searchParams.get("tab"));
  const statusFilter = parseStatus(searchParams.get("status"));
  const areaFilter = searchParams.get("area") ?? "";
  const searchQuery = searchParams.get("q") ?? "";
  const sortOrder = parseSort(searchParams.get("sort"));
  const selectedParam = searchParams.get("selected") ?? "";

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const tabButtonRefs = useRef<Partial<Record<TabKey, HTMLButtonElement | null>>>({});

  useEffect(() => {
    const activeBtn = tabButtonRefs.current[tab];
    if (activeBtn) {
      activeBtn.scrollIntoView({
        behavior: "smooth",
        inline: "nearest",
        block: "nearest",
      });
    }
  }, [tab]);

  function updateParams(patch: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === "") {
        params.delete(k);
      } else {
        params.set(k, v);
      }
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const areasQuery = useQuery<AreaDto[]>({
    queryKey: ["public", "areas"],
    staleTime: 10 * 60 * 1000,
    enabled: !isMock,
    queryFn: () => apiGet<AreaDto[]>("/areas"),
  });

  const categoriesQuery = useQuery<CategoryDto[]>({
    queryKey: ["public", "categories", "tree"],
    staleTime: 10 * 60 * 1000,
    enabled: !isMock,
    queryFn: () =>
      apiGet<CategoryDto[]>("/categories", { query: { tree: true } }),
  });

  const mockStoresQuery = useQuery<AdminStoreItem[]>({
    queryKey: ["admin", "stores", "mock"],
    enabled: isMock,
    staleTime: Infinity,
    initialData: isMock ? buildDevMockAdminStores : undefined,
    queryFn: () => buildDevMockAdminStores(),
  });

  const realStoresQuery = useQuery<AdminStoreItem[]>({
    queryKey: ["admin", "stores", "list", statusFilter, areaFilter],
    enabled: !isMock,
    staleTime: 30_000,
    queryFn: async () => {
      const res = await apiGetList<StoreDto>("/admin/stores", {
        query: {
          page: 1,
          limit: 100,
          ...(statusFilter !== "all" ? { status: statusFilter } : {}),
          ...(areaFilter ? { area_id: areaFilter } : {}),
        },
      });
      return res.data;
    },
  });

  const areas = useMemo<AreaDto[]>(() => {
    if (isMock) {
      return [
        {
          id: "mock-area-nasr",
          name_ar: "النصر",
          name_en: "Al-Nasr",
          city: "Gaza City",
          enabled: true,
          created_at: "",
          updated_at: "",
        },
        {
          id: "mock-area-tal",
          name_ar: "تل الهوا",
          name_en: "Tal Al-Hawa",
          city: "Gaza City",
          enabled: true,
          created_at: "",
          updated_at: "",
        },
        {
          id: "mock-area-rimal",
          name_ar: "الرمال",
          name_en: "Al-Rimal",
          city: "Gaza City",
          enabled: true,
          created_at: "",
          updated_at: "",
        },
        {
          id: "mock-area-radwan",
          name_ar: "الشيخ رضوان",
          name_en: "Sheikh Radwan",
          city: "Gaza City",
          enabled: true,
          created_at: "",
          updated_at: "",
        },
      ];
    }
    return areasQuery.data ?? [];
  }, [areasQuery.data, isMock]);

  const categories = useMemo(
    () => (isMock ? [] : categoriesQuery.data ?? []),
    [categoriesQuery.data, isMock],
  );

  const rawStores = useMemo<AdminStoreItem[]>(() => {
    if (isMock) {
      const list = mockStoresQuery.data ?? [];
      return list.filter((s) => {
        if (statusFilter !== "all" && s.status !== statusFilter) return false;
        if (areaFilter && s.area_id !== areaFilter) return false;
        return true;
      });
    }
    return realStoresQuery.data ?? [];
  }, [areaFilter, isMock, mockStoresQuery.data, realStoresQuery.data, statusFilter]);

  const searchedAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? rawStores.filter((s) => s.name.toLowerCase().includes(q))
      : rawStores;

    return filtered.slice().sort((a, b) => {
      const ta = new Date(a.submitted_at).getTime() || 0;
      const tb = new Date(b.submitted_at).getTime() || 0;
      return sortOrder === "oldest" ? ta - tb : tb - ta;
    });
  }, [rawStores, searchQuery, sortOrder]);

  const counts = useMemo(() => {
    let newCount = 0;
    let resubmittedCount = 0;
    let waitingCount = 0;

    for (const s of searchedAndSorted) {
      if (isStoreResubmitted(s)) {
        resubmittedCount += 1;
      } else {
        newCount += 1;
      }
      if (isStoreWaitingOneDay(s.submitted_at)) {
        waitingCount += 1;
      }
    }

    return {
      all: searchedAndSorted.length,
      new: newCount,
      resubmitted: resubmittedCount,
      waiting: waitingCount,
    };
  }, [searchedAndSorted]);

  const tabFiltered = useMemo(() => {
    switch (tab) {
      case "new":
        return searchedAndSorted.filter((s) => !isStoreResubmitted(s));
      case "resubmitted":
        return searchedAndSorted.filter((s) => isStoreResubmitted(s));
      case "waiting":
        return searchedAndSorted.filter((s) =>
          isStoreWaitingOneDay(s.submitted_at),
        );
      default:
        return searchedAndSorted;
    }
  }, [searchedAndSorted, tab]);

  const grouped = useMemo(() => {
    const waiting = tabFiltered.filter((s) =>
      isStoreWaitingOneDay(s.submitted_at),
    );
    const today = tabFiltered.filter(
      (s) => !isStoreWaitingOneDay(s.submitted_at),
    );
    return { waiting, today };
  }, [tabFiltered]);

  const selectedStore = useMemo(() => {
    if (tabFiltered.length === 0) return null;
    return (
      tabFiltered.find((s) => s.id === selectedParam) ?? tabFiltered[0]
    );
  }, [selectedParam, tabFiltered]);

  const selectedAreaObj = areas.find((a) => a.id === areaFilter);
  const hasCustomFilters =
    statusFilter !== "pending" ||
    Boolean(areaFilter) ||
    Boolean(searchQuery.trim()) ||
    tab !== "all";

  const activeChips: Array<{
    key: string;
    label: string;
    onClear: () => void;
  }> = [];
  if (statusFilter !== "pending") {
    const statusLabel =
      STATUS_FILTER_OPTIONS.find((o) => o.value === statusFilter)?.label ??
      statusFilter;
    activeChips.push({
      key: "status",
      label: `الحالة: ${statusLabel}`,
      onClear: () => updateParams({ status: null, selected: null }),
    });
  }
  if (areaFilter) {
    activeChips.push({
      key: "area",
      label: `المنطقة: ${selectedAreaObj?.name_ar ?? areaFilter}`,
      onClear: () => updateParams({ area: null, selected: null }),
    });
  }
  if (searchQuery.trim()) {
    activeChips.push({
      key: "q",
      label: `البحث: ${searchQuery.trim()}`,
      onClear: () => updateParams({ q: null, selected: null }),
    });
  }

  function clearAllFilters() {
    updateParams({
      tab: null,
      status: null,
      area: null,
      q: null,
      sort: null,
      selected: null,
    });
  }

  function buildCaseHref(storeId: string): string {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("selected");
    const qs = params.toString();
    return qs
      ? `/admin/store-applications/${storeId}?${qs}`
      : `/admin/store-applications/${storeId}`;
  }

  const isLoading = !isMock && realStoresQuery.isLoading;
  const isError = !isMock && realStoresQuery.isError;
  const oldestId =
    sortOrder === "oldest" && tabFiltered.length > 0
      ? tabFiltered[0].id
      : null;

  const selectedMeta = selectedStore
    ? getStoreDisplayFields(selectedStore, areas, categories)
    : null;

  const countWord =
    counts.all === 1
      ? "طلب واحد بانتظار المراجعة"
      : counts.all >= 3 && counts.all <= 10
        ? `${counts.all} طلبات بانتظار المراجعة`
        : `${counts.all} طلب بانتظار المراجعة`;

  const tabs: Array<{ key: TabKey; label: string; count: number }> = [
    { key: "all", label: "الكل", count: counts.all },
    { key: "new", label: "جديدة", count: counts.new },
    { key: "resubmitted", label: "أُعيد إرسالها", count: counts.resubmitted },
    { key: "waiting", label: "انتظر يوم أو أكثر", count: counts.waiting },
  ];

  const appliedNames: string[] = [];
  if (statusFilter !== "pending") appliedNames.push("الحالة");
  if (areaFilter) appliedNames.push("المنطقة");
  if (searchQuery.trim()) appliedNames.push("البحث");

  return (
    <div className="flex w-full flex-col gap-5 xl:flex-row xl:items-start">
      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <div className="flex flex-col gap-1 text-start">
          <h2 className="text-h1 text-text-primary">
            {statusFilter === "pending" && !isLoading
              ? countWord
              : "طلبات المتاجر"}
          </h2>
          <p className="text-body text-text-secondary">
            {appliedNames.length > 0 && tabFiltered.length === 0
              ? `الفلاتر المطبّقة: ${appliedNames.join(" و")}.`
              : "الأقدم أولاً. المتجر ما بيظهر للناس قبل الاعتماد."}
          </p>
        </div>

        {/* Tabs */}
        <div className="scrollbar-none flex w-full items-center gap-2 overflow-x-auto border-b border-border-subtle">
          {tabs.map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                ref={(el) => {
                  tabButtonRefs.current[item.key] = el;
                }}
                type="button"
                onClick={() =>
                  updateParams({
                    tab: item.key === "all" ? null : item.key,
                    selected: null,
                  })
                }
                className={`flex h-11 shrink-0 cursor-pointer items-center gap-2 px-3 whitespace-nowrap transition-colors ${
                  active
                    ? "border-b-[3px] border-action-primary text-text-primary"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                <span className="text-label-lg">{item.label}</span>
                <span className="text-body-sm text-text-secondary">
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search + Filters row */}
        <div className="flex w-full flex-wrap items-center gap-2">
          <div className="flex h-11 min-w-[200px] flex-1 items-center gap-2.5 rounded-md border border-border-default bg-surface-field px-3.5 focus-within:border-2 focus-within:border-border-focused">
            <SearchIcon className="size-5 shrink-0 text-text-secondary" />
            <input
              type="search"
              aria-label="ابحث باسم المتجر"
              placeholder="ابحث باسم المتجر"
              value={searchQuery}
              onChange={(e) =>
                updateParams({
                  q: e.target.value || null,
                  selected: null,
                })
              }
              className="min-w-0 flex-1 bg-transparent text-start text-body text-text-field placeholder:text-text-field-placeholder focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
            />
          </div>

          {/* Mobile filter sheet trigger */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setMobileFiltersOpen(true)}
            className="md:hidden"
          >
            الفلاتر
          </Button>

          {/* Desktop/Tablet inline selects */}
          <div className="hidden items-center gap-2 md:flex">
            <select
              aria-label="تصفية حسب الحالة"
              value={statusFilter}
              onChange={(e) =>
                updateParams({
                  status: e.target.value === "pending" ? null : e.target.value,
                  selected: null,
                })
              }
              className="h-11 cursor-pointer rounded-md border border-border-default bg-surface-default px-3 text-label text-text-primary focus:outline-none"
            >
              {STATUS_FILTER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  الحالة: {opt.label}
                </option>
              ))}
            </select>

            <select
              aria-label="تصفية حسب المنطقة"
              value={areaFilter}
              onChange={(e) =>
                updateParams({
                  area: e.target.value || null,
                  selected: null,
                })
              }
              className="h-11 cursor-pointer rounded-md border border-border-default bg-surface-default px-3 text-label text-text-primary focus:outline-none"
            >
              <option value="">كل المناطق</option>
              {areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name_ar}
                </option>
              ))}
            </select>

            <select
              aria-label="الترتيب"
              value={sortOrder}
              onChange={(e) =>
                updateParams({
                  sort: e.target.value === "oldest" ? null : e.target.value,
                })
              }
              className="h-11 cursor-pointer rounded-md border border-border-default bg-surface-default px-3 text-label text-text-primary focus:outline-none"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  الترتيب: {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Applied filter chips (saOn) */}
        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {activeChips.map((chip) => (
              <span
                key={chip.key}
                className="inline-flex items-center gap-1.5 rounded-full border border-border-default bg-surface-elevated px-3 py-1 text-body-sm text-text-primary"
              >
                <span>{chip.label}</span>
                <button
                  type="button"
                  onClick={chip.onClear}
                  aria-label={`إزالة فلتر ${chip.label}`}
                  className="inline-flex size-5 cursor-pointer items-center justify-center rounded-full text-text-secondary hover:bg-surface-default hover:text-text-primary"
                >
                  <XIcon className="size-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* States & List */}
        {isLoading ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-16 w-full rounded-md" />
            <Skeleton className="h-16 w-full rounded-md" />
            <Skeleton className="h-16 w-full rounded-md" />
          </div>
        ) : isError ? (
          <div className="rounded-md border border-border-subtle bg-surface-default p-6">
            <ErrorState
              title="ما قدرنا نحمّل طلبات المتاجر"
              description="افحص اتصالك وحاول مرة ثانية."
              onRetry={() => void realStoresQuery.refetch()}
            />
          </div>
        ) : tabFiltered.length === 0 ? (
          <div className="rounded-md border border-border-subtle bg-surface-default p-6">
            {hasCustomFilters ? (
              <EmptyState
                icon={<StoreIcon className="size-6" />}
                title="ما في طلبات بهالفلاتر"
                description={
                  statusFilter !== "pending" || areaFilter
                    ? `ما في طلب${statusFilter !== "all" ? ` بحالة ${STORE_STATUS_LABELS[statusFilter]}` : ""}${selectedAreaObj ? ` بمنطقة ${selectedAreaObj.name_ar}` : ""}.`
                    : "جرّب تغيير الفلاتر أو مسح البحث."
                }
                actionLabel="مسح الفلاتر"
                onAction={clearAllFilters}
              />
            ) : (
              <EmptyState
                icon={<StoreIcon className="size-6" />}
                title="ما في طلبات بانتظار المراجعة"
                description="أول ما يبعت تاجر طلب جديد بيظهر هون."
                actionLabel="رجوع للنظرة العامة"
                actionHref="/admin"
              />
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {grouped.waiting.length > 0 && (
              <section className="overflow-hidden rounded-md border border-border-subtle bg-surface-default">
                <div className="flex h-[52px] items-center justify-between px-4">
                  <h3 className="text-h3 text-text-primary">
                    انتظر يوم أو أكثر
                  </h3>
                  <span className="text-label-lg text-text-link">
                    {grouped.waiting.length}
                  </span>
                </div>
                {grouped.waiting.map((store) => {
                  const meta = getStoreDisplayFields(store, areas, categories);
                  return (
                    <StoreRow
                      key={store.id}
                      store={store}
                      areaName={meta.areaName}
                      categoryName={meta.shortCategory}
                      isSelected={selectedStore?.id === store.id}
                      isOldest={oldestId === store.id}
                      isResubmitted={isStoreResubmitted(store)}
                      href={buildCaseHref(store.id)}
                      onSelectDesktop={() =>
                        updateParams({ selected: store.id })
                      }
                    />
                  );
                })}
              </section>
            )}

            {grouped.today.length > 0 && (
              <section className="overflow-hidden rounded-md border border-border-subtle bg-surface-default">
                <div className="flex h-[52px] items-center justify-between px-4">
                  <h3 className="text-h3 text-text-primary">وصل اليوم</h3>
                  <span className="text-label-lg text-text-link">
                    {grouped.today.length}
                  </span>
                </div>
                {grouped.today.map((store) => {
                  const meta = getStoreDisplayFields(store, areas, categories);
                  return (
                    <StoreRow
                      key={store.id}
                      store={store}
                      areaName={meta.areaName}
                      categoryName={meta.shortCategory}
                      isSelected={selectedStore?.id === store.id}
                      isOldest={oldestId === store.id}
                      isResubmitted={isStoreResubmitted(store)}
                      href={buildCaseHref(store.id)}
                      onSelectDesktop={() =>
                        updateParams({ selected: store.id })
                      }
                    />
                  );
                })}
              </section>
            )}
          </div>
        )}
      </div>

      {/* Desktop Preview Panel (>= 1280px) */}
      {selectedStore && selectedMeta && (
        <aside className="hidden w-[400px] shrink-0 flex-col gap-3.5 rounded-md border border-border-subtle bg-surface-default p-5 xl:flex">
          <div className="flex flex-col gap-1 text-start">
            <h3 className="text-h2 text-text-primary">{selectedStore.name}</h3>
            <p className="text-body text-text-secondary">
              وصل الطلب {formatArabicDateTime(selectedStore.submitted_at)}
            </p>
          </div>

          {selectedMeta.imageUrl && (
            <div className="h-[180px] w-full overflow-hidden rounded-md border border-border-subtle bg-surface-product">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={selectedMeta.imageUrl}
                alt={selectedStore.name}
                className="size-full object-cover"
              />
            </div>
          )}

          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-3 text-body">
              <span className="text-text-secondary">الفئة</span>
              <span className="text-label text-text-primary">
                {selectedMeta.categoryLabel}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 text-body">
              <span className="text-text-secondary">المنطقة</span>
              <span className="text-label text-text-primary">
                {selectedMeta.areaName}،{" "}
                {selectedMeta.areaEnabled ? "مفعّلة" : "معطّلة"}
              </span>
            </div>
            {selectedMeta.address && (
              <div className="flex items-center justify-between gap-3 text-body">
                <span className="text-text-secondary">العنوان</span>
                <span className="text-label text-text-primary">
                  {selectedMeta.address}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between gap-3 text-body">
              <span className="text-text-secondary">واتساب</span>
              <span className="text-label text-text-primary" dir="ltr">
                {selectedMeta.whatsappDisplay}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 text-body">
              <span className="text-text-secondary">الدوام</span>
              <span className="text-label text-text-primary">
                {selectedMeta.hoursSummary}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 text-body">
              <span className="text-text-secondary">التحقق</span>
              <span className="text-label text-text-primary">
                {summarizeVerificationCount(selectedMeta.notes)}
              </span>
            </div>
          </div>

          <Link
            href={buildCaseHref(selectedStore.id)}
            onMouseEnter={() => {
              if (!isMock) {
                queryClient.setQueryData(
                  ["admin", "store", selectedStore.id],
                  selectedStore,
                );
              }
            }}
            className="inline-flex h-12 w-full items-center justify-center rounded-md bg-action-primary px-4 text-button text-action-on-primary transition-colors hover:bg-action-primary-hover active:bg-action-primary-pressed"
          >
            فتح الطلب
          </Link>
        </aside>
      )}

      {/* Mobile Filter Sheet */}
      <Dialog
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        title="تصفية الطلبات"
        actions={
          <>
            <Button
              variant="primary"
              className="flex-1"
              onClick={() => setMobileFiltersOpen(false)}
            >
              تطبيق
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => {
                clearAllFilters();
                setMobileFiltersOpen(false);
              }}
            >
              مسح الكل
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <Select
            label="الحالة"
            value={statusFilter}
            onChange={(e) =>
              updateParams({
                status: e.target.value === "pending" ? null : e.target.value,
                selected: null,
              })
            }
            options={STATUS_FILTER_OPTIONS}
          />
          <Select
            label="المنطقة"
            value={areaFilter}
            onChange={(e) =>
              updateParams({
                area: e.target.value || null,
                selected: null,
              })
            }
            options={[
              { value: "", label: "كل المناطق" },
              ...areas.map((a) => ({ value: a.id, label: a.name_ar })),
            ]}
          />
          <Select
            label="الترتيب"
            value={sortOrder}
            onChange={(e) =>
              updateParams({
                sort: e.target.value === "oldest" ? null : e.target.value,
              })
            }
            options={SORT_OPTIONS}
          />
        </div>
      </Dialog>
    </div>
  );
}
