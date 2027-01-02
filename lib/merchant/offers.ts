"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { StatusBadgeVariant } from "@/components/ui/StatusBadge";
import {
  apiGet,
  apiGetAllPages,
  apiGetList,
  apiPatch,
  apiPost,
  MAX_PAGE_LIMIT,
  type ApiMeta,
} from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { formatArabicAgo, formatArabicRecentEventTime } from "@/lib/format/date";

export type OfferResponseDto = components["schemas"]["OfferResponseDto"];
export type CategoryResponseDto = components["schemas"]["CategoryResponseDto"];
export type OfferPriceHistoryItemDto =
  components["schemas"]["OfferPriceHistoryItemDto"];
export type OfferAvailabilityHistoryItemDto =
  components["schemas"]["OfferAvailabilityHistoryItemDto"];
export type BulkConfirmAvailabilityResponseDto =
  components["schemas"]["BulkConfirmAvailabilityResponseDto"];
type MerchantDashboardDto =
  components["schemas"]["MerchantDashboardResponseDto"];

export type MockFailMode = "price" | "avail" | "bulkPartial";

export function parseMockFailMode(raw: string | null): MockFailMode | null {
  if (process.env.NODE_ENV === "production") return null;
  if (raw === "price" || raw === "avail" || raw === "bulkPartial") {
    return raw;
  }
  return null;
}

export type OfferSortOption =
  | "oldest_confirmation"
  | "recently_updated"
  | "price_asc"
  | "name";

export type OfferFreshnessFilter =
  | "fresh"
  | "stale"
  | "unconfirmed"
  | "needs_confirmation";

export type OfferSpecEntry = {
  label: string;
  value: string;
  isLtr?: boolean;
};

export type MerchantOfferItem = {
  id: string;
  name: string;
  specLine: string;
  specEntries: OfferSpecEntry[];
  categoryId: string;
  categoryName: string;
  imageUrl: string | null;
  priceNis: number;
  availabilityStatus: "available" | "unavailable";
  freshnessTier: "fresh" | "stale" | "unconfirmed";
  lastConfirmedAt: string;
  updatedAt: string;
  createdAt?: string;
  catalogProductId?: string | null;
  isCustom?: boolean;
  customNameAr?: string | null;
  customBrand?: string | null;
  customAttributes?: Record<string, string> | null;
  expiryDate?: string | null;
  supportsExpiry?: boolean;
  visible?: boolean;
  hiddenByAdmin?: boolean;
  hiddenReason?: string | null;
  priceUpdatedAt?: string;
  mockPriceLabel?: string;
  mockConfirmLabel?: string;
  mockRecentEventLabel?: string;
  mockDecisionTimeLabel?: string;
};

export type OfferHistoryTimelineItem = {
  id: string;
  kind: "price" | "availability";
  timestamp: string;
  priceNis?: number;
  previousPriceNis?: number;
  availabilityStatus?: "available" | "unavailable";
  label: string;
  sourceLabel?: string;
  mockTimeLabel?: string;
  mockDateTimeLabel?: string;
};

export type OffersFilterParams = {
  page?: number;
  limit?: number;
  q?: string;
  category_id?: string;
  freshness?: OfferFreshnessFilter;
  availability_status?: "available" | "unavailable";
  sort?: OfferSortOption;
};

export type FlatCategoryOption = {
  id: string;
  nameAr: string;
};

const SPEC_KEY_LABELS: Record<string, string> = {
  port: "المنفذ",
  length: "الطول",
  usage: "الاستخدام",
  wattage: "القدرة",
  power: "القدرة",
  capacity: "السعة",
  connectivity: "الاتصال",
  bluetooth: "البلوتوث",
  color: "اللون",
  brand: "الماركة",
  model: "الموديل",
  compatibility: "التوافق",
  warranty: "الضمان",
};

