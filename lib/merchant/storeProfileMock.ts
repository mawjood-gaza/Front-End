import {
  createDefaultWorkingHours,
  type AreaDto,
  type WorkingHoursMap,
} from "@/components/store-application/types";
import type { components } from "@/lib/api/schema";
import { endDateToReturnDate } from "@/lib/merchant/closureDates";
import { isDevMockMode } from "@/lib/mock/guard";

type ExceptionalClosureDto = components["schemas"]["ExceptionalClosureDto"];

export type StoreMockFailMode =
  | "save"
  | "upload"
  | "submit"
  | "closure"
  | "reopen";

export type StoreMockScenario =
  | "1"
  | "noimg"
  | "pending"
  | "approved"
  | "rejected"
  | "closed"
  | "upcoming";

export type StoreProfileMockFlags = {
  isMocked: boolean;
  scenario: StoreMockScenario | null;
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
      scenario: null,
      noImg: false,
      mockFail: null,
      querySuffix: "",
    };
  }

  const rawMock = searchParams.get("mock");
  const isMocked = isDevMockMode(searchParams);
  let scenario: StoreMockScenario | null = null;
  if (isMocked) {
    if (
      rawMock === "noimg" ||
      rawMock === "pending" ||
      rawMock === "approved" ||
      rawMock === "rejected" ||
      rawMock === "closed" ||
      rawMock === "upcoming"
    ) {
      scenario = rawMock;
    } else {
      scenario = "1";
    }
  }

  const noImg = scenario === "noimg";
  const rawFail = searchParams.get("mockFail");
  const mockFail: StoreMockFailMode | null =
    rawFail === "save" ||
    rawFail === "upload" ||
    rawFail === "submit" ||
    rawFail === "closure" ||
    rawFail === "reopen"
      ? rawFail
      : null;

  let querySuffix = "";
  if (isMocked) {
    const params = new URLSearchParams();
    params.set("mock", scenario ?? "1");
    if (mockFail) params.set("mockFail", mockFail);
    querySuffix = `?${params.toString()}`;
  }

  return { isMocked, scenario, noImg, mockFail, querySuffix };
}

export type StoreClosureEntry = {
  id?: string;
  startDate: string;
  /** The first day the store is open again. */
  returnDate: string;
  reason?: string;
  status: "active" | "upcoming";
};

export type PendingMajorChangesView = {
  status: "pending" | "approved" | "rejected";
  fields: Record<string, unknown>;
  name?: string;
  phone?: string;
  whatsapp?: string | null;
  areaId?: string;
  latitude?: number;
  longitude?: number;
  submittedAt: string;
  reviewReason?: string | null;
};

export type StoreProfileViewModel = {
  id: string;
  name: string;
  description: string;
  imageUrl: string | null;
  categoryLabel: string;
  areaId: string;
  areaName: string;
  phone: string;
  whatsapp: string | null;
  addressText: string | null;
  latitude: number | null;
  longitude: number | null;
  workingHours: WorkingHoursMap;
  rawClosures: ExceptionalClosureDto[];
  activeOrUpcomingClosure: StoreClosureEntry | null;
  pendingMajorChanges: PendingMajorChangesView | null;
  hasPendingMajorChanges: boolean;
};

export const MOCK_GAZA_AREAS: AreaDto[] = [
  {
    id: "mock-area-rimal",
    name_ar: "الرمال",
    name_en: "Al-Rimal",
    city: "Gaza City",
    enabled: true,
    latitude: 31.512,
    longitude: 34.448,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "mock-area-nasr",
    name_ar: "النصر",
    name_en: "Al-Nasr",
    city: "Gaza City",
    enabled: true,
    latitude: 31.524,
    longitude: 34.455,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "mock-area-telhawa",
    name_ar: "تل الهوى",
    name_en: "Tel Al-Hawa",
    city: "Gaza City",
    enabled: true,
    latitude: 31.495,
    longitude: 34.442,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "mock-area-shujaiya",
    name_ar: "الشجاعية",
    name_en: "Al-Shujaiya",
    city: "Gaza City",
    enabled: true,
    latitude: 31.501,
    longitude: 34.478,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
  },
];

