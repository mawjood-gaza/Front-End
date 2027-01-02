"use client";

import { useQuery, type QueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { ApiError, apiGet } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { resolveSafeNextForRole } from "@/lib/auth/safeNext";
import { useMe } from "@/lib/hooks/useMe";
import { isDevMockMode } from "@/lib/mock/guard";

export type StoreResponse = components["schemas"]["StoreResponseDto"];

export type StoreAccessState =
  | "no_store"
  | "pending"
  | "approved"
  | "needs_changes"
  | "suspended";

export type StoreAccessResult = {
  state: StoreAccessState;
  store: StoreResponse | null;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  isConfirmedNoStore: boolean;
  retry: () => void;
  isMocked: boolean;
};

const VALID_MOCK_STATES: readonly StoreAccessState[] = [
  "pending",
  "approved",
  "needs_changes",
  "suspended",
];

function parseDevMockState(
  raw: string | null,
  hasAnyDevMock: boolean,
): StoreAccessState | null {
  if (!hasAnyDevMock) return null;
  if (raw && (VALID_MOCK_STATES as readonly string[]).includes(raw)) {
    return raw as StoreAccessState;
  }
  return "approved";
}

export function mapStoreStatusToAccessState(
  status?: StoreResponse["status"] | null,
): StoreAccessState {
  switch (status) {
    case "approved":
      return "approved";
    case "pending":
      return "pending";
    case "rejected":
      return "needs_changes";
    case "suspended":
      return "suspended";
    default:
      return "no_store";
  }
}

function buildDevMockStore(mockState: StoreAccessState): StoreResponse | null {
  if (mockState === "no_store") return null;

  const backendStatus: StoreResponse["status"] =
    mockState === "needs_changes" ? "rejected" : mockState;

  const now = new Date().toISOString();

  return {
    id: "mock-store-id",
    merchant_id: "mock-merchant-id",
    area_id: "df879947-3501-4011-a225-a74e1a4625db",
    primary_category_id: "",
    name: "متجر الرمال",
    description: "إكسسوارات موبايل وشواحن" as unknown as Record<string, never>,
    image_url: null,
    latitude: 31.5017,
    longitude: 34.4668,
    phone: "+970590000000",
    whatsapp: "+970590000000" as unknown as Record<string, never>,
    working_hours: {
      sat: { is_open: true, open: "09:00", close: "21:00" },
      sun: { is_open: true, open: "09:00", close: "21:00" },
      mon: { is_open: true, open: "09:00", close: "21:00" },
      tue: { is_open: true, open: "09:00", close: "21:00" },
      wed: { is_open: true, open: "09:00", close: "21:00" },
      thu: { is_open: true, open: "09:00", close: "21:00" },
      fri: { is_open: false },
    } as unknown as Record<string, never>,
    exceptional_closures: [],
    status: backendStatus,
    rejection_reason:
      mockState === "needs_changes"
        ? ("صورة الواجهة مش واضحة والعنوان ناقصه أقرب معلم." as unknown as Record<
            string,
            never
          >)
        : null,
    suspension_reason:
      mockState === "suspended"
        ? ("رقم الواتساب ما بيرد، والإدارة محتاجة رقم شغّال." as unknown as Record<
            string,
            never
          >)
        : null,
    verification_notes: [],
    pending_major_changes: null,
    submitted_at: now,
    approved_at:
      mockState === "approved"
        ? (now as unknown as Record<string, never>)
        : null,
    is_open_now: true,
    closure_reason: null,
    reopens_at: null,
    has_coordinates: true,
    has_whatsapp: true,
    created_at: now,
    updated_at: now,
  };
}

export async function fetchMyStoreOrNull(): Promise<StoreResponse | null> {
  try {
    return await apiGet<StoreResponse>("/merchant/store");
  } catch (err) {
    if (err instanceof ApiError && err.status === 404 && err.code === "NOT_FOUND") {
      return null;
    }
    throw err;
  }
}

/**
 * Resolves where a verified MERCHANT should land right after login or email verification.
 */
export async function resolveMerchantDestination(
  queryClient: QueryClient,
  safeNext?: string | null,
): Promise<string> {
  try {
    const store = await queryClient.fetchQuery({
      queryKey: ["merchant", "store"],
      queryFn: fetchMyStoreOrNull,
      staleTime: 30_000,
    });

    if (!store) {
      return "/merchant/store-application";
    }
    if (store.status === "approved") {
      return resolveSafeNextForRole(safeNext, "MERCHANT");
    }
    return "/merchant/store-application/status";
  } catch {
    return resolveSafeNextForRole(safeNext, "MERCHANT");
  }
}

export function useStoreAccess(): StoreAccessResult {
  const searchParams = useSearchParams();
  const mockParam = searchParams.get("mockState");
  const hasAnyDevMock = isDevMockMode(searchParams);
  const mockState = parseDevMockState(mockParam, hasAnyDevMock);

  const meQuery = useMe(!mockState);
  const me = meQuery.data;
  const canQueryStore =
    !mockState &&
    Boolean(me && me.platform_role === "MERCHANT" && me.email_verified);

  const storeQuery = useQuery<StoreResponse | null>({
    queryKey: ["merchant", "store"],
    enabled: canQueryStore,
    staleTime: 30_000,
    queryFn: fetchMyStoreOrNull,
  });

  if (mockState) {
    return {
      state: mockState,
      store: buildDevMockStore(mockState),
      isLoading: false,
      isError: false,
      error: null,
      isConfirmedNoStore: false,
      retry: () => {},
      isMocked: true,
    };
  }

  const store = storeQuery.data ?? null;
  const isLoading = meQuery.isLoading || (canQueryStore && storeQuery.isLoading);
  const isError = meQuery.isError || (canQueryStore && storeQuery.isError);
  const error = meQuery.isError
    ? meQuery.error
    : canQueryStore && storeQuery.isError
      ? storeQuery.error
      : null;
  const isConfirmedNoStore =
    canQueryStore && storeQuery.isSuccess && storeQuery.data === null;

  const retry = () => {
    if (meQuery.isError || !me) {
      void meQuery.refetch();
    }
    if (canQueryStore && (storeQuery.isError || storeQuery.data === undefined)) {
      void storeQuery.refetch();
    }
  };

  return {
    state: mapStoreStatusToAccessState(store?.status),
    store,
    isLoading,
    isError,
    error,
    isConfirmedNoStore,
    retry,
    isMocked: false,
  };
}