export function asNonEmptyString(val: unknown): string | null {
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function isMostlyLatin(text: string): boolean {
  return /^[A-Za-z0-9\s•\-+./()]+$/.test(text);
}

export function extractOfferSpecEntries(dto: OfferResponseDto): OfferSpecEntry[] {
  const entries: OfferSpecEntry[] = [];
  const specsRecord =
    (dto.specs as Record<string, unknown> | null | undefined) ??
    (dto.custom_attributes as Record<string, unknown> | null | undefined);

  if (specsRecord && typeof specsRecord === "object") {
    for (const [key, value] of Object.entries(specsRecord)) {
      let strVal: string | null = null;
      if (typeof value === "string" && value.trim().length > 0) {
        strVal = value.trim();
      } else if (typeof value === "number") {
        strVal = String(value);
      } else if (typeof value === "boolean") {
        strVal = value ? "نعم" : "لا";
      }
      if (!strVal) continue;

      const normalizedKey = key.trim().toLowerCase();
      entries.push({
        label: SPEC_KEY_LABELS[normalizedKey] ?? key,
        value: strVal,
        isLtr: isMostlyLatin(strVal),
      });
    }
  }

  return entries;
}

export function extractOfferSpecLine(dto: OfferResponseDto): string {
  const parts: string[] = [];
  const brand = asNonEmptyString(dto.brand) ?? asNonEmptyString(dto.custom_brand);
  if (brand) parts.push(brand);

  const specsRecord =
    (dto.specs as Record<string, unknown> | null | undefined) ??
    (dto.custom_attributes as Record<string, unknown> | null | undefined);

  if (specsRecord && typeof specsRecord === "object") {
    for (const value of Object.values(specsRecord)) {
      if (typeof value === "string" && value.trim().length > 0) {
        parts.push(value.trim());
      } else if (typeof value === "number" || typeof value === "boolean") {
        parts.push(String(value));
      }
      if (parts.length >= 3) break;
    }
  }

  return parts.join(" • ");
}

export function mapOfferDto(dto: OfferResponseDto): MerchantOfferItem {
  const name =
    asNonEmptyString(dto.name_ar) ??
    asNonEmptyString(dto.custom_name_ar) ??
    asNonEmptyString(dto.name_en) ??
    asNonEmptyString(dto.custom_name_en) ??
    "منتج بدون اسم";

  const customAttrsRaw = dto.custom_attributes as unknown as Record<
    string,
    unknown
  > | null;
  let customAttributes: Record<string, string> | null = null;
  if (customAttrsRaw && typeof customAttrsRaw === "object") {
    const cleaned: Record<string, string> = {};
    for (const [key, val] of Object.entries(customAttrsRaw)) {
      if (typeof val === "string" && val.trim()) {
        cleaned[key] = val.trim();
      } else if (typeof val === "number" || typeof val === "boolean") {
        cleaned[key] = String(val);
      }
    }
    if (Object.keys(cleaned).length > 0) {
      customAttributes = cleaned;
    }
  }

  return {
    id: dto.id,
    name,
    specLine: extractOfferSpecLine(dto),
    specEntries: extractOfferSpecEntries(dto),
    categoryId: dto.category?.id ?? "",
    categoryName: dto.category?.name_ar ?? "",
    imageUrl: asNonEmptyString(dto.image_url),
    priceNis: dto.price_nis,
    availabilityStatus: dto.availability_status,
    freshnessTier: dto.freshness_tier,
    lastConfirmedAt: dto.last_confirmed_at,
    updatedAt: dto.updated_at,
    createdAt: dto.created_at,
    catalogProductId: asNonEmptyString(dto.catalog_product_id),
    isCustom: Boolean(dto.is_custom),
    customNameAr: asNonEmptyString(dto.custom_name_ar),
    customBrand: asNonEmptyString(dto.custom_brand),
    customAttributes,
    expiryDate: asNonEmptyString(dto.expiry_date),
    visible: dto.visible,
    hiddenByAdmin: dto.hidden_by_admin,
    hiddenReason: asNonEmptyString(dto.hidden_reason),
  };
}

export function getOfferStatusVariant(
  item: Pick<MerchantOfferItem, "availabilityStatus" | "freshnessTier">,
): StatusBadgeVariant {
  if (item.availabilityStatus === "unavailable") return "unavailable";
  if (item.freshnessTier === "stale") return "outdated";
  if (item.freshnessTier === "unconfirmed") return "unconfirmed";
  return "available";
}

export function getRecentOfferEventLabel(item: MerchantOfferItem): string {
  if (item.mockRecentEventLabel) return item.mockRecentEventLabel;
  if (item.availabilityStatus === "unavailable") {
    return `صار غير متوفر ${formatArabicRecentEventTime(item.lastConfirmedAt || item.updatedAt)}`;
  }

  const confirmedMs = Date.parse(item.lastConfirmedAt);
  const updatedMs = Date.parse(item.updatedAt);
  if (
    !Number.isNaN(confirmedMs) &&
    !Number.isNaN(updatedMs) &&
    updatedMs - confirmedMs > 60_000
  ) {
    return `تحدّث السعر ${formatArabicRecentEventTime(item.updatedAt)}`;
  }

  return `تأكّد التوفر ${formatArabicRecentEventTime(item.lastConfirmedAt)}`;
}

export function getPriceAgeText(item: MerchantOfferItem): string {
  if (item.mockPriceLabel) return item.mockPriceLabel;
  if (item.priceUpdatedAt) {
    return `السعر ${formatArabicAgo(item.priceUpdatedAt)}`;
  }
  return "السعر الحالي";
}

export function flattenCategories(
  categories: CategoryResponseDto[],
): FlatCategoryOption[] {
  const result: FlatCategoryOption[] = [];
  const seen = new Set<string>();

  function visit(list: CategoryResponseDto[]) {
    for (const cat of list) {
      if (cat.is_active && !seen.has(cat.id)) {
        seen.add(cat.id);
        result.push({ id: cat.id, nameAr: cat.name_ar });
      }
      if (cat.children && cat.children.length > 0) {
        visit(cat.children);
      }
    }
  }

  visit(categories);
  return result;
}

export function useCategories(enabled = true) {
  return useQuery<FlatCategoryOption[]>({
    queryKey: ["public", "categories", "flat"],
    enabled,
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const data = await apiGet<CategoryResponseDto[]>("/categories", {
        query: { tree: true },
      });
      return flattenCategories(data);
    },
  });
}

