"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ApiError,
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
  authFetch,
  toClientTransportError,
} from "@/lib/api/client";
import type { UserProfile } from "@/lib/api/constants";
import { getApiErrorMessage } from "@/lib/api/errors";
import type { components } from "@/lib/api/schema";
import {
  buildMockNotificationPreferences,
  type AccountMockFailMode,
  type NotificationPreferencesDto,
} from "@/lib/merchant/accountMock";

export type UpdateNotificationPreferencesDto =
  components["schemas"]["UpdateNotificationPreferencesDto"];
export type RequestEmailChangeResponseDto =
  components["schemas"]["RequestEmailChangeResponseDto"];
export type DeleteMeResponseDto =
  components["schemas"]["DeleteMeResponseDto"];

const NOTIF_PREFS_KEY = ["merchant", "notification-preferences"] as const;

const MOCK_DELAY_MS = 350;

function wait(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export function useUpdateLanguage({
  isMocked,
  mockFail,
}: {
  isMocked: boolean;
  mockFail: AccountMockFailMode | null;
}) {
  const queryClient = useQueryClient();

  return useMutation<UserProfile, ApiError, "ar" | "en">({
    mutationFn: async (preferred_language) => {
      if (isMocked) {
        await wait(MOCK_DELAY_MS);
        if (mockFail === "save") {
          throw new ApiError({
            status: 500,
            code: "SERVICE_UNAVAILABLE",
            message: getApiErrorMessage("SERVICE_UNAVAILABLE"),
          });
        }
        const current = queryClient.getQueryData<UserProfile>(["auth", "me"]);
        return {
          ...(current as UserProfile),
          preferred_language,
        };
      }

      return apiPatch<UserProfile>("/me", { preferred_language });
    },
    onSuccess: (updated) => {
      if (!isMocked) {
        queryClient.setQueryData(["auth", "me"], updated);
        void queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      }
    },
  });
}

export function useRequestEmailChange({
  isMocked,
  mockFail,
}: {
  isMocked: boolean;
  mockFail: AccountMockFailMode | null;
}) {
  return useMutation<
    RequestEmailChangeResponseDto,
    ApiError,
    { new_email: string; password?: string; google_id_token?: string }
  >({
    mutationFn: async (payload) => {
      if (isMocked) {
        await wait(MOCK_DELAY_MS);
        if (mockFail === "pass") {
          throw new ApiError({
            status: 401,
            code: "INVALID_PASSWORD",
            message: "كلمة السر الحالية غلط",
          });
        }
        if (mockFail === "save") {
          throw new ApiError({
            status: 500,
            code: "SERVICE_UNAVAILABLE",
            message: getApiErrorMessage("SERVICE_UNAVAILABLE"),
          });
        }
        return {
          sent: true,
          new_email: payload.new_email,
          expires_in_seconds: 600,
        };
      }

      return apiPost<RequestEmailChangeResponseDto>(
        "/me/email/request-change",
        payload,
      );
    },
  });
}

export function useVerifyEmailChange({
  isMocked,
  mockFail,
}: {
  isMocked: boolean;
  mockFail: AccountMockFailMode | null;
}) {
  const queryClient = useQueryClient();

  return useMutation<
    UserProfile,
    ApiError,
    { new_email: string; code: string }
  >({
    mutationFn: async (payload) => {
      if (isMocked) {
        await wait(MOCK_DELAY_MS);
        if (mockFail === "code") {
          throw new ApiError({
            status: 401,
            code: "INVALID_OTP_TOKEN",
            message: getApiErrorMessage("INVALID_OTP_TOKEN"),
          });
        }
        const current = queryClient.getQueryData<UserProfile>(["auth", "me"]);
        return {
          ...(current as UserProfile),
          email: payload.new_email as unknown as Record<string, never>,
          email_verified: true,
        };
      }

      return apiPost<UserProfile>("/me/email/verify-change", payload);
    },
    onSuccess: (updated) => {
      if (!isMocked) {
        queryClient.setQueryData(["auth", "me"], updated);
        void queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      }
    },
  });
}

export function useSetPassword({
  isMocked,
  mockFail,
}: {
  isMocked: boolean;
  mockFail: AccountMockFailMode | null;
}) {
  const queryClient = useQueryClient();

  return useMutation<
    UserProfile | null,
    ApiError,
    { new_password: string; current_password?: string }
  >({
    mutationFn: async (payload) => {
      if (isMocked) {
        await wait(MOCK_DELAY_MS);
        if (mockFail === "pass") {
          throw new ApiError({
            status: 401,
            code: "INVALID_PASSWORD",
            message: "كلمة السر الحالية غلط",
          });
        }
        if (mockFail === "save") {
          throw new ApiError({
            status: 500,
            code: "SERVICE_UNAVAILABLE",
            message: getApiErrorMessage("SERVICE_UNAVAILABLE"),
          });
        }
        return null;
      }

      try {
        const res = await authFetch("/api/auth/set-password", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(payload),
          cache: "no-store",
        });

        const contentType = res.headers.get("content-type") ?? "";
        const json = contentType.includes("application/json")
          ? ((await res.json().catch(() => null)) as {
              success?: boolean;
              user?: UserProfile;
              error_code?: string;
              message?: string;
              details?: unknown;
              request_id?: string;
            } | null)
          : null;

        if (!res.ok || !json?.success) {
          const code = json?.error_code ?? "UNKNOWN_ERROR";
          throw new ApiError({
            status: res.status,
            code,
            message: getApiErrorMessage(code, json?.message),
            details: json?.details,
            requestId:
              json?.request_id ?? res.headers.get("x-request-id") ?? undefined,
          });
        }

        return json.user ?? null;
      } catch (err) {
        throw toClientTransportError(err);
      }
    },
    onSuccess: (user) => {
      if (!isMocked && user) {
        queryClient.setQueryData(["auth", "me"], user);
        void queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      }
    },
  });
}

