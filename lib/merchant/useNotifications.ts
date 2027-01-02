"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import {
  ApiError,
  apiGet,
  apiGetList,
  apiPatch,
  apiPost,
} from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import {
  mapClarification,
  type Clarification,
  type MerchantReportDto,
  type NotificationDto,
} from "@/lib/merchant/notifications";
import {
  countMockUnread,
  getMockReport,
  listMockNotifications,
  listMockReports,
  markMockRead,
  parseNotificationsMock,
  type ClarificationMockMode,
  type NotificationsMockMode,
} from "@/lib/merchant/notificationsMock";
import { isDevMockMode } from "@/lib/mock/guard";

export const NOTIFICATIONS_PAGE_SIZE = 20;
const UNREAD_POLL_MS = 60_000;
const STALE_MS = 30_000;

type ListPage<T> = { items: T[]; total: number };
type Mock = NotificationsMockMode | null;

const ROOT_KEY = ["merchant", "notifications"] as const;
const READ_MUTATION_KEY = [...ROOT_KEY, "read"] as const;
const listKey = (mock: Mock) => [...ROOT_KEY, "list", mock ?? "live"] as const;
const unreadKey = (mock: Mock) => [...ROOT_KEY, "unread-count", mock ?? "live"] as const;
const REPORTS_KEY = ["merchant", "reports"] as const;

export function useNotificationsList({
  unreadOnly,
  page,
  mock,
  enabled = true,
}: {
  unreadOnly: boolean;
  page: number;
  mock: Mock;
  enabled?: boolean;
}) {
  const filter = unreadOnly ? "unread" : "all";
  return useQuery<ListPage<NotificationDto>>({
    queryKey: [...listKey(mock), filter, page],
    enabled,
    staleTime: STALE_MS,
    refetchOnWindowFocus: true,
    networkMode: "always",
    // Keep the old page while the next one loads, but never across tabs.
    placeholderData: (previous, query) =>
      query?.queryKey[3] === (mock ?? "live") && query.queryKey[4] === filter
        ? previous
        : undefined,
    queryFn: async () => {
      if (mock) return listMockNotifications(mock, unreadOnly);
      const res = await apiGetList<NotificationDto>("/notifications", {
        query: {
          page,
          limit: NOTIFICATIONS_PAGE_SIZE,
          unread_only: unreadOnly || undefined,
        },
      });
      return { items: res.data, total: res.meta.total };
    },
  });
}

/**
 * Unread count for the bell, the sidebar and the tab. They share one query;
 * only the header passes poll, so there is a single timer.
 */
export function useUnreadNotificationsCount({ poll = false } = {}): number | undefined {
  const searchParams = useSearchParams();
  const isMocked = isDevMockMode(searchParams);
  const mock = parseNotificationsMock(searchParams);
  const { data } = useQuery<number>({
    queryKey: unreadKey(mock),
    enabled: !isMocked || Boolean(mock),
    staleTime: STALE_MS,
    refetchInterval: poll && !isMocked ? UNREAD_POLL_MS : false,
    refetchOnWindowFocus: poll && !isMocked ? "always" : false,
    queryFn: async () => {
      if (isMocked) return mock ? countMockUnread(mock) : 0;
      const res = await apiGet<components["schemas"]["UnreadCountResponseDto"]>(
        "/notifications/unread-count",
      );
      return res.unread_count;
    },
  });
  return data;
}

type ReadSnapshot = {
  lists: [readonly unknown[], ListPage<NotificationDto> | undefined][];
  unread: number | undefined;
};

/** Marks one row (or every row without an id) as read in the cache. */
async function applyRead(
  queryClient: QueryClient,
  mock: Mock,
  id?: string,
): Promise<ReadSnapshot> {
  // A list already on its way would bring the old state back.
  await queryClient.cancelQueries({ queryKey: ROOT_KEY });
  const snapshot: ReadSnapshot = {
    lists: queryClient.getQueriesData<ListPage<NotificationDto>>({
      queryKey: listKey(mock),
    }),
    unread: queryClient.getQueryData<number>(unreadKey(mock)),
  };
  queryClient.setQueriesData<ListPage<NotificationDto>>(
    { queryKey: listKey(mock) },
    (page) =>
      page && {
        ...page,
        items: page.items.map((n) => (!id || n.id === id ? { ...n, is_read: true } : n)),
      },
  );
  queryClient.setQueryData<number>(unreadKey(mock), (count) =>
    count === undefined ? undefined : id ? Math.max(0, count - 1) : 0,
  );
  return snapshot;
}