export function useOffers(
  params: OffersFilterParams,
  options?: { enabled?: boolean; queryKey?: unknown[] },
) {
  const query = useQuery<{ items: MerchantOfferItem[]; meta: ApiMeta }>({
    queryKey: options?.queryKey ?? ["merchant", "offers", "list", params],
    enabled: options?.enabled ?? true,
    staleTime: 30_000,
    queryFn: async () => {
      const res = await apiGetList<OfferResponseDto>("/merchant/offers", {
        query: {
          page: params.page,
          limit: params.limit,
          q: params.q || undefined,
          category_id: params.category_id || undefined,
          freshness: params.freshness,
          availability_status: params.availability_status,
          sort: params.sort,
        },
      });
      return {
        items: res.data.map(mapOfferDto),
        meta: res.meta,
      };
    },
  });

  return query;
}

export function useOfferDetail(
  offerId: string | null,
  options?: { enabled?: boolean },
) {
  return useQuery<MerchantOfferItem>({
    queryKey: ["merchant", "offer", offerId],
    enabled: Boolean(offerId) && (options?.enabled ?? true),
    staleTime: 30_000,
    queryFn: async () => {
      const dto = await apiGet<OfferResponseDto>(`/merchant/offers/${offerId}`);
      return mapOfferDto(dto);
    },
  });
}

