"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import {
  fromBackendWorkingHours,
  resolveCategoryPair,
  safeText,
  type AreaDto,
  type CategoryDto,
  type DayKey,
} from "@/components/store-application/types";
import { ApiError, apiDelete, apiGet, apiPatch } from "@/lib/api/client";
import { endDateToReturnDate } from "@/lib/merchant/closureDates";
import type { components } from "@/lib/api/schema";
import {
  MOCK_GAZA_AREAS,
  buildMockStoreResponseDto,
  getDevMockStoreProfile,
  updateDevMockStoreProfile,
  type PendingMajorChangesView,
  type StoreClosureEntry,
  type StoreMockScenario,
  type StoreProfileViewModel,
} from "@/lib/merchant/storeProfileMock";
import { useStoreAccess, type StoreResponse } from "@/lib/merchant/useStoreAccess";

type UpdateRoutineStoreDto = components["schemas"]["UpdateRoutineStoreDto"];
type SubmitMajorChangesDto = components["schemas"]["SubmitMajorChangesDto"];
type ExceptionalClosureDto = components["schemas"]["ExceptionalClosureDto"];

export const MAX_STORE_DESCRIPTION_LENGTH = 500;

export function getGazaTodayKey(): DayKey {
  try {
    const weekday = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Gaza",
      weekday: "short",
    })
      .format(new Date())
      .toLowerCase()
      .slice(0, 3);
    if (
      weekday === "sat" ||
      weekday === "sun" ||
      weekday === "mon" ||
      weekday === "tue" ||
      weekday === "wed" ||
      weekday === "thu" ||
      weekday === "fri"
    ) {
      return weekday;
    }
  } catch {
    // Fallback below
  }
  const map: DayKey[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  return map[new Date().getDay()] ?? "sat";
}

export function getGazaTodayIsoDate(): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Gaza",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function pickActiveOrUpcomingClosure(
  closures: ExceptionalClosureDto[] | undefined,
): StoreClosureEntry | null {
  if (!Array.isArray(closures) || closures.length === 0) return null;
  const todayIso = getGazaTodayIsoDate();

  const normalized: StoreClosureEntry[] = [];
  for (const c of closures) {
    const start = (c.start_date ?? c.date ?? "").trim();
    if (!start) continue;
    const end = (c.end_date ?? start).trim();
    if (end < todayIso) continue;
    normalized.push({
      id: c.id,
      startDate: start,
      returnDate: endDateToReturnDate(end),
      reason:
        typeof c.reason === "string" && c.reason.trim()
          ? c.reason.trim()
          : undefined,
      status: start <= todayIso && todayIso <= end ? "active" : "upcoming",
    });
  }

  if (normalized.length === 0) return null;
  normalized.sort((a, b) => a.startDate.localeCompare(b.startDate));
  return normalized[0];
}

function mapPendingMajorChanges(
  raw: StoreResponse["pending_major_changes"],
): PendingMajorChangesView | null {
  if (!raw) return null;
  return {
    status: raw.status,
    fields: (raw.fields ?? {}) as unknown as Record<string, unknown>,
    name: typeof raw.name === "string" ? raw.name : undefined,
    phone: typeof raw.phone === "string" ? raw.phone : undefined,
    whatsapp:
      raw.whatsapp === null
        ? null
        : typeof raw.whatsapp === "string"
          ? raw.whatsapp
          : undefined,
    areaId: typeof raw.area_id === "string" ? raw.area_id : undefined,
    latitude: typeof raw.latitude === "number" ? raw.latitude : undefined,
    longitude: typeof raw.longitude === "number" ? raw.longitude : undefined,
    submittedAt: raw.submitted_at,
    reviewReason:
      typeof raw.review_reason === "string" ? raw.review_reason : null,
  };
}

