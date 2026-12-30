"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { apiGet, apiGetList, apiPatch, apiPost } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import {
  formatArabicRecentEventTime,
  formatArabicTodayYesterdayTime,
} from "@/lib/format/date";
import {
  createInitialMockState,
  parseOverviewMockMode,
  type DashboardCounts,
  type DashboardOfferItem,
  type DashboardOpportunityItem,
  type DashboardUpdateItem,
  type DashboardUpdateKind,
  type MockOverviewState,
} from "@/lib/merchant/overviewMock";

type MerchantDashboardDto =
  components["schemas"]["MerchantDashboardResponseDto"];
type OfferResponseDto = components["schemas"]["OfferResponseDto"];
type MerchantOpportunityDto =
  components["schemas"]["MerchantOpportunityDto"];
type NotificationResponseDto =
  components["schemas"]["NotificationResponseDto"];

function asNonEmptyString(val: unknown): string | null {
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function extractOfferSpecLine(dto: OfferResponseDto): string {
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

function mapOfferDto(dto: OfferResponseDto): DashboardOfferItem {
  const name =
    asNonEmptyString(dto.name_ar) ??
    asNonEmptyString(dto.custom_name_ar) ??
    asNonEmptyString(dto.name_en) ??
    asNonEmptyString(dto.custom_name_en) ??
    "منتج بدون اسم";

  return {
    id: dto.id,
    name,
    specLine: extractOfferSpecLine(dto),
    imageUrl: asNonEmptyString(dto.image_url),
    priceNis: dto.price_nis,
    availabilityStatus: dto.availability_status,
    freshnessTier: dto.freshness_tier,
    lastConfirmedAt: dto.last_confirmed_at,
    updatedAt: dto.updated_at,
  };
}

function extractOpportunitySpecs(dto: MerchantOpportunityDto): string {
  const specs = dto.specs as Record<string, unknown> | null | undefined;
  if (!specs || typeof specs !== "object") return "";
  const parts: string[] = [];
  for (const val of Object.values(specs)) {
    if (typeof val === "string" && val.trim().length > 0) {
      parts.push(val.trim());
    } else if (typeof val === "number") {
      parts.push(String(val));
    }
    if (parts.length >= 4) break;
  }
  return parts.join(" • ");
}

function mapOpportunityDto(
  dto: MerchantOpportunityDto,
): DashboardOpportunityItem {
  const rawArea = asNonEmptyString(dto.area_name_ar);
  const areaLabel = rawArea
    ? rawArea.includes("غزة")
      ? rawArea
      : `${rawArea}، غزة`
    : "غزة";

  return {
    id: dto.id,
    productName: dto.product_name,
    specLine: extractOpportunitySpecs(dto),
    imageUrl: null,
    areaName: areaLabel,
    deadlineIso: asNonEmptyString(dto.deadline) ?? "",
    requesterCount: dto.requester_count,
  };
}

function resolveNotificationHref(dto: NotificationResponseDto): string | null {
  if (!dto.target_available || !dto.target) {
    return "/merchant/notifications";
  }

  switch (dto.target.type) {
    case "sourcing_opportunity":
    case "merchant_response":
      return `/merchant/opportunities/${dto.target.id}`;
    case "offer":
      return "/merchant/products";
    case "import":
      return "/merchant/import";
    case "store":
      return "/merchant/store";
    default:
      return "/merchant/notifications";
  }
}

function mapNotificationKind(type: string): DashboardUpdateKind {
  const lower = type.toLowerCase();
  if (lower.includes("approv")) return "approved";
  if (lower.includes("clarif") || lower.includes("reject") || lower.includes("warn")) {
    return "clarification";
  }
  if (lower.includes("import") || lower.includes("draft")) return "import";
  if (lower.includes("pending") || lower.includes("review")) return "pending";
  return "generic";
}

function mapNotificationDto(dto: NotificationResponseDto): DashboardUpdateItem {
  return {
    id: dto.id,
    title: dto.title,
    timeLabel: formatArabicTodayYesterdayTime(dto.created_at),
    kind: mapNotificationKind(dto.type),
    href: resolveNotificationHref(dto),
    isRead: dto.is_read,
  };
}

export function getRecentOfferEventLabel(item: DashboardOfferItem): string {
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

export function useMerchantShellCounts(enabled: boolean): DashboardCounts | null {
  const searchParams = useSearchParams();
  const mockMode = parseOverviewMockMode(searchParams.get("mock"));
  const hasDevMockState =
    process.env.NODE_ENV !== "production" && searchParams.has("mockState");
  const isMockShell = Boolean(mockMode) || hasDevMockState;

  const dashboardQuery = useQuery<MerchantDashboardDto>({
    queryKey: ["merchant", "dashboard"],
    enabled: enabled && !isMockShell,
    staleTime: 30_000,
    queryFn: () => apiGet<MerchantDashboardDto>("/merchant/dashboard"),
  });

  if (mockMode) {
    if (mockMode === "new") {
      return {
        offersTotal: 0,
        needsConfirmation: 0,
        newOpportunities: 2,
        unreadNotifications: 1,
      };
    }
    if (mockMode === "clear") {
      return {
        offersTotal: 8,
        needsConfirmation: 0,
        newOpportunities: 2,
        unreadNotifications: 2,
      };
    }
    if (mockMode === "noopp") {
      return {
        offersTotal: 8,
        needsConfirmation: 3,
        newOpportunities: 0,
        unreadNotifications: 2,
      };
    }
    if (mockMode === "load" || mockMode === "net") {
      return null;
    }
    return {
      offersTotal: 8,
      needsConfirmation: 3,
      newOpportunities: 2,
      unreadNotifications: 2,
    };
  }

  if (hasDevMockState) {
    return {
      offersTotal: 8,
      needsConfirmation: 3,
      newOpportunities: 2,
      unreadNotifications: 1,
    };
  }

  const counts = dashboardQuery.data?.counts;
  if (!counts) return null;

  return {
    offersTotal: counts.offers_total,
    needsConfirmation: counts.needs_confirmation,
    newOpportunities: counts.new_opportunities,
    unreadNotifications: dashboardQuery.data?.recent_updates?.filter(
      (item) => !item.is_read,
    ).length ?? 0,
  };
}

export function useMerchantOverview() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const mockMode = parseOverviewMockMode(searchParams.get("mock"));

  const [mockOverrides, setMockOverrides] = useState<
    Record<string, MockOverviewState>
  >({});
  const [clearedPartModes, setClearedPartModes] = useState<
    Record<string, boolean>
  >({});
  const [clearedNetModes, setClearedNetModes] = useState<
    Record<string, boolean>
  >({});
  const [justConfirmedIds, setJustConfirmedIds] = useState<
    Record<string, boolean>
  >({});

  const mockState = useMemo(() => {
    if (!mockMode) return null;
    return mockOverrides[mockMode] ?? createInitialMockState(mockMode);
  }, [mockMode, mockOverrides]);

  const mockPartFailed = Boolean(
    mockMode === "part" && !clearedPartModes[mockMode],
  );
  const mockNetFailed = Boolean(
    mockMode === "net" && !clearedNetModes[mockMode],
  );

  const updateMockState = useCallback(
    (updater: (prev: MockOverviewState) => MockOverviewState) => {
      if (!mockMode) return;
      setMockOverrides((prev) => {
        const current = prev[mockMode] ?? createInitialMockState(mockMode);
        return {
          ...prev,
          [mockMode]: updater(current),
        };
      });
    },
    [mockMode],
  );

  const liveEnabled = !mockMode;

  const dashboardQuery = useQuery<MerchantDashboardDto>({
    queryKey: ["merchant", "dashboard"],
    enabled: liveEnabled,
    staleTime: 30_000,
    queryFn: () => apiGet<MerchantDashboardDto>("/merchant/dashboard"),
  });

  const needsConfirmationQuery = useQuery<OfferResponseDto[]>({
    queryKey: ["merchant", "offers", "needs_confirmation"],
    enabled: liveEnabled,
    staleTime: 30_000,
    queryFn: async () => {
      const res = await apiGetList<OfferResponseDto>("/merchant/offers", {
        query: {
          freshness: "needs_confirmation",
          sort: "oldest_confirmation",
          limit: 5,
        },
      });
      return res.data;
    },
  });

  const recentOffersQuery = useQuery<OfferResponseDto[]>({
    queryKey: ["merchant", "offers", "recently_updated"],
    enabled: liveEnabled,
    staleTime: 30_000,
    queryFn: async () => {
      const res = await apiGetList<OfferResponseDto>("/merchant/offers", {
        query: {
          sort: "recently_updated",
          limit: 5,
        },
      });
      return res.data;
    },
  });

  const opportunitiesQuery = useQuery<MerchantOpportunityDto[]>({
    queryKey: ["merchant", "sourcing-opportunities", "new"],
    enabled: liveEnabled,
    staleTime: 30_000,
    queryFn: async () => {
      const res = await apiGetList<MerchantOpportunityDto>(
        "/merchant/sourcing-opportunities",
        {
          query: {
            merchant_status: "new",
            limit: 3,
          },
        },
      );
      return res.data;
    },
  });

  const notificationsQuery = useQuery<NotificationResponseDto[]>({
    queryKey: ["merchant", "notifications", "overview"],
    enabled: liveEnabled,
    staleTime: 30_000,
    queryFn: async () => {
      const res = await apiGetList<NotificationResponseDto>("/notifications", {
        query: {
          limit: 4,
        },
      });
      return res.data;
    },
  });

  const priceMutation = useMutation({
    mutationFn: async ({
      offerId,
      priceNis,
    }: {
      offerId: string;
      priceNis: number;
    }) => {
      if (mockMode) {
        await new Promise((resolve) => window.setTimeout(resolve, 350));
        return null;
      }
      return apiPatch<OfferResponseDto>(`/merchant/offers/${offerId}/price`, {
        price_nis: priceNis,
      });
    },
    onMutate: async ({ offerId, priceNis }) => {
      if (mockMode) {
        const snapshot = mockState;
        updateMockState((prev) => ({
          ...prev,
          needsConfirmation: prev.needsConfirmation.map((item) =>
            item.id === offerId
              ? {
                  ...item,
                  priceNis,
                  updatedAt: new Date().toISOString(),
                  mockPriceLabel: "السعر الآن",
                }
              : item,
          ),
          recentOffers: prev.recentOffers.map((item) =>
            item.id === offerId
              ? {
                  ...item,
                  priceNis,
                  updatedAt: new Date().toISOString(),
                  mockRecentEventLabel: "تحدّث السعر الآن",
                }
              : item,
          ),
        }));
        return { mockSnapshot: snapshot };
      }

      await queryClient.cancelQueries({ queryKey: ["merchant", "offers"] });
      const prevNeeds = queryClient.getQueryData<OfferResponseDto[]>([
        "merchant",
        "offers",
        "needs_confirmation",
      ]);
      const prevRecent = queryClient.getQueryData<OfferResponseDto[]>([
        "merchant",
        "offers",
        "recently_updated",
      ]);

      const patchOffer = (list?: OfferResponseDto[]) =>
        list?.map((offer) =>
          offer.id === offerId
            ? {
                ...offer,
                price_nis: priceNis,
                updated_at: new Date().toISOString(),
              }
            : offer,
        );

      queryClient.setQueryData(
        ["merchant", "offers", "needs_confirmation"],
        patchOffer(prevNeeds),
      );
      queryClient.setQueryData(
        ["merchant", "offers", "recently_updated"],
        patchOffer(prevRecent),
      );

      return { prevNeeds, prevRecent };
    },
    onError: (_err, _vars, context) => {
      if (
        mockMode &&
        context?.mockSnapshot !== undefined &&
        context.mockSnapshot !== null
      ) {
        const restored = context.mockSnapshot;
        setMockOverrides((prev) => ({ ...prev, [mockMode]: restored }));
        return;
      }
      if (context && "prevNeeds" in context) {
        queryClient.setQueryData(
          ["merchant", "offers", "needs_confirmation"],
          context.prevNeeds,
        );
      }
      if (context && "prevRecent" in context) {
        queryClient.setQueryData(
          ["merchant", "offers", "recently_updated"],
          context.prevRecent,
        );
      }
    },
    onSuccess: () => {
      if (!mockMode) {
        void queryClient.invalidateQueries({ queryKey: ["merchant", "offers"] });
        void queryClient.invalidateQueries({
          queryKey: ["merchant", "dashboard"],
        });
      }
    },
  });

  const confirmMutation = useMutation({
    mutationFn: async ({
      offerId,
      availabilityStatus,
    }: {
      offerId: string;
      availabilityStatus: "available" | "unavailable";
    }) => {
      if (mockMode) {
        await new Promise((resolve) => window.setTimeout(resolve, 400));
        return null;
      }
      return apiPost<OfferResponseDto>(
        `/merchant/offers/${offerId}/confirm-availability`,
        { availability_status: availabilityStatus },
      );
    },
    onMutate: async ({ offerId, availabilityStatus }) => {
      const nowIso = new Date().toISOString();

      if (mockMode) {
        const snapshot = mockState;
        if (availabilityStatus === "available") {
          setJustConfirmedIds((prev) => ({ ...prev, [offerId]: true }));
        }
        return { mockSnapshot: snapshot, nowIso };
      }

      await queryClient.cancelQueries({ queryKey: ["merchant", "offers"] });
      await queryClient.cancelQueries({ queryKey: ["merchant", "dashboard"] });

      const prevNeeds = queryClient.getQueryData<OfferResponseDto[]>([
        "merchant",
        "offers",
        "needs_confirmation",
      ]);
      const prevRecent = queryClient.getQueryData<OfferResponseDto[]>([
        "merchant",
        "offers",
        "recently_updated",
      ]);
      const prevDash = queryClient.getQueryData<MerchantDashboardDto>([
        "merchant",
        "dashboard",
      ]);

      if (availabilityStatus === "available") {
        setJustConfirmedIds((prev) => ({ ...prev, [offerId]: true }));
      }

      if (prevDash?.counts) {
        queryClient.setQueryData<MerchantDashboardDto>(
          ["merchant", "dashboard"],
          {
            ...prevDash,
            counts: {
              ...prevDash.counts,
              needs_confirmation: Math.max(
                0,
                prevDash.counts.needs_confirmation - 1,
              ),
              unavailable:
                availabilityStatus === "unavailable"
                  ? prevDash.counts.unavailable + 1
                  : prevDash.counts.unavailable,
            },
          },
        );
      }

      return { prevNeeds, prevRecent, prevDash, nowIso };
    },
    onError: (_err, { offerId }, context) => {
      setJustConfirmedIds((prev) => {
        const next = { ...prev };
        delete next[offerId];
        return next;
      });
      if (
        mockMode &&
        context?.mockSnapshot !== undefined &&
        context.mockSnapshot !== null
      ) {
        const restored = context.mockSnapshot;
        setMockOverrides((prev) => ({ ...prev, [mockMode]: restored }));
        return;
      }
      if (context && "prevNeeds" in context) {
        queryClient.setQueryData(
          ["merchant", "offers", "needs_confirmation"],
          context.prevNeeds,
        );
      }
      if (context && "prevRecent" in context) {
        queryClient.setQueryData(
          ["merchant", "offers", "recently_updated"],
          context.prevRecent,
        );
      }
      if (context && "prevDash" in context) {
        queryClient.setQueryData(["merchant", "dashboard"], context.prevDash);
      }
    },
    onSuccess: (_data, { offerId, availabilityStatus }) => {
      if (mockMode) {
        const applyRemoval = () => {
          setJustConfirmedIds((prev) => {
            const next = { ...prev };
            delete next[offerId];
            return next;
          });
          updateMockState((prev) => {
            const target = prev.needsConfirmation.find(
              (item) => item.id === offerId,
            );
            const remaining = prev.needsConfirmation.filter(
              (item) => item.id !== offerId,
            );
            const updatedRecent = target
              ? [
                  {
                    ...target,
                    availabilityStatus,
                    freshnessTier: "fresh" as const,
                    lastConfirmedAt: new Date().toISOString(),
                    mockRecentEventLabel:
                      availabilityStatus === "available"
                        ? "تأكّد التوفر الآن"
                        : "صار غير متوفر الآن",
                  },
                  ...prev.recentOffers.filter((r) => r.id !== offerId),
                ].slice(0, 5)
              : prev.recentOffers;

            return {
              ...prev,
              counts: {
                ...prev.counts,
                needsConfirmation: remaining.length,
              },
              needsConfirmation: remaining,
              recentOffers: updatedRecent,
            };
          });
        };

        if (availabilityStatus === "available") {
          window.setTimeout(applyRemoval, 1100);
        } else {
          applyRemoval();
        }
        return;
      }

      const invalidate = () => {
        setJustConfirmedIds((prev) => {
          const next = { ...prev };
          delete next[offerId];
          return next;
        });
        void queryClient.invalidateQueries({ queryKey: ["merchant", "offers"] });
        void queryClient.invalidateQueries({
          queryKey: ["merchant", "dashboard"],
        });
      };

      if (availabilityStatus === "available") {
        window.setTimeout(invalidate, 1100);
      } else {
        invalidate();
      }
    },
  });

  const retryAll = useCallback(() => {
    if (mockMode) {
      setClearedNetModes((prev) => ({ ...prev, [mockMode]: true }));
      setClearedPartModes((prev) => ({ ...prev, [mockMode]: true }));
      return;
    }
    void dashboardQuery.refetch();
    void needsConfirmationQuery.refetch();
    void recentOffersQuery.refetch();
    void opportunitiesQuery.refetch();
    void notificationsQuery.refetch();
  }, [
    dashboardQuery,
    mockMode,
    needsConfirmationQuery,
    notificationsQuery,
    opportunitiesQuery,
    recentOffersQuery,
  ]);

  const retryNeedsConfirmation = useCallback(() => {
    if (mockMode) return;
    void needsConfirmationQuery.refetch();
  }, [mockMode, needsConfirmationQuery]);

  const retryOpportunities = useCallback(() => {
    if (mockMode) {
      setClearedPartModes((prev) => ({ ...prev, [mockMode]: true }));
      return;
    }
    void opportunitiesQuery.refetch();
  }, [mockMode, opportunitiesQuery]);

  const retryUpdates = useCallback(() => {
    if (mockMode) return;
    void notificationsQuery.refetch();
  }, [mockMode, notificationsQuery]);

  const retryRecentOffers = useCallback(() => {
    if (mockMode) return;
    void recentOffersQuery.refetch();
  }, [mockMode, recentOffersQuery]);

  const liveNeedsConfirmation = useMemo(() => {
    const source =
      needsConfirmationQuery.data ??
      dashboardQuery.data?.needs_confirmation_offers ??
      [];
    return source.map(mapOfferDto);
  }, [
    dashboardQuery.data?.needs_confirmation_offers,
    needsConfirmationQuery.data,
  ]);

  const liveRecentOffers = useMemo(() => {
    const source =
      recentOffersQuery.data ??
      dashboardQuery.data?.recently_updated_offers ??
      [];
    return source.map(mapOfferDto);
  }, [dashboardQuery.data?.recently_updated_offers, recentOffersQuery.data]);

  const liveOpportunities = useMemo(() => {
    const source =
      opportunitiesQuery.data ?? dashboardQuery.data?.new_opportunities ?? [];
    return source.map(mapOpportunityDto);
  }, [dashboardQuery.data?.new_opportunities, opportunitiesQuery.data]);

  const liveUpdates = useMemo(() => {
    const source =
      notificationsQuery.data ?? dashboardQuery.data?.recent_updates ?? [];
    return source.map(mapNotificationDto);
  }, [dashboardQuery.data?.recent_updates, notificationsQuery.data]);

  if (mockMode) {
    const state = mockState ?? createInitialMockState(mockMode);
    const isLoad = mockMode === "load";
    const isNewStore = mockMode === "new";

    return {
      isMocked: true,
      mockMode,
      isFullLoading: isLoad,
      isFullOfflineError: mockNetFailed,
      isNewStore,
      storeName: "متجر الرمال",
      counts: state.counts,
      needsConfirmation: {
        items: state.needsConfirmation,
        isLoading: isLoad,
        isError: false,
        retry: retryNeedsConfirmation,
      },
      opportunities: {
        items: state.opportunities,
        isLoading: isLoad,
        isError: mockPartFailed,
        retry: retryOpportunities,
      },
      updates: {
        items: state.updates,
        isLoading: isLoad,
        isError: false,
        retry: retryUpdates,
      },
      recentOffers: {
        items: state.recentOffers,
        isLoading: isLoad,
        isError: false,
        retry: retryRecentOffers,
      },
      justConfirmedIds,
      updatePrice: priceMutation.mutateAsync,
      savingPriceOfferId: priceMutation.isPending
        ? priceMutation.variables?.offerId ?? null
        : null,
      confirmAvailability: confirmMutation.mutateAsync,
      confirmingOfferId: confirmMutation.isPending
        ? confirmMutation.variables?.offerId ?? null
        : null,
      retryAll,
    };
  }

  const partialErrors = new Set(dashboardQuery.data?.partial_errors ?? []);

  const allQueriesFailed =
    dashboardQuery.isError &&
    needsConfirmationQuery.isError &&
    recentOffersQuery.isError &&
    opportunitiesQuery.isError &&
    notificationsQuery.isError;

  const isFullLoading =
    dashboardQuery.isLoading &&
    needsConfirmationQuery.isLoading &&
    recentOffersQuery.isLoading &&
    opportunitiesQuery.isLoading;

  const counts: DashboardCounts = {
    offersTotal:
      dashboardQuery.data?.counts?.offers_total ??
      liveRecentOffers.length + liveNeedsConfirmation.length,
    needsConfirmation:
      dashboardQuery.data?.counts?.needs_confirmation ??
      liveNeedsConfirmation.length,
    newOpportunities:
      dashboardQuery.data?.counts?.new_opportunities ?? liveOpportunities.length,
    unreadNotifications: liveUpdates.filter((u) => !u.isRead).length,
  };

  const isNewStore =
    !isFullLoading &&
    !allQueriesFailed &&
    dashboardQuery.isSuccess &&
    (dashboardQuery.data.counts?.offers_total ?? 0) === 0;

  return {
    isMocked: false,
    mockMode: null,
    isFullLoading,
    isFullOfflineError: allQueriesFailed,
    isNewStore,
    storeName: dashboardQuery.data?.store_name || "",
    counts,
    needsConfirmation: {
      items: liveNeedsConfirmation,
      isLoading: needsConfirmationQuery.isLoading,
      isError:
        needsConfirmationQuery.isError ||
        partialErrors.has("needs_confirmation"),
      retry: retryNeedsConfirmation,
    },
    opportunities: {
      items: liveOpportunities,
      isLoading: opportunitiesQuery.isLoading,
      isError:
        opportunitiesQuery.isError || partialErrors.has("opportunities"),
      retry: retryOpportunities,
    },
    updates: {
      items: liveUpdates,
      isLoading: notificationsQuery.isLoading,
      isError: notificationsQuery.isError || partialErrors.has("updates"),
      retry: retryUpdates,
    },
    recentOffers: {
      items: liveRecentOffers,
      isLoading: recentOffersQuery.isLoading,
      isError:
        recentOffersQuery.isError || partialErrors.has("recently_updated"),
      retry: retryRecentOffers,
    },
    justConfirmedIds,
    updatePrice: priceMutation.mutateAsync,
    savingPriceOfferId: priceMutation.isPending
      ? priceMutation.variables?.offerId ?? null
      : null,
    confirmAvailability: confirmMutation.mutateAsync,
    confirmingOfferId: confirmMutation.isPending
      ? confirmMutation.variables?.offerId ?? null
      : null,
    retryAll,
  };
}