export function mapPriceHistoryItems(
  priceItems: OfferPriceHistoryItemDto[],
): OfferHistoryTimelineItem[] {
  const sorted = [...priceItems].sort(
    (a, b) => Date.parse(b.changed_at) - Date.parse(a.changed_at),
  );

  return sorted.map((p, idx) => {
    const isOldest = idx === sorted.length - 1;
    const older = isOldest ? undefined : sorted[idx + 1];
    return {
      id: `price-${p.changed_at}-${idx}`,
      kind: "price",
      timestamp: p.changed_at,
      priceNis: p.price_nis,
      previousPriceNis: older ? older.price_nis : undefined,
      label: isOldest
        ? `أول سعر ${p.price_nis} شيكل`
        : `السعر صار ${p.price_nis} شيكل`,
      sourceLabel: isOldest ? "عند إضافة المنتج" : undefined,
    };
  });
}

export function mapAvailabilityHistoryItems(
  availItems: OfferAvailabilityHistoryItemDto[],
): OfferHistoryTimelineItem[] {
  const sorted = [...availItems].sort(
    (a, b) => Date.parse(b.confirmed_at) - Date.parse(a.confirmed_at),
  );

  return sorted.map((a, idx) => {
    const isOldest = idx === sorted.length - 1;
    return {
      id: `avail-${a.confirmed_at}-${idx}`,
      kind: "availability",
      timestamp: a.confirmed_at,
      availabilityStatus: a.availability_status,
      label: isOldest
        ? "عند إضافة المنتج"
        : a.availability_status === "available"
          ? "تأكد التوفر"
          : "صار غير متوفر",
    };
  });
}

export function mergeOfferHistory(
  priceItems: OfferPriceHistoryItemDto[],
  availItems: OfferAvailabilityHistoryItemDto[],
): OfferHistoryTimelineItem[] {
  const merged: OfferHistoryTimelineItem[] = [
    ...mapPriceHistoryItems(priceItems),
    ...mapAvailabilityHistoryItems(availItems),
  ];

  merged.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
  return merged;
}

export function useOfferPriceHistory(
  offerId: string | null,
  limit = 20,
  enabled = true,
) {
  return useQuery<{ items: OfferHistoryTimelineItem[]; hasMore: boolean }>({
    queryKey: ["merchant", "offer-price-history", offerId, limit],
    enabled: Boolean(offerId) && enabled,
    staleTime: 30_000,
    queryFn: async () => {
      const res = await apiGetList<OfferPriceHistoryItemDto>(
        `/merchant/offers/${offerId}/price-history`,
        { query: { page: 1, limit } },
      );
      return {
        items: mapPriceHistoryItems(res.data),
        hasMore: res.meta.has_next,
      };
    },
  });
}

export function useOfferAvailabilityHistory(
  offerId: string | null,
  limit = 20,
  enabled = true,
) {
  return useQuery<{ items: OfferHistoryTimelineItem[]; hasMore: boolean }>({
    queryKey: ["merchant", "offer-availability-history", offerId, limit],
    enabled: Boolean(offerId) && enabled,
    staleTime: 30_000,
    queryFn: async () => {
      const res = await apiGetList<OfferAvailabilityHistoryItemDto>(
        `/merchant/offers/${offerId}/availability-history`,
        { query: { page: 1, limit } },
      );
      return {
        items: mapAvailabilityHistoryItems(res.data),
        hasMore: res.meta.has_next,
      };
    },
  });
}

