"use client";

import { useQuery } from "@tanstack/react-query";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiGet, ApiError, type ApiMeta } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import {
  parseMockFailMode,
  useBulkConfirmAvailability,
  useCategories,
  useConfirmAvailability,
  useOfferDetail,
  useOfferHistory,
  useOffers,
  useUpdateOfferPrice,
  type FlatCategoryOption,
  type MerchantOfferItem,
  type OfferFreshnessFilter,
  type OfferHistoryTimelineItem,
  type OfferSortOption,
} from "@/lib/merchant/offers";
import {
  createInitialProductsMockState,
  MOCK_PRODUCT_CATEGORIES,
  parseProductsMockMode,
  type MockProductsStoreState,
} from "@/lib/merchant/productsMock";
import { isDevMockMode } from "@/lib/mock/guard";

type MerchantDashboardDto =
  components["schemas"]["MerchantDashboardResponseDto"];

export type ProductsTab =
  | "all"
  | "needs_confirmation"
  | "available"
  | "unavailable";

export type ProductsAvailFilter =
  | "all"
  | "available"
  | "unavailable"
  | "stale"
  | "unconfirmed";

export type ProductsTabCounts = {
  all: number;
  needsConfirmation: number;
  available: number;
  unavailable: number;
};

const PAGE_LIMIT = 8;
/** What ?mock=net shows. */
const MOCK_NET_ERROR = new ApiError({ status: 0, code: "NETWORK_ERROR", message: "" });

function parseTabParam(
  rawTab: string | null,
  rawFreshness: string | null,
): ProductsTab {
  if (rawFreshness === "needs_confirmation" || rawTab === "needs_confirmation") {
    return "needs_confirmation";
  }
  if (rawTab === "available" || rawTab === "unavailable") {
    return rawTab;
  }
  return "all";
}

function parseAvailParam(raw: string | null): ProductsAvailFilter {
  if (
    raw === "available" ||
    raw === "unavailable" ||
    raw === "stale" ||
    raw === "unconfirmed"
  ) {
    return raw;
  }
  return "all";
}

function parseSortParam(raw: string | null): OfferSortOption {
  if (
    raw === "recently_updated" ||
    raw === "price_asc" ||
    raw === "name"
  ) {
    return raw;
  }
  return "oldest_confirmation";
}

function parsePageParam(raw: string | null): number {
  const num = Number(raw);
  if (!Number.isInteger(num) || num < 1) return 1;
  return num;
}