export function useStoreProfileData({
  isMocked,
  noImg = false,
  scenario = null,
}: {
  isMocked: boolean;
  noImg?: boolean;
  scenario?: StoreMockScenario | null;
}) {
  const effectiveScenario: StoreMockScenario | null = isMocked
    ? scenario ?? (noImg ? "noimg" : "1")
    : null;

  const { store, isLoading: storeLoading } = useStoreAccess();

  const categoriesQuery = useQuery<CategoryDto[]>({
    queryKey: ["public", "categories", "tree", "raw"],
    enabled: !isMocked,
    staleTime: 10 * 60 * 1000,
    queryFn: () =>
      apiGet<CategoryDto[]>("/categories", { query: { tree: true } }),
  });

  const areasQuery = useQuery<AreaDto[]>({
    queryKey: ["public", "areas"],
    enabled: !isMocked,
    staleTime: 10 * 60 * 1000,
    queryFn: () => apiGet<AreaDto[]>("/areas"),
  });

  const areas = useMemo(
    () => (isMocked ? MOCK_GAZA_AREAS : areasQuery.data ?? []),
    [areasQuery.data, isMocked],
  );

  const profile: StoreProfileViewModel | null = useMemo(() => {
    if (isMocked) {
      return getDevMockStoreProfile(effectiveScenario);
    }

    if (!store) return null;

    const categoryPair = resolveCategoryPair(
      categoriesQuery.data ?? [],
      store.primary_category_id,
    );
    const categoryLabel = [
      categoryPair.mainCategory?.name_ar,
      categoryPair.subCategory?.name_ar,
    ]
      .filter(Boolean)
      .join("، ");

    const areaMatch = areas.find((a) => a.id === store.area_id);
    const areaName = areaMatch?.name_ar ?? "";

    const rawRecord = store as unknown as Record<string, unknown>;
    const addressVal =
      safeText(rawRecord.address_text) || safeText(rawRecord.address);

    const rawClosures = Array.isArray(store.exceptional_closures)
      ? store.exceptional_closures
      : [];
    const pendingMajorChanges = mapPendingMajorChanges(
      store.pending_major_changes,
    );

    return {
      id: store.id,
      name: store.name,
      description: safeText(store.description),
      imageUrl: safeText(store.image_url) || null,
      categoryLabel,
      areaId: store.area_id,
      areaName,
      phone: store.phone,
      whatsapp: safeText(store.whatsapp) || null,
      addressText: addressVal || null,
      latitude: typeof store.latitude === "number" ? store.latitude : null,
      longitude: typeof store.longitude === "number" ? store.longitude : null,
      workingHours: fromBackendWorkingHours(store.working_hours),
      rawClosures,
      activeOrUpcomingClosure: pickActiveOrUpcomingClosure(rawClosures),
      pendingMajorChanges,
      hasPendingMajorChanges: pendingMajorChanges?.status === "pending",
    };
  }, [
    areas,
    categoriesQuery.data,
    effectiveScenario,
    isMocked,
    store,
  ]);

  return {
    profile,
    areas,
    isLoading: !isMocked && storeLoading,
    isError: !isMocked && !storeLoading && !store,
  };
}

export function useUpdateStoreRoutine({
  isMocked,
  mockFailSave,
  mockScenario = null,
}: {
  isMocked: boolean;
  mockFailSave: boolean;
  mockScenario?: StoreMockScenario | null;
}) {
  const queryClient = useQueryClient();

  return useMutation<StoreResponse, ApiError, UpdateRoutineStoreDto>({
    mutationFn: async (payload) => {
      if (isMocked) {
        await new Promise((resolve) => window.setTimeout(resolve, 450));
        if (mockFailSave) {
          throw new ApiError({
            status: 500,
            code: "NETWORK_ERROR",
            message: "ما انحفظ التعديل",
          });
        }

        const current = getDevMockStoreProfile(mockScenario ?? "1");
        const patch: Partial<StoreProfileViewModel> = {};
        if ("description" in payload) {
          patch.description =
            typeof payload.description === "string" ? payload.description : "";
        }
        if ("image_url" in payload) {
          patch.imageUrl =
            typeof payload.image_url === "string" ? payload.image_url : null;
        }
        if (payload.working_hours) {
          patch.workingHours = fromBackendWorkingHours(payload.working_hours);
        }
        if (payload.exceptional_closures) {
          const withIds = payload.exceptional_closures.map((c, idx) => ({
            ...c,
            id: c.id ?? `mock-closure-${Date.now()}-${idx}`,
          }));
          patch.rawClosures = withIds;
          patch.activeOrUpcomingClosure = pickActiveOrUpcomingClosure(withIds);
        }
        updateDevMockStoreProfile(patch);
        return buildMockStoreResponseDto({ ...current, ...patch });
      }

      return apiPatch<StoreResponse>("/merchant/store/routine", payload);
    },
    onSuccess: (updated) => {
      if (isMocked) return;
      queryClient.setQueryData(["merchant", "store"], updated);
      void queryClient.invalidateQueries({ queryKey: ["merchant", "store"] });
    },
  });
}