export function useOfferHistory(
  offerId: string | null,
  limit = 10,
  enabled = true,
) {
  return useQuery<{ items: OfferHistoryTimelineItem[]; hasMore: boolean }>({
    queryKey: ["merchant", "offer-history", offerId, limit],
    enabled: Boolean(offerId) && enabled,
    staleTime: 30_000,
    queryFn: async ({ signal }) => {
      // "Show more" grows limit past one page, so the rest comes as more pages.
      const paging = { limit, maxPages: Math.ceil(limit / MAX_PAGE_LIMIT), signal };
      const [priceRes, availRes] = await Promise.all([
        apiGetAllPages<OfferPriceHistoryItemDto>(
          `/merchant/offers/${offerId}/price-history`,
          paging,
        ),
        apiGetAllPages<OfferAvailabilityHistoryItemDto>(
          `/merchant/offers/${offerId}/availability-history`,
          paging,
        ),
      ]);

      const merged = mergeOfferHistory(priceRes.data, availRes.data);
      const hasMore =
        merged.length > limit || priceRes.meta.has_next || availRes.meta.has_next;

      return {
        items: merged.slice(0, limit),
        hasMore,
      };
    },
  });
}

type OffersQueryCacheEntry = {
  items: MerchantOfferItem[];
  meta: ApiMeta;
};

type PriceMutationContext = {
  previousQueries: Array<[readonly unknown[], unknown]>;
  mockSnapshot?: unknown;
};

export function useUpdateOfferPrice(options?: {
  isMocked?: boolean;
  mockFail?: MockFailMode | null;
  onMockMutate?: (offerId: string, priceNis: number) => unknown;
  onMockRollback?: (snapshot: unknown) => void;
}) {
  const queryClient = useQueryClient();

  return useMutation<
    OfferResponseDto | null,
    Error,
    { offerId: string; priceNis: number },
    PriceMutationContext
  >({
    mutationFn: async ({ offerId, priceNis }) => {
      if (options?.isMocked) {
        await new Promise((resolve) => window.setTimeout(resolve, 350));
        if (options.mockFail === "price") {
          throw new Error("ما انحفظ. جرّب مرة ثانية");
        }
        return null;
      }
      return apiPatch<OfferResponseDto>(`/merchant/offers/${offerId}/price`, {
        price_nis: priceNis,
      });
    },
    onMutate: async ({ offerId, priceNis }) => {
      if (options?.isMocked && options.onMockMutate) {
        const mockSnapshot = options.onMockMutate(offerId, priceNis);
        return { previousQueries: [], mockSnapshot };
      }

      await queryClient.cancelQueries({ queryKey: ["merchant", "offers"] });
      await queryClient.cancelQueries({ queryKey: ["merchant", "offer", offerId] });

      const previousQueries = queryClient.getQueriesData({
        queryKey: ["merchant", "offers"],
      });
      const detailPrev = queryClient.getQueryData<MerchantOfferItem>([
        "merchant",
        "offer",
        offerId,
      ]);
      if (detailPrev) {
        previousQueries.push([["merchant", "offer", offerId], detailPrev]);
      }

      const nowIso = new Date().toISOString();

      for (const [key, data] of previousQueries) {
        if (Array.isArray(data)) {
          queryClient.setQueryData(
            key,
            (data as OfferResponseDto[]).map((offer) =>
              offer.id === offerId
                ? { ...offer, price_nis: priceNis, updated_at: nowIso }
                : offer,
            ),
          );
        } else if (
          data &&
          typeof data === "object" &&
          "items" in data &&
          Array.isArray((data as OffersQueryCacheEntry).items)
        ) {
          const entry = data as OffersQueryCacheEntry;
          queryClient.setQueryData(key, {
            ...entry,
            items: entry.items.map((item) =>
              item.id === offerId
                ? {
                    ...item,
                    priceNis,
                    updatedAt: nowIso,
                    priceUpdatedAt: nowIso,
                  }
                : item,
            ),
          });
        } else if (data && typeof data === "object" && "priceNis" in data) {
          queryClient.setQueryData(key, {
            ...(data as MerchantOfferItem),
            priceNis,
            updatedAt: nowIso,
            priceUpdatedAt: nowIso,
          });
        }
      }

      return { previousQueries };
    },
    onError: (_err, _vars, context) => {
      if (options?.isMocked && options.onMockRollback) {
        options.onMockRollback(context?.mockSnapshot);
        return;
      }
      if (context?.previousQueries) {
        for (const [key, data] of context.previousQueries) {
          queryClient.setQueryData(key, data);
        }
      }
    },
    onSuccess: (_data, { offerId }) => {
      if (!options?.isMocked) {
        void queryClient.invalidateQueries({ queryKey: ["merchant", "offers"] });
        void queryClient.invalidateQueries({
          queryKey: ["merchant", "offer", offerId],
        });
        void queryClient.invalidateQueries({
          queryKey: ["merchant", "offer-history", offerId],
        });
        void queryClient.invalidateQueries({
          queryKey: ["merchant", "offer-price-history", offerId],
        });
        void queryClient.invalidateQueries({
          queryKey: ["merchant", "dashboard"],
        });
      }
    },
  });
}

