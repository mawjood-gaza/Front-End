"use client";

import { useQuery } from "@tanstack/react-query";
import { ApiError } from "@/lib/api/client";
import type { UserProfile } from "@/lib/api/server";

async function fetchMe(): Promise<UserProfile | null> {
  const res = await fetch("/api/auth/me", {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (res.status === 401) {
    return null;
  }

  if (!res.ok) {
    throw new ApiError({
      status: res.status,
      code: "ME_FETCH_FAILED",
      message: "تعذر جلب بيانات المستخدم.",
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
