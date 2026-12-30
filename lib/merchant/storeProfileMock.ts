import {
  createDefaultWorkingHours,
  type WorkingHoursMap,
} from "@/components/store-application/types";
import type { components } from "@/lib/api/schema";

export type StoreMockFailMode = "save" | "upload";

export type StoreProfileMockFlags = {
  isMocked: boolean;
  noImg: boolean;
  mockFail: StoreMockFailMode | null;
  querySuffix: string;
};

export function parseStoreMockFlags(searchParams: {
  get: (key: string) => string | null;
  has: (key: string) => boolean;
}): StoreProfileMockFlags {
  if (process.env.NODE_ENV === "production") {
    return {
      isMocked: false,
      noImg: false,
      mockFail: null,
      querySuffix: "",
    };
  }

  const mockParam = searchParams.get("mock");
  const noImg = mockParam === "noimg";
  const isMocked = searchParams.has("mock");
  const rawFail = searchParams.get("mockFail");
  const mockFail: StoreMockFailMode | null =
    rawFail === "save" || rawFail === "upload" ? rawFail : null;

  let querySuffix = "";
  if (isMocked) {
    const params = new URLSearchParams();
    params.set("mock", noImg ? "noimg" : "1");
    if (mockFail) params.set("mockFail", mockFail);
    querySuffix = `?${params.toString()}`;
  }

  return { isMocked, noImg, mockFail, querySuffix };
}

export type StoreClosureEntry = {
  id?: string;
  startDate: string;
  endDate?: string;
  reason?: string;
  status: "active" | "upcoming";
};

export type StoreProfileViewModel = {
  id: string;
  name: string;
  description: string;
  imageUrl: string | null;
  categoryLabel: string;
  areaName: string;
  phone: string;
  whatsapp: string | null;
  addressText: string | null;
  latitude: number | null;
  longitude: number | null;
  workingHours: WorkingHoursMap;
  activeOrUpcomingClosure: StoreClosureEntry | null;
  hasPendingMajorChanges: boolean;
};

export const MOCK_STORE_PROFILE_BASE: StoreProfileViewModel = {
  id: "mock-store-id",
  name: "متجر الرمال",
  description: "إكسسوارات موبايل وشواحن وسماعات أصلية.",
  imageUrl: "/images/store-avatar.png",
  categoryLabel: "إلكترونيات، شواحن وكوابل",
  areaName: "الرمال",
  phone: "+970590000000",
  whatsapp: "+970590000000",
  addressText: null,
  latitude: 31.5017,
  longitude: 34.4668,
  workingHours: createDefaultWorkingHours(),
  activeOrUpcomingClosure: null,
  hasPendingMajorChanges: false,
};

let devMockStorePatch: Partial<StoreProfileViewModel> | null = null;

export function getDevMockStoreProfile(noImg: boolean): StoreProfileViewModel {
  const base: StoreProfileViewModel = {
    ...MOCK_STORE_PROFILE_BASE,
    imageUrl: noImg ? null : MOCK_STORE_PROFILE_BASE.imageUrl,
  };
  if (!devMockStorePatch) return base;
  return {
    ...base,
    ...devMockStorePatch,
  };
}

export function updateDevMockStoreProfile(
  patch: Partial<StoreProfileViewModel>,
) {
  devMockStorePatch = {
    ...(devMockStorePatch ?? {}),
    ...patch,
  };
}

export function buildMockStoreResponseDto(
  view: StoreProfileViewModel,
): components["schemas"]["StoreResponseDto"] {
  const now = new Date().toISOString();
  return {
    id: view.id,
    merchant_id: "mock-merchant-id",
    area_id: "mock-area-rimal",
    primary_category_id: "mock-cat-electronics",
    name: view.name,
    description: view.description as unknown as Record<string, never>,
    image_url: view.imageUrl as unknown as Record<string, never> | null,
    latitude: view.latitude ?? 31.5017,
    longitude: view.longitude ?? 34.4668,
    phone: view.phone,
    whatsapp: view.whatsapp as unknown as Record<string, never> | null,
    working_hours: view.workingHours as unknown as Record<string, never>,
    exceptional_closures: [],
    status: "approved",
    rejection_reason: null,
    suspension_reason: null,
    verification_notes: [],
    pending_major_changes: null,
    submitted_at: now,
    approved_at: now as unknown as Record<string, never>,
    is_open_now: true,
    closure_reason: null,
    reopens_at: null,
    has_coordinates: Boolean(view.latitude && view.longitude),
    has_whatsapp: Boolean(view.whatsapp),
    created_at: now,
    updated_at: now,
  };
}