function useReadMutation<TVariables extends string | void>(
  mock: Mock,
  send: (id: TVariables) => Promise<unknown>,
) {
  const queryClient = useQueryClient();
  return useMutation<unknown, ApiError, TVariables, ReadSnapshot>({
    mutationKey: READ_MUTATION_KEY,
    networkMode: "always",
    mutationFn: async (id) => {
      if (mock) markMockRead(mock, id || undefined);
      else await send(id);
    },
    onMutate: (id) => applyRead(queryClient, mock, id || undefined),
    onError: (_error, _id, snapshot) => {
      if (!snapshot) return;
      for (const [key, data] of snapshot.lists) queryClient.setQueryData(key, data);
      queryClient.setQueryData(unreadKey(mock), snapshot.unread);
    },
    onSettled: () => {
      // Refetch once, after the last of several quick reads.
      if (queryClient.isMutating({ mutationKey: READ_MUTATION_KEY }) === 1) {
        void queryClient.invalidateQueries({ queryKey: ROOT_KEY });
      }
    },
  });
}

/** The lists and every tab count, for the retry button. */
export function refetchNotifications(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ROOT_KEY }),
    queryClient.invalidateQueries({ queryKey: REPORTS_KEY }),
  ]);
}

/** Call it only for unread rows: it lowers the unread count by one. */
export function useMarkNotificationRead(mock: Mock) {
  return useReadMutation<string>(mock, (id) =>
    apiPatch(`/notifications/${encodeURIComponent(id)}/read`),
  );
}

export function useMarkAllNotificationsRead(mock: Mock) {
  return useReadMutation<void>(mock, () => apiPost("/notifications/read-all"));
}

// ---------------------------------------------------------------------------
// Clarifications
// ---------------------------------------------------------------------------

export function useClarificationsList(page: number, mock: Mock) {
  return useQuery<ListPage<Clarification>>({
    queryKey: [...REPORTS_KEY, "awaiting", mock ?? "live", page],
    staleTime: STALE_MS,
    refetchOnWindowFocus: true,
    networkMode: "always",
    placeholderData: (previous) => previous,
    queryFn: async () => {
      if (mock) {
        const res = await listMockReports(mock);
        return { items: res.items.map(mapClarification), total: res.total };
      }
      const res = await apiGetList<MerchantReportDto>("/merchant/reports", {
        query: { status: "awaiting_merchant", page, limit: NOTIFICATIONS_PAGE_SIZE },
      });
      return { items: res.data.map(mapClarification), total: res.meta.total };
    },
  });
}

const reportPath = (id: string) => `/merchant/reports/${encodeURIComponent(id)}`;

export function useClarification(id: string, mock: ClarificationMockMode | null) {
  return useQuery<Clarification>({
    queryKey: [...REPORTS_KEY, "detail", mock ?? "live", id],
    staleTime: STALE_MS,
    networkMode: "always",
    queryFn: async () =>
      mapClarification(
        mock ? getMockReport(mock) : await apiGet<MerchantReportDto>(reportPath(id)),
      ),
  });
}

export function useSendClarification(id: string, mock: ClarificationMockMode | null) {
  const queryClient = useQueryClient();
  return useMutation<void, ApiError, string>({
    networkMode: "always",
    mutationFn: async (clarification) => {
      if (mock) {
        await new Promise((resolve) => window.setTimeout(resolve, 700));
        return;
      }
      await apiPost(`${reportPath(id)}/clarification`, { clarification });
    },
    // Also after an error: a timeout may hide a reply that did arrive, and a
    // 409 means the report moved on.
    onSettled: () => void queryClient.invalidateQueries({ queryKey: REPORTS_KEY }),
  });
}