export function useMyProducts() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const hasAnyDevMock = isDevMockMode(searchParams);
  const mockMode =
    parseProductsMockMode(searchParams.get("mock")) ??
    (hasAnyDevMock ? "1" : null);
  const mockFail = parseMockFailMode(searchParams.get("mockFail"));
  const isMocked = Boolean(mockMode);

  const tab = parseTabParam(
    searchParams.get("tab"),
    searchParams.get("freshness"),
  );
  const urlQuery = searchParams.get("q") ?? "";
  const categoryId = searchParams.get("category_id") ?? "";
  const availFilter = parseAvailParam(searchParams.get("avail"));
  const sort = parseSortParam(searchParams.get("sort"));
  const page = parsePageParam(searchParams.get("page"));

  const [searchDraft, setSearchDraft] = useState<{
    baseUrlQuery: string;
    value: string;
  } | null>(null);
  const [debouncedDraft, setDebouncedDraft] = useState<{
    baseUrlQuery: string;
    value: string;
  } | null>(null);
  const searchInput =
    searchDraft && searchDraft.baseUrlQuery === urlQuery
      ? searchDraft.value
      : urlQuery;
  const debouncedQuery =
    debouncedDraft && debouncedDraft.baseUrlQuery === urlQuery
      ? debouncedDraft.value
      : urlQuery;

  const setSearchInput = useCallback(
    (nextVal: string) => {
      setSearchDraft({ baseUrlQuery: urlQuery, value: nextVal });
    },
    [urlQuery],
  );

  // ?offer=<id> opens that product's drawer (links from notifications).
  const offerParam = searchParams.get("offer");
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(
    offerParam,
  );
  const [seenOfferParam, setSeenOfferParam] = useState(offerParam);
  if (offerParam !== seenOfferParam) {
    setSeenOfferParam(offerParam);
    if (offerParam) setSelectedOfferId(offerParam);
  }
  const [selectedIdMap, setSelectedIdMap] = useState<Record<string, boolean>>(
    {},
  );
  const [historyLimit, setHistoryLimit] = useState(10);
  const [justConfirmedIds, setJustConfirmedIds] = useState<
    Record<string, boolean>
  >({});

  const [mockOverrides, setMockOverrides] = useState<
    Record<string, MockProductsStoreState>
  >({});
  const [clearedMockNet, setClearedMockNet] = useState(false);

  const mockState = useMemo(() => {
    if (!mockMode) return null;
    return mockOverrides[mockMode] ?? createInitialProductsMockState(mockMode);
  }, [mockMode, mockOverrides]);

  const updateMockState = useCallback(
    (updater: (prev: MockProductsStoreState) => MockProductsStoreState) => {
      if (!mockMode) return;
      setMockOverrides((prev) => {
        const current = prev[mockMode] ?? createInitialProductsMockState(mockMode);
        return {
          ...prev,
          [mockMode]: updater(current),
        };
      });
    },
    [mockMode],
  );

  const updateUrlParams = useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      next.delete("freshness");

      for (const [key, val] of Object.entries(updates)) {
        if (val === null || val === "") {
          next.delete(key);
        } else {
          next.set(key, val);
        }
      }

      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  // Debounce search input -> URL & query (300ms)
  useEffect(() => {
    if (searchInput === urlQuery) return;
    const timer = window.setTimeout(() => {
      setSelectedIdMap({});
      setDebouncedDraft({ baseUrlQuery: urlQuery, value: searchInput });
      updateUrlParams({
        q: searchInput.trim() || null,
        page: null,
      });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, updateUrlParams, urlQuery]);

  const setTab = useCallback(
    (nextTab: ProductsTab) => {
      setSelectedIdMap({});
      updateUrlParams({
        tab: nextTab === "all" ? null : nextTab,
        avail: null,
        page: null,
      });
    },
    [updateUrlParams],
  );

  const setCategoryId = useCallback(
    (nextCatId: string) => {
      setSelectedIdMap({});
      updateUrlParams({
        category_id: nextCatId || null,
        page: null,
      });
    },
    [updateUrlParams],
  );

  const setAvailFilter = useCallback(
    (nextAvail: ProductsAvailFilter) => {
      setSelectedIdMap({});
      updateUrlParams({
        avail: nextAvail === "all" ? null : nextAvail,
        page: null,
      });
    },
    [updateUrlParams],
  );

  const setSort = useCallback(
    (nextSort: OfferSortOption) => {
      setSelectedIdMap({});
      updateUrlParams({
        sort: nextSort === "oldest_confirmation" ? null : nextSort,
        page: null,
      });
    },
    [updateUrlParams],
  );

  const setPage = useCallback(
    (nextPage: number) => {
      setSelectedIdMap({});
      updateUrlParams({
        page: nextPage <= 1 ? null : String(nextPage),
      });
    },
    [updateUrlParams],
  );

  const clearFilters = useCallback(() => {
    setSelectedIdMap({});
    updateUrlParams({
      category_id: null,
      avail: null,
      sort: null,
      page: null,
    });
  }, [updateUrlParams]);

  const clearSearch = useCallback(() => {
    setSelectedIdMap({});
    setSearchDraft(null);
    setDebouncedDraft(null);
    updateUrlParams({
      q: null,
      page: null,
    });
  }, [updateUrlParams]);

  const clearAllFiltersAndSearch = useCallback(() => {
    setSelectedIdMap({});
    setSearchDraft(null);
    setDebouncedDraft(null);
    updateUrlParams({
      tab: null,
      q: null,
      category_id: null,
      avail: null,
      sort: null,
      page: null,
    });
  }, [updateUrlParams]);

  // Map UI tab + avail filter into API query params
  const resolvedApiFilter = useMemo<{
    freshness?: OfferFreshnessFilter;
    availability_status?: "available" | "unavailable";
  }>(() => {
    let freshness: OfferFreshnessFilter | undefined;
    let availability_status: "available" | "unavailable" | undefined;

    if (tab === "needs_confirmation") {
      freshness = "needs_confirmation";
    } else if (tab === "available") {
      availability_status = "available";
    } else if (tab === "unavailable") {
      availability_status = "unavailable";
    }

    if (availFilter === "available") {
      availability_status = "available";
    } else if (availFilter === "unavailable") {
      availability_status = "unavailable";
    } else if (availFilter === "stale") {
      freshness = "stale";
    } else if (availFilter === "unconfirmed") {
      freshness = "unconfirmed";
    }

    return { freshness, availability_status };
  }, [availFilter, tab]);

  const liveEnabled = !isMocked;

  const dashboardQuery = useQuery<MerchantDashboardDto>({
    queryKey: ["merchant", "dashboard"],
    enabled: liveEnabled,
    staleTime: 30_000,
    queryFn: () => apiGet<MerchantDashboardDto>("/merchant/dashboard"),
  });

  const categoriesQuery = useCategories(liveEnabled);

  const offersQuery = useOffers(
    {
      page,
      limit: PAGE_LIMIT,
      q: debouncedQuery.trim() || undefined,
      category_id: categoryId || undefined,
      freshness: resolvedApiFilter.freshness,
      availability_status: resolvedApiFilter.availability_status,
      sort,
    },
    { enabled: liveEnabled },
  );

  const detailQuery = useOfferDetail(selectedOfferId, {
    enabled: liveEnabled && Boolean(selectedOfferId),
  });

  const historyQuery = useOfferHistory(
    selectedOfferId,
    historyLimit,
    liveEnabled && Boolean(selectedOfferId),
  );

  const priceMutation = useUpdateOfferPrice({
    isMocked,
    mockFail,
    onMockMutate: (offerId, priceNis) => {
      const snapshot = mockState;
      const nowIso = new Date().toISOString();
      updateMockState((prev) => {
        const current = prev.items.find((i) => i.id === offerId);
        const nextHistoryItem: OfferHistoryTimelineItem = {
          id: `h-p-edit-${Date.now()}`,
          kind: "price",
          timestamp: nowIso,
          priceNis,
          previousPriceNis: current?.priceNis,
          label: `السعر صار ${priceNis} شيكل`,
          sourceLabel: "تعديل من اللوحة",
          mockTimeLabel: "الآن",
        };
        return {
          items: prev.items.map((item) =>
            item.id === offerId
              ? {
                  ...item,
                  priceNis,
                  updatedAt: nowIso,
                  priceUpdatedAt: nowIso,
                  mockPriceLabel: "السعر الآن",
                }
              : item,
          ),
          histories: {
            ...prev.histories,
            [offerId]: [nextHistoryItem, ...(prev.histories[offerId] ?? [])],
          },
        };
      });
      return snapshot;
    },
    onMockRollback: (snapshot) => {
      if (mockMode && snapshot) {
        setMockOverrides((prev) => ({
          ...prev,
          [mockMode]: snapshot as MockProductsStoreState,
        }));
      }
    },
  });

  const confirmMutation = useConfirmAvailability({
    isMocked,
    mockFail,
    onMockMutate: (offerId, availabilityStatus) => {
      const snapshot = mockState;
      const nowIso = new Date().toISOString();
      updateMockState((prev) => {
        const nextHistoryItem: OfferHistoryTimelineItem = {
          id: `h-a-conf-${Date.now()}`,
          kind: "availability",
          timestamp: nowIso,
          availabilityStatus,
          label:
            availabilityStatus === "available"
              ? "تأكد التوفر"
              : "صار غير متوفر",
          sourceLabel: "من صفحة منتجاتي",
          mockTimeLabel: "الآن",
        };
        return {
          items: prev.items.map((item) =>
            item.id === offerId
              ? {
                  ...item,
                  availabilityStatus,
                  freshnessTier:
                    availabilityStatus === "available"
                      ? "fresh"
                      : item.freshnessTier,
                  lastConfirmedAt: nowIso,
                  mockConfirmLabel: "الآن",
                }
              : item,
          ),
          histories: {
            ...prev.histories,
            [offerId]: [nextHistoryItem, ...(prev.histories[offerId] ?? [])],
          },
        };
      });
      return snapshot;
    },
    onMockRollback: (snapshot) => {
      if (mockMode && snapshot) {
        setMockOverrides((prev) => ({
          ...prev,
          [mockMode]: snapshot as MockProductsStoreState,
        }));
      }
    },
  });

  const confirmAvailability = useCallback(
    async ({
      offerId,
      availabilityStatus,
    }: {
      offerId: string;
      availabilityStatus: "available" | "unavailable";
    }) => {
      await confirmMutation.mutateAsync({ offerId, availabilityStatus });
      if (availabilityStatus === "available") {
        setJustConfirmedIds((prev) => ({ ...prev, [offerId]: true }));
        window.setTimeout(() => {
          setJustConfirmedIds((prev) => {
            const next = { ...prev };
            delete next[offerId];
            return next;
          });
        }, 1500);
      }
    },
    [confirmMutation],
  );

  const bulkConfirmMutation = useBulkConfirmAvailability({
    isMocked,
    mockFail,
    onMockSuccess: (succeededIds, confirmedAt) => {
      const succeededLookup = new Set(succeededIds);
      updateMockState((prev) => {
        const nextHistories = { ...prev.histories };
        for (const id of succeededIds) {
          const entry: OfferHistoryTimelineItem = {
            id: `h-bulk-${id}-${Date.now()}`,
            kind: "availability",
            timestamp: confirmedAt,
            availabilityStatus: "available",
            label: "تأكد التوفر",
            sourceLabel: "تأكيد جماعي",
            mockTimeLabel: "الآن",
          };
          nextHistories[id] = [entry, ...(nextHistories[id] ?? [])];
        }
        return {
          items: prev.items.map((item) =>
            succeededLookup.has(item.id)
              ? {
                  ...item,
                  availabilityStatus: "available",
                  freshnessTier: "fresh",
                  lastConfirmedAt: confirmedAt,
                  mockConfirmLabel: "الآن",
                }
              : item,
          ),
          histories: nextHistories,
        };
      });
    },
  });

  const openDrawer = useCallback((offerId: string) => {
    setHistoryLimit(10);
    setSelectedOfferId(offerId);
  }, []);

  const closeDrawer = useCallback(() => {
    setSelectedOfferId(null);
    if (offerParam) updateUrlParams({ offer: null });
  }, [offerParam, updateUrlParams]);

  const loadMoreHistory = useCallback(() => {
    setHistoryLimit((prev) => prev + 10);
  }, []);

  // Mock filtering/sorting/pagination
  const mockProcessed = useMemo(() => {
    if (!mockState) return null;
    const all = mockState.items;

    const counts: ProductsTabCounts = {
      all: all.length,
      needsConfirmation: all.filter(
        (i) =>
          i.availabilityStatus === "available" &&
          (i.freshnessTier === "stale" || i.freshnessTier === "unconfirmed"),
      ).length,
      available: all.filter((i) => i.availabilityStatus === "available").length,
      unavailable: all.filter((i) => i.availabilityStatus === "unavailable")
        .length,
    };

    const qNorm = debouncedQuery.trim().toLowerCase();

    const filtered = all.filter((item) => {
      if (tab === "needs_confirmation") {
        if (
          item.availabilityStatus !== "available" ||
          item.freshnessTier === "fresh"
        ) {
          return false;
        }
      } else if (tab === "available") {
        if (item.availabilityStatus !== "available") return false;
      } else if (tab === "unavailable") {
        if (item.availabilityStatus !== "unavailable") return false;
      }

      if (categoryId && item.categoryId !== categoryId) {
        return false;
      }

      if (availFilter === "available" && item.availabilityStatus !== "available") {
        return false;
      }
      if (
        availFilter === "unavailable" &&
        item.availabilityStatus !== "unavailable"
      ) {
        return false;
      }
      if (availFilter === "stale" && item.freshnessTier !== "stale") {
        return false;
      }
      if (
        availFilter === "unconfirmed" &&
        item.freshnessTier !== "unconfirmed"
      ) {
        return false;
      }

      if (qNorm) {
        const hay =
          `${item.name} ${item.specLine} ${item.categoryName}`.toLowerCase();
        if (!hay.includes(qNorm)) return false;
      }

      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      if (sort === "recently_updated") {
        return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
      }
      if (sort === "price_asc") {
        return a.priceNis - b.priceNis;
      }
      if (sort === "name") {
        return a.name.localeCompare(b.name, "ar");
      }
      // oldest_confirmation default
      return Date.parse(a.lastConfirmedAt) - Date.parse(b.lastConfirmedAt);
    });

    const total = sorted.length;
    const start = (page - 1) * PAGE_LIMIT;
    const pageItems = sorted.slice(start, start + PAGE_LIMIT);
    const meta: ApiMeta = {
      page,
      limit: PAGE_LIMIT,
      total,
      has_next: start + PAGE_LIMIT < total,
    };

    const drawerOffer = selectedOfferId
      ? (all.find((i) => i.id === selectedOfferId) ?? null)
      : null;

    const fullHistory = selectedOfferId
      ? (mockState.histories[selectedOfferId] ?? [])
      : [];

    return {
      counts,
      items: pageItems,
      meta,
      drawerOffer,
      historyItems: fullHistory.slice(0, historyLimit),
      historyHasMore: fullHistory.length > historyLimit,
    };
  }, [
    availFilter,
    categoryId,
    debouncedQuery,
    historyLimit,
    mockState,
    page,
    selectedOfferId,
    sort,
    tab,
  ]);

  const categories: FlatCategoryOption[] = isMocked
    ? MOCK_PRODUCT_CATEGORIES
    : (categoriesQuery.data ?? []);

  const liveCounts: ProductsTabCounts | null = useMemo(() => {
    const dc = dashboardQuery.data?.counts;
    if (!dc) return null;
    return {
      all: dc.offers_total,
      needsConfirmation: dc.needs_confirmation,
      available: Math.max(0, dc.offers_total - dc.unavailable),
      unavailable: dc.unavailable,
    };
  }, [dashboardQuery.data?.counts]);

  const items = useMemo(
    () =>
      isMocked
        ? (mockProcessed?.items ?? [])
        : (offersQuery.data?.items ?? []),
    [isMocked, mockProcessed?.items, offersQuery.data],
  );

  const meta: ApiMeta = isMocked
    ? (mockProcessed?.meta ?? {
        page: 1,
        limit: PAGE_LIMIT,
        total: 0,
        has_next: false,
      })
    : (offersQuery.data?.meta ?? {
        page,
        limit: PAGE_LIMIT,
        total: 0,
        has_next: false,
      });

  const tabCounts = isMocked ? (mockProcessed?.counts ?? null) : liveCounts;

  const listOfferMatch = useMemo(
    () => items.find((i) => i.id === selectedOfferId) ?? null,
    [items, selectedOfferId],
  );

  const drawerOffer: MerchantOfferItem | null = isMocked
    ? (mockProcessed?.drawerOffer ?? null)
    : (detailQuery.data ?? listOfferMatch);

  const historyItems: OfferHistoryTimelineItem[] = isMocked
    ? (mockProcessed?.historyItems ?? [])
    : (historyQuery.data?.items ?? []);

  const historyHasMore = isMocked
    ? Boolean(mockProcessed?.historyHasMore)
    : Boolean(historyQuery.data?.hasMore);

  const isLoading = isMocked ? mockMode === "load" : offersQuery.isLoading;
  const isError = isMocked
    ? mockMode === "net" && !clearedMockNet
    : offersQuery.isError;

  const retry = useCallback(() => {
    if (isMocked) {
      setClearedMockNet(true);
      return;
    }
    void offersQuery.refetch();
    void dashboardQuery.refetch();
  }, [dashboardQuery, isMocked, offersQuery]);

  const hasActiveFilters = Boolean(
    categoryId || availFilter !== "all" || sort !== "oldest_confirmation",
  );
  const hasActiveSearch = Boolean(debouncedQuery.trim());
  const isStoreCompletelyEmpty =
    !isLoading &&
    !isError &&
    !hasActiveFilters &&
    !hasActiveSearch &&
    tab === "all" &&
    meta.total === 0 &&
    items.length === 0;

  const selectedIds = useMemo(
    () =>
      Object.entries(selectedIdMap)
        .filter(([, checked]) => checked)
        .map(([id]) => id),
    [selectedIdMap],
  );

  const toggleSelectRow = useCallback((offerId: string) => {
    setSelectedIdMap((prev) => ({
      ...prev,
      [offerId]: !prev[offerId],
    }));
  }, []);

  const toggleSelectAllOnPage = useCallback((pageOfferIds: string[]) => {
    if (pageOfferIds.length === 0) return;
    setSelectedIdMap((prev) => {
      const allSelected = pageOfferIds.every((id) => Boolean(prev[id]));
      const next = { ...prev };
      for (const id of pageOfferIds) {
        if (allSelected) {
          delete next[id];
        } else {
          next[id] = true;
        }
      }
      return next;
    });
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedIdMap({});
  }, []);

  const selectedItems = useMemo(
    () => items.filter((item) => Boolean(selectedIdMap[item.id])),
    [items, selectedIdMap],
  );

  const needsConfirmOnPageIds = useMemo(
    () =>
      items
        .filter(
          (item) =>
            item.availabilityStatus === "available" &&
            item.freshnessTier !== "fresh",
        )
        .map((item) => item.id),
    [items],
  );

  const selectNeedsConfirmationOnPage = useCallback(() => {
    if (needsConfirmOnPageIds.length === 0) return;
    const next: Record<string, boolean> = {};
    for (const id of needsConfirmOnPageIds) {
      next[id] = true;
    }
    setSelectedIdMap(next);
  }, [needsConfirmOnPageIds]);

  const allNeedsConfirmSelectedOnPage =
    needsConfirmOnPageIds.length > 0 &&
    selectedIds.length === needsConfirmOnPageIds.length &&
    needsConfirmOnPageIds.every((id) => Boolean(selectedIdMap[id]));

  const allPageSelected =
    items.length > 0 && items.every((item) => Boolean(selectedIdMap[item.id]));
  const somePageSelected =
    !allPageSelected &&
    items.some((item) => Boolean(selectedIdMap[item.id]));

  return {
    isMocked,
    mockMode,
    tab,
    setTab,
    searchInput,
    setSearchInput,
    debouncedQuery,
    categoryId,
    setCategoryId,
    availFilter,
    setAvailFilter,
    sort,
    setSort,
    page,
    setPage,
    pageLimit: PAGE_LIMIT,
    clearFilters,
    clearSearch,
    clearAllFiltersAndSearch,
    hasActiveFilters,
    hasActiveSearch,
    isStoreCompletelyEmpty,
    categories,
    tabCounts,
    items,
    meta,
    isLoading,
    isFetching: isMocked ? false : offersQuery.isFetching,
    isError,
    error: isMocked ? MOCK_NET_ERROR : offersQuery.error,
    retry,
    selectedOfferId,
    selectedIdMap,
    selectedIds,
    selectedItems,
    needsConfirmOnPageIds,
    allNeedsConfirmSelectedOnPage,
    allPageSelected,
    somePageSelected,
    toggleSelectRow,
    toggleSelectAllOnPage,
    selectNeedsConfirmationOnPage,
    clearSelection,
    drawerOffer,
    drawerDetailLoading: isMocked ? false : detailQuery.isLoading && !listOfferMatch,
    openDrawer,
    closeDrawer,
    historyItems,
    historyHasMore,
    historyLoading: isMocked ? false : historyQuery.isLoading,
    historyError: isMocked ? false : historyQuery.isError,
    retryHistory: () => {
      if (!isMocked) void historyQuery.refetch();
    },
    loadMoreHistory,
    justConfirmedIds,
    updatePrice: priceMutation.mutateAsync,
    savingPriceOfferId: priceMutation.isPending
      ? (priceMutation.variables?.offerId ?? null)
      : null,
    confirmAvailability,
    confirmingOfferId: confirmMutation.isPending
      ? (confirmMutation.variables?.offerId ?? null)
      : null,
    runBulkConfirm: bulkConfirmMutation.mutateAsync,
  };
}