type ConfirmMutationContext = {
  previousQueries: Array<[readonly unknown[], unknown]>;
  previousDashboard?: MerchantDashboardDto;
  mockSnapshot?: unknown;
};

export function useConfirmAvailability(options?: {
  isMocked?: boolean;
  mockFail?: MockFailMode | null;
  onMockMutate?: (
    offerId: string,
    availabilityStatus: "available" | "unavailable",
  ) => unknown;
  onMockRollback?: (snapshot: unknown) => void;
}) {
  const queryClient = useQueryClient();

  return useMutation<
    OfferResponseDto | null,
    Error,
    { offerId: string; availabilityStatus: "available" | "unavailable" },
    ConfirmMutationContext
  >({
    mutationFn: async ({ offerId, availabilityStatus }) => {
      if (options?.isMocked) {
        await new Promise((resolve) => window.setTimeout(resolve, 400));
        if (options.mockFail === "avail") {
          throw new Error("ما تحدّث. حاول مرة ثانية");
        }
        return null;
      }
      return apiPost<OfferResponseDto>(
        `/merchant/offers/${offerId}/confirm-availability`,
        { availability_status: availabilityStatus },
      );
    },
    onMutate: async ({ offerId, availabilityStatus }) => {
      if (options?.isMocked && options.onMockMutate) {
        const mockSnapshot = options.onMockMutate(offerId, availabilityStatus);
        return { previousQueries: [], mockSnapshot };
      }

      await queryClient.cancelQueries({ queryKey: ["merchant", "offers"] });
      await queryClient.cancelQueries({ queryKey: ["merchant", "offer", offerId] });
      await queryClient.cancelQueries({ queryKey: ["merchant", "dashboard"] });

      const previousQueries = queryClient.getQueriesData({
        queryKey: ["merchant", "offers"],
      });
      const detailPrev = queryClient.getQueryData<MerchantOfferItem>([
        "merchant",
        "offer",
        offerId,
      ]);
      if (detailPrev) {
        previousQueries.push([["merchant", "offer", offerId], detailPrev]);
      }

      const previousDashboard =
        queryClient.getQueryData<MerchantDashboardDto>(["merchant", "dashboard"]);

      const nowIso = new Date().toISOString();

      for (const [key, data] of previousQueries) {
        if (
          data &&
          typeof data === "object" &&
          "items" in data &&
          Array.isArray((data as OffersQueryCacheEntry).items)
        ) {
          const entry = data as OffersQueryCacheEntry;
          queryClient.setQueryData(key, {
            ...entry,
            items: entry.items.map((item) =>
              item.id === offerId
                ? {
                    ...item,
                    availabilityStatus,
                    freshnessTier:
                      availabilityStatus === "available"
                        ? "fresh"
                        : item.freshnessTier,
                    lastConfirmedAt: nowIso,
                  }
                : item,
            ),
          });
        } else if (data && typeof data === "object" && "priceNis" in data) {
          const prevItem = data as MerchantOfferItem;
          queryClient.setQueryData(key, {
            ...prevItem,
            availabilityStatus,
            freshnessTier:
              availabilityStatus === "available"
                ? "fresh"
                : prevItem.freshnessTier,
            lastConfirmedAt: nowIso,
          });
        }
      }

      if (previousDashboard?.counts) {
        queryClient.setQueryData<MerchantDashboardDto>(
          ["merchant", "dashboard"],
          {
            ...previousDashboard,
            counts: {
              ...previousDashboard.counts,
              needs_confirmation: Math.max(
                0,
                previousDashboard.counts.needs_confirmation - 1,
              ),
              unavailable:
                availabilityStatus === "unavailable"
                  ? previousDashboard.counts.unavailable + 1
                  : previousDashboard.counts.unavailable,
            },
          },
        );
      }

      return { previousQueries, previousDashboard };
    },
    onError: (_err, _vars, context) => {
      if (options?.isMocked && options.onMockRollback) {
        options.onMockRollback(context?.mockSnapshot);
        return;
      }
      if (context?.previousQueries) {
        for (const [key, data] of context.previousQueries) {
          queryClient.setQueryData(key, data);
        }
      }
      if (context?.previousDashboard) {
        queryClient.setQueryData(
          ["merchant", "dashboard"],
          context.previousDashboard,
        );
      }
    },
    onSuccess: (_data, { offerId }) => {
      if (!options?.isMocked) {
        void queryClient.invalidateQueries({ queryKey: ["merchant", "offers"] });
        void queryClient.invalidateQueries({
          queryKey: ["merchant", "offer", offerId],
        });
        void queryClient.invalidateQueries({
          queryKey: ["merchant", "offer-history", offerId],
        });
        void queryClient.invalidateQueries({
          queryKey: ["merchant", "offer-availability-history", offerId],
        });
        void queryClient.invalidateQueries({
          queryKey: ["merchant", "dashboard"],
        });
      }
    },
  });
}

