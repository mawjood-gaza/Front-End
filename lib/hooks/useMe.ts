"use client";

import { useQuery } from "@tanstack/react-query";
import { ApiError, authFetch, toClientTransportError } from "@/lib/api/client";
import type { UserProfile } from "@/lib/api/constants";
import { getApiErrorMessage } from "@/lib/api/errors";

async function fetchMe(): Promise<UserProfile | null> {
  let res: Response;
  try {
    // Goes through the single-flight refresh on 401 TOKEN_EXPIRED.
    res = await authFetch("/api/auth/me", {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
  } catch (error) {
    throw toClientTransportError(error);
  }

  if (res.status === 401) {
    return null;
  }

  if (!res.ok) {
    const json = (await res.json().catch(() => null)) as {
      error_code?: string;
      request_id?: string;
    } | null;
    const code = json?.error_code ?? "ME_FETCH_FAILED";
    throw new ApiError({
      status: res.status,
      code,
      message:
        code === "ME_FETCH_FAILED"
          ? "تعذر جلب بيانات المستخدم."
          : getApiErrorMessage(code),
      requestId: json?.request_id,
    });
  }

  const json = (await res.json()) as { user?: UserProfile | null };
  return json.user ?? null;
}

export function useMe(enabled = true) {
  return useQuery({
    queryKey: ["auth", "me"],
    enabled,
    queryFn: fetchMe,
    staleTime: 5 * 60 * 1000,
  });
}