export function useSubmitMajorChanges({
  isMocked,
  mockFailSubmit,
  mockScenario = null,
}: {
  isMocked: boolean;
  mockFailSubmit: boolean;
  mockScenario?: StoreMockScenario | null;
}) {
  const queryClient = useQueryClient();

  return useMutation<StoreResponse, ApiError, SubmitMajorChangesDto>({
    mutationFn: async (payload) => {
      if (isMocked) {
        await new Promise((resolve) => window.setTimeout(resolve, 450));
        if (mockFailSubmit) {
          throw new ApiError({
            status: 500,
            code: "NETWORK_ERROR",
            message: "ما انبعت طلب التعديل",
          });
        }

        const current = getDevMockStoreProfile(mockScenario ?? "1");
        const pending: PendingMajorChangesView = {
          status: "pending",
          fields: { ...payload },
          name: payload.name,
          phone: payload.phone,
          whatsapp: payload.whatsapp as unknown as string | null | undefined,
          areaId: payload.area_id,
          latitude: payload.latitude,
          longitude: payload.longitude,
          submittedAt: new Date().toISOString(),
          reviewReason: null,
        };
        const patch: Partial<StoreProfileViewModel> = {
          pendingMajorChanges: pending,
          hasPendingMajorChanges: true,
        };
        updateDevMockStoreProfile(patch);
        return buildMockStoreResponseDto({ ...current, ...patch });
      }

      return apiPatch<StoreResponse>("/merchant/store/major-changes", payload);
    },
    onSuccess: (updated) => {
      if (isMocked) return;
      queryClient.setQueryData(["merchant", "store"], updated);
      void queryClient.invalidateQueries({ queryKey: ["merchant", "store"] });
    },
  });
}

export function useDeleteStoreClosure({
  isMocked,
  mockFailReopen,
  mockScenario = null,
}: {
  isMocked: boolean;
  mockFailReopen: boolean;
  mockScenario?: StoreMockScenario | null;
}) {
  const queryClient = useQueryClient();

  return useMutation<StoreResponse, ApiError, { closureId: string }>({
    mutationFn: async ({ closureId }) => {
      if (isMocked) {
        await new Promise((resolve) => window.setTimeout(resolve, 450));
        if (mockFailReopen) {
          throw new ApiError({
            status: 500,
            code: "NETWORK_ERROR",
            message: "ما قدرنا نرجّع المتجر كمفتوح",
          });
        }

        const current = getDevMockStoreProfile(mockScenario ?? "1");
        const remaining = current.rawClosures.filter((c) => c.id !== closureId);
        const patch: Partial<StoreProfileViewModel> = {
          rawClosures: remaining,
          activeOrUpcomingClosure: pickActiveOrUpcomingClosure(remaining),
        };
        updateDevMockStoreProfile(patch);
        return buildMockStoreResponseDto({ ...current, ...patch });
      }

      return apiDelete<StoreResponse>(
        `/merchant/store/closures/${closureId}`,
      );
    },
    onSuccess: (updated) => {
      if (isMocked) return;
      queryClient.setQueryData(["merchant", "store"], updated);
      void queryClient.invalidateQueries({ queryKey: ["merchant", "store"] });
    },
  });
}