export function useBulkConfirmAvailability(options?: {
  isMocked?: boolean;
  mockFail?: MockFailMode | null;
  onMockSuccess?: (succeededIds: string[], confirmedAt: string) => void;
}) {
  const queryClient = useQueryClient();

  return useMutation<
    BulkConfirmAvailabilityResponseDto,
    Error,
    { offerIds: string[]; isRetry?: boolean }
  >({
    mutationFn: async ({ offerIds, isRetry = false }) => {
      if (options?.isMocked) {
        await new Promise((resolve) => window.setTimeout(resolve, 700));
        const confirmedAt = new Date().toISOString();

        if (
          !isRetry &&
          options.mockFail === "bulkPartial" &&
          offerIds.length > 0
        ) {
          const failIdx = offerIds.length >= 3 ? 2 : offerIds.length - 1;
          const failedId = offerIds[failIdx];
          const succeeded = offerIds.filter((id) => id !== failedId);
          return {
            succeeded,
            failed: [{ offer_id: failedId, error_code: "OFFER_HIDDEN_BY_ADMIN" }],
            updated_count: succeeded.length,
            confirmed_at: confirmedAt,
          };
        }

        return {
          succeeded: [...offerIds],
          failed: [],
          updated_count: offerIds.length,
          confirmed_at: confirmedAt,
        };
      }

      return apiPost<BulkConfirmAvailabilityResponseDto>(
        "/merchant/offers/bulk-confirm",
        {
          offer_ids: offerIds,
          availability_status: "available",
        },
      );
    },
    onSuccess: (res) => {
      if (options?.isMocked) {
        options.onMockSuccess?.(res.succeeded, res.confirmed_at);
        return;
      }
      void queryClient.invalidateQueries({ queryKey: ["merchant", "offers"] });
      void queryClient.invalidateQueries({ queryKey: ["merchant", "offer"] });
      void queryClient.invalidateQueries({
        queryKey: ["merchant", "offer-history"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["merchant", "offer-availability-history"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["merchant", "dashboard"],
      });
    },
  });
}