export function useNotificationPreferences({
  isMocked,
  enabled = true,
}: {
  isMocked: boolean;
  enabled?: boolean;
}) {
  return useQuery<NotificationPreferencesDto>({
    queryKey: [...NOTIF_PREFS_KEY, isMocked ? "mock" : "live"],
    enabled,
    staleTime: 60_000,
    queryFn: async () => {
      if (isMocked) {
        return buildMockNotificationPreferences();
      }
      return apiGet<NotificationPreferencesDto>(
        "/me/notification-preferences",
      );
    },
  });
}

function mergePreferences(
  current: NotificationPreferencesDto,
  patch: UpdateNotificationPreferencesDto,
): NotificationPreferencesDto {
  return {
    ...current,
    ...(patch.push_enabled !== undefined
      ? { push_enabled: patch.push_enabled }
      : {}),
    ...(patch.email_enabled !== undefined
      ? { email_enabled: patch.email_enabled }
      : {}),
    types: {
      ...current.types,
      ...(patch.types ?? {}),
    },
  };
}

export function useUpdateNotificationPreference({
  isMocked,
  mockFail,
}: {
  isMocked: boolean;
  mockFail: AccountMockFailMode | null;
}) {
  const queryClient = useQueryClient();
  const key = [...NOTIF_PREFS_KEY, isMocked ? "mock" : "live"] as const;

  return useMutation<
    NotificationPreferencesDto,
    ApiError,
    UpdateNotificationPreferencesDto,
    { previous: NotificationPreferencesDto | undefined }
  >({
    mutationFn: async (patch) => {
      if (isMocked) {
        await wait(MOCK_DELAY_MS);
        if (mockFail === "save") {
          throw new ApiError({
            status: 500,
            code: "SERVICE_UNAVAILABLE",
            message: getApiErrorMessage("SERVICE_UNAVAILABLE"),
          });
        }
        const current =
          queryClient.getQueryData<NotificationPreferencesDto>(key) ??
          buildMockNotificationPreferences();
        return mergePreferences(current, patch);
      }

      return apiPatch<NotificationPreferencesDto>(
        "/me/notification-preferences",
        patch,
      );
    },
    onMutate: async (patch) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous =
        queryClient.getQueryData<NotificationPreferencesDto>(key);
      if (previous) {
        queryClient.setQueryData<NotificationPreferencesDto>(
          key,
          mergePreferences(previous, patch),
        );
      }
      return { previous };
    },
    onError: (_error, _patch, context) => {
      if (context?.previous) {
        queryClient.setQueryData(key, context.previous);
      }
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(key, updated);
    },
  });
}

export function useDeleteAccount({
  isMocked,
  mockFail,
}: {
  isMocked: boolean;
  mockFail: AccountMockFailMode | null;
}) {
  const queryClient = useQueryClient();

  return useMutation<
    DeleteMeResponseDto,
    ApiError,
    { password?: string; google_id_token?: string; reason?: string }
  >({
    mutationFn: async (payload) => {
      if (isMocked) {
        await wait(MOCK_DELAY_MS);
        if (mockFail === "pass") {
          throw new ApiError({
            status: 401,
            code: "INVALID_PASSWORD",
            message: "كلمة السر غلط",
          });
        }
        if (mockFail === "save") {
          throw new ApiError({
            status: 500,
            code: "SERVICE_UNAVAILABLE",
            message: getApiErrorMessage("SERVICE_UNAVAILABLE"),
          });
        }
        return {
          deleted: false,
          deletion_request_pending: true,
          store_suspended: true,
        };
      }

      return apiDelete<DeleteMeResponseDto>("/me", { body: payload });
    },
    onSuccess: (res) => {
      if (!isMocked && (res.deletion_request_pending || res.store_suspended)) {
        void queryClient.invalidateQueries({ queryKey: ["merchant", "store"] });
        void queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      }
    },
  });
}
