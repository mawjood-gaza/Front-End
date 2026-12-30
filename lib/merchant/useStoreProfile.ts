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
import { ApiError, apiGet, apiPatch } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import {
  buildMockStoreResponseDto,
  getDevMockStoreProfile,
  updateDevMockStoreProfile,
  type StoreClosureEntry,
  type StoreProfileViewModel,
} from "@/lib/merchant/storeProfileMock";
import { useStoreAccess, type StoreResponse } from "@/lib/merchant/useStoreAccess";

type UpdateRoutineStoreDto = components["schemas"]["UpdateRoutineStoreDto"];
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

function getGazaTodayIsoDate(): string {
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

function pickActiveOrUpcomingClosure(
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
      endDate: end !== start ? end : undefined,
      reason: typeof c.reason === "string" && c.reason.trim() ? c.reason.trim() : undefined,
      status: start <= todayIso && todayIso <= end ? "active" : "upcoming",
    });
  }

  if (normalized.length === 0) return null;
  normalized.sort((a, b) => a.startDate.localeCompare(b.startDate));
  return normalized[0];
}

export function useStoreProfileData({
  isMocked,
  noImg,
}: {
  isMocked: boolean;
  noImg: boolean;
}) {
  const { store, isLoading: storeLoading } = useStoreAccess();

  const categoriesQuery = useQuery<CategoryDto[]>({
    queryKey: ["public", "categories", "tree", "raw"],
    enabled: !isMocked,
    staleTime: 10 * 60 * 1000,
    queryFn: () => apiGet<CategoryDto[]>("/categories", { query: { tree: true } }),
  });

  const areasQuery = useQuery<AreaDto[]>({
    queryKey: ["public", "areas"],
    enabled: !isMocked,
    staleTime: 10 * 60 * 1000,
    queryFn: () => apiGet<AreaDto[]>("/areas"),
  });

  const profile: StoreProfileViewModel | null = useMemo(() => {
    if (isMocked) {
      return getDevMockStoreProfile(noImg);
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

    const areaMatch = (areasQuery.data ?? []).find((a) => a.id === store.area_id);
    const areaName = areaMatch?.name_ar ?? "";

    const rawRecord = store as unknown as Record<string, unknown>;
    const addressVal = safeText(rawRecord.address_text) || safeText(rawRecord.address);

    return {
      id: store.id,
      name: store.name,
      description: safeText(store.description),
      imageUrl: safeText(store.image_url) || null,
      categoryLabel,
      areaName,
      phone: store.phone,
      whatsapp: safeText(store.whatsapp) || null,
      addressText: addressVal || null,
      latitude: typeof store.latitude === "number" ? store.latitude : null,
      longitude: typeof store.longitude === "number" ? store.longitude : null,
      workingHours: fromBackendWorkingHours(store.working_hours),
      activeOrUpcomingClosure: pickActiveOrUpcomingClosure(
        store.exceptional_closures,
      ),
      hasPendingMajorChanges: store.pending_major_changes?.status === "pending",
    };
  }, [areasQuery.data, categoriesQuery.data, isMocked, noImg, store]);

  return {
    profile,
    isLoading: !isMocked && storeLoading,
    isError: !isMocked && !storeLoading && !store,
  };
}

export function useUpdateStoreRoutine({
  isMocked,
  mockFailSave,
}: {
  isMocked: boolean;
  mockFailSave: boolean;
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

        const current = getDevMockStoreProfile(false);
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