function addGazaDaysIso(offsetDays: number): string {
  const now = new Date();
  now.setDate(now.getDate() + offsetDays);
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Gaza",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}

export const MOCK_STORE_PROFILE_BASE: StoreProfileViewModel = {
  id: "mock-store-id",
  name: "متجر الرمال",
  description: "إكسسوارات موبايل وشواحن وسماعات أصلية.",
  imageUrl: "/images/store-avatar.png",
  categoryLabel: "إلكترونيات، شواحن وكوابل",
  areaId: "mock-area-rimal",
  areaName: "الرمال",
  phone: "+970590000000",
  whatsapp: "+970590000000",
  addressText: null,
  latitude: 31.5017,
  longitude: 34.4668,
  workingHours: createDefaultWorkingHours(),
  rawClosures: [],
  activeOrUpcomingClosure: null,
  pendingMajorChanges: null,
  hasPendingMajorChanges: false,
};

let devMockStorePatch: Partial<StoreProfileViewModel> | null = null;
let lastMockScenarioKey: string | null = null;

export function resetDevMockIfScenarioChanged(
  scenario: StoreMockScenario | null,
) {
  if (scenario && scenario !== lastMockScenarioKey) {
    devMockStorePatch = null;
    lastMockScenarioKey = scenario;
  }
}

export function getDevMockStoreProfile(
  scenario: StoreMockScenario | null,
): StoreProfileViewModel {
  resetDevMockIfScenarioChanged(scenario);
  const noImg = scenario === "noimg";

  let scenarioRawClosures: ExceptionalClosureDto[] = [];
  let scenarioActiveClosure: StoreClosureEntry | null = null;
  let scenarioPendingChanges: PendingMajorChangesView | null = null;

  if (scenario === "closed") {
    const start = addGazaDaysIso(-1);
    const end = addGazaDaysIso(4);
    scenarioRawClosures = [
      {
        id: "mock-closure-active",
        start_date: start,
        end_date: end,
        reason: "إجازة قصيرة",
      },
    ];
    scenarioActiveClosure = {
      id: "mock-closure-active",
      startDate: start,
      returnDate: endDateToReturnDate(end),
      reason: "إجازة قصيرة",
      status: "active",
    };
  } else if (scenario === "upcoming") {
    const start = addGazaDaysIso(3);
    const end = addGazaDaysIso(7);
    scenarioRawClosures = [
      {
        id: "mock-closure-upcoming",
        start_date: start,
        end_date: end,
        reason: "صيانة في المتجر",
      },
    ];
    scenarioActiveClosure = {
      id: "mock-closure-upcoming",
      startDate: start,
      returnDate: endDateToReturnDate(end),
      reason: "صيانة في المتجر",
      status: "upcoming",
    };
  }

  if (scenario === "pending" || scenario === "approved" || scenario === "rejected") {
    scenarioPendingChanges = {
      status: scenario,
      fields: { whatsapp: "+970591111111" },
      whatsapp: "+970591111111",
      submittedAt: new Date(Date.now() - 3 * 3600_000).toISOString(),
      reviewReason:
        scenario === "rejected"
          ? "الرقم الجديد مش مفعّل على واتساب."
          : null,
    };
  }

  const base: StoreProfileViewModel = {
    ...MOCK_STORE_PROFILE_BASE,
    imageUrl: noImg ? null : MOCK_STORE_PROFILE_BASE.imageUrl,
    whatsapp:
      scenario === "approved"
        ? "+970591111111"
        : MOCK_STORE_PROFILE_BASE.whatsapp,
    rawClosures: scenarioRawClosures,
    activeOrUpcomingClosure: scenarioActiveClosure,
    pendingMajorChanges: scenarioPendingChanges,
    hasPendingMajorChanges: scenarioPendingChanges?.status === "pending",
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
    area_id: view.areaId,
    primary_category_id: "mock-cat-electronics",
    name: view.name,
    description: view.description as unknown as Record<string, never>,
    image_url: view.imageUrl as unknown as Record<string, never> | null,
    latitude: view.latitude ?? 31.5017,
    longitude: view.longitude ?? 34.4668,
    phone: view.phone,
    whatsapp: view.whatsapp as unknown as Record<string, never> | null,
    working_hours: view.workingHours as unknown as Record<string, never>,
    exceptional_closures: view.rawClosures,
    status: "approved",
    rejection_reason: null,
    suspension_reason: null,
    verification_notes: [],
    pending_major_changes: view.pendingMajorChanges
      ? {
          status: view.pendingMajorChanges.status,
          fields: view.pendingMajorChanges.fields as Record<string, never>,
          name: view.pendingMajorChanges.name,
          phone: view.pendingMajorChanges.phone,
          whatsapp: view.pendingMajorChanges.whatsapp as unknown as
            | Record<string, never>
            | null
            | undefined,
          area_id: view.pendingMajorChanges.areaId,
          latitude: view.pendingMajorChanges.latitude,
          longitude: view.pendingMajorChanges.longitude,
          submitted_at: view.pendingMajorChanges.submittedAt,
          review_reason: view.pendingMajorChanges.reviewReason as unknown as
            | Record<string, never>
            | null
            | undefined,
        }
      : null,
    submitted_at: now,
    approved_at: now as unknown as Record<string, never>,
    is_open_now: view.activeOrUpcomingClosure?.status !== "active",
    closure_reason: (view.activeOrUpcomingClosure?.reason ?? null) as unknown as
      | Record<string, never>
      | null,
    reopens_at: (view.activeOrUpcomingClosure?.returnDate ??
      null) as unknown as Record<string, never> | null,
    has_coordinates: Boolean(view.latitude && view.longitude),
    has_whatsapp: Boolean(view.whatsapp),
    created_at: now,
    updated_at: now,
  };
}
