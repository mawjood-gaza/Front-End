"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  ApiError,
  apiDelete,
  apiGet,
  apiGetAllPages,
  apiGetList,
  apiPatch,
  apiPost,
} from "@/lib/api/client";
import { useMe } from "@/lib/hooks/useMe";
import {
  DRAFTS_PAGE_SIZE,
  mapImportDraft,
  type DraftTab,
  type ImportDraft,
  type ImportDraftDto,
  type ImportDraftPatch,
  type ImportDraftStatus,
} from "@/lib/merchant/importDrafts";
import type {
  ImportStatus,
  ImportType,
  MerchantImportDto,
} from "@/lib/merchant/importHelpers";
import { getMockImport, startMockProcessing } from "@/lib/merchant/importMock";
import type { PublishApi, PublishResponse } from "@/lib/merchant/importPublish";
import {
  deleteMockDraft,
  getMockReviewImport,
  listMockDrafts,
  patchMockDraft,
  publishMockDrafts,
  type ReviewMockScenario,
} from "@/lib/merchant/importReviewMock";

const POLL_INTERVAL_MS = 3_000;
const POLL_LIMIT_MS = 3 * 60_000;
const MAX_RECENT_IMPORTS = 5;

export type ImportView = MerchantImportDto & { fileName: string | null };

// ---------------------------------------------------------------------------
// Recent imports on this device. The backend has no "list my imports" endpoint,
// so ids are remembered per user and their state is always read from the server.
// ---------------------------------------------------------------------------

type RecentImport = { id: string; fileName: string };

const recentKey = (userId: string) => `mawjood_recent_imports:${userId}`;

function readRecentImports(userId: string | undefined): RecentImport[] {
  if (!userId) return [];
  try {
    const parsed: unknown = JSON.parse(
      window.localStorage.getItem(recentKey(userId)) ?? "[]",
    );
    return Array.isArray(parsed)
      ? parsed.filter(
          (x): x is RecentImport =>
            typeof x?.id === "string" && typeof x?.fileName === "string",
        )
      : [];
  } catch {
    return [];
  }
}

function writeRecentImports(userId: string, items: RecentImport[]) {
  try {
    window.localStorage.setItem(
      recentKey(userId),
      JSON.stringify(items.slice(0, MAX_RECENT_IMPORTS)),
    );
  } catch {
    // Storage blocked: the saved drafts list just stays empty.
  }
}

export function useRecentImports(isMocked: boolean) {
  const { data: me } = useMe(!isMocked);
  const userId = me?.id;

  return useQuery<ImportView[]>({
    queryKey: ["merchant", "imports", "recent", isMocked ? "mock" : userId],
    enabled: isMocked || Boolean(userId),
    queryFn: async () => {
      if (isMocked) return [getMockImport("mock-done")];
      const recent = readRecentImports(userId);
      const results = await Promise.allSettled(
        recent.map((item) => apiGet<MerchantImportDto>(`/merchant/imports/${item.id}`)),
      );
      const firstError = results.find((r) => r.status === "rejected");
      const views = results.flatMap((r, i) =>
        r.status === "fulfilled" ? [{ ...r.value, fileName: recent[i].fileName }] : [],
      );
      const isGone = (r: PromiseSettledResult<unknown>) =>
        r.status === "rejected" &&
        r.reason instanceof ApiError &&
        r.reason.status === 404;
      if (userId && results.some(isGone)) {
        writeRecentImports(userId, recent.filter((_, i) => !isGone(results[i])));
      }
      if (views.length === 0 && firstError && !isGone(firstError)) {
        throw (firstError as PromiseRejectedResult).reason;
      }
      return views.filter(
        (v) =>
          v.status !== "failed" &&
          (v.status !== "ready" || v.draft_counts.total > v.draft_counts.published),
      );
    },
  });
}

// ---------------------------------------------------------------------------
// One import
// ---------------------------------------------------------------------------

const importKey = (id: string) => ["merchant", "imports", "detail", id] as const;

export function isImportProcessing(status: ImportStatus | undefined): boolean {
  return status === "uploaded" || status === "processing";
}

export function useImportStatus(
  id: string,
  isMocked: boolean,
  reviewMock: ReviewMockScenario | null = null,
) {
  const { data: me, isLoading: meLoading } = useMe(!isMocked);
  const userId = me?.id;
  const [timedOut, setTimedOut] = useState(false);

  const query = useQuery<ImportView>({
    queryKey: reviewMock ? [...importKey(id), reviewMock] : importKey(id),
    enabled: isMocked || !meLoading,
    queryFn: async () => {
      if (reviewMock) return { ...getMockReviewImport(reviewMock, id), fileName: null };
      if (isMocked) return getMockImport(id);
      const data = await apiGet<MerchantImportDto>(
        `/merchant/imports/${encodeURIComponent(id)}`,
      );
      const fileName =
        readRecentImports(userId).find((item) => item.id === id)?.fileName ?? null;
      return { ...data, fileName };
    },
    refetchInterval: (q) => {
      if (timedOut || !isImportProcessing(q.state.data?.status)) return false;
      const error = q.state.error;
      if (error instanceof ApiError && [401, 403, 404].includes(error.status)) return false;
      return POLL_INTERVAL_MS;
    },
  });

  const isProcessing = isImportProcessing(query.data?.status);
  useEffect(() => {
    if (!isProcessing || timedOut) return;
    const timer = window.setTimeout(() => setTimedOut(true), POLL_LIMIT_MS);
    return () => window.clearTimeout(timer);
  }, [isProcessing, timedOut]);

  return {
    ...query,
    timedOut,
    resumePolling: () => {
      setTimedOut(false);
      void query.refetch();
    },
  };
}

export function useCreateImport(isMocked: boolean) {
  const { data: me } = useMe(!isMocked);
  const userId = me?.id;

  return useMutation<
    { id: string },
    ApiError,
    {
      type: ImportType;
      fileUrl: string;
      fileName: string;
      durationSeconds?: number;
      idempotencyKey: string;
    }
  >({
    mutationFn: async ({ type, fileUrl, fileName, durationSeconds, idempotencyKey }) => {
      if (isMocked) {
        await new Promise((resolve) => window.setTimeout(resolve, 500));
        const id = type === "video" ? "mock-video" : "mock-excel";
        if (type === "video") startMockProcessing(id);
        return { id };
      }
      const created = await apiPost<MerchantImportDto>(
        "/merchant/imports",
        {
          type,
          file_url: fileUrl,
          ...(durationSeconds === undefined ? {} : { duration_seconds: durationSeconds }),
        },
        { headers: { "Idempotency-Key": idempotencyKey } },
      );
      if (userId) {
        writeRecentImports(userId, [
          { id: created.id, fileName },
          ...readRecentImports(userId).filter((item) => item.id !== created.id),
        ]);
      }
      return { id: created.id };
    },
  });
}

export function useApplyColumnMapping(id: string, isMocked: boolean) {
  const queryClient = useQueryClient();

  return useMutation<MerchantImportDto, ApiError, Record<string, string>>({
    mutationFn: async (mapping) => {
      if (isMocked) {
        await new Promise((resolve) => window.setTimeout(resolve, 500));
        startMockProcessing(id);
        return getMockImport(id);
      }
      return apiPost<MerchantImportDto>(
        `/merchant/imports/${encodeURIComponent(id)}/column-mapping`,
        { mapping },
      );
    },
    onSuccess: (data) => {
      queryClient.setQueryData<ImportView>(importKey(id), (prev) => ({
        ...data,
        fileName: prev?.fileName ?? null,
      }));
    },
    onError: (error) => {
      // INVALID_STATE: the import moved on (for example in another tab).
      if (error.status === 409) {
        void queryClient.invalidateQueries({ queryKey: importKey(id) });
      }
    },
  });
}

// ---------------------------------------------------------------------------
// Drafts of one import (review page)
// ---------------------------------------------------------------------------

const draftsPath = (importId: string) =>
  `/merchant/imports/${encodeURIComponent(importId)}/drafts`;
const draftPath = (importId: string, draftId: string) =>
  `${draftsPath(importId)}/${encodeURIComponent(draftId)}`;

/** Counts, drafts and the saved-imports list all change together. */
export function invalidateImports(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: ["merchant", "imports"] });
}

/** Every draft with a status (or all of them), 50 per request. */
export async function fetchAllDrafts(
  importId: string,
  mock: ReviewMockScenario | null,
  status?: ImportDraftStatus,
  signal?: AbortSignal,
): Promise<ImportDraft[]> {
  const dtos = mock
    ? await listMockDrafts(mock, status)
    : (
        await apiGetAllPages<ImportDraftDto>(draftsPath(importId), {
          query: { status },
          signal,
        })
      ).data;
  return dtos.map(mapImportDraft);
}

type DraftsPage = { items: ImportDraft[]; total: number };

function slicePage(drafts: ImportDraft[], page: number): DraftsPage {
  const start = (page - 1) * DRAFTS_PAGE_SIZE;
  return { items: drafts.slice(start, start + DRAFTS_PAGE_SIZE), total: drafts.length };
}

/**
 * One page of a tab. The server cannot exclude published drafts from "all", so
 * once some are published that tab reads every draft and pages them here.
 */
export function useImportDrafts({
  importId,
  tab,
  page,
  hasPublished,
  enabled,
  mock,
}: {
  importId: string;
  tab: DraftTab;
  page: number;
  hasPublished: boolean;
  enabled: boolean;
  mock: ReviewMockScenario | null;
}) {
  const status = tab === "all" ? undefined : tab;
  const pagesHere = Boolean(mock) || (tab === "all" && hasPublished);
  const baseKey = ["merchant", "imports", "drafts", importId, mock ?? "live", tab] as const;

  const serverPage = useQuery<DraftsPage>({
    queryKey: [...baseKey, page],
    enabled: enabled && !pagesHere,
    placeholderData: (previous, query) =>
      query?.queryKey[3] === importId && query.queryKey[5] === tab ? previous : undefined,
    queryFn: async () => {
      const res = await apiGetList<ImportDraftDto>(draftsPath(importId), {
        query: { status, page, limit: DRAFTS_PAGE_SIZE },
      });
      return { items: res.data.map(mapImportDraft), total: res.meta.total };
    },
  });

  const openDrafts = useQuery<ImportDraft[]>({
    queryKey: [...baseKey, "open"],
    enabled: enabled && pagesHere,
    queryFn: async ({ signal }) =>
      (await fetchAllDrafts(importId, mock, status, signal)).filter(
        (draft) => draft.status !== "published",
      ),
  });

  const query = pagesHere ? openDrafts : serverPage;
  return {
    data: pagesHere
      ? openDrafts.data && slicePage(openDrafts.data, page)
      : serverPage.data,
    isPlaceholderData: !pagesHere && serverPage.isPlaceholderData,
    error: query.error,
    refetch: () => void query.refetch(),
  };
}

async function patchDraft(
  importId: string,
  mock: ReviewMockScenario | null,
  draftId: string,
  patch: ImportDraftPatch,
): Promise<ImportDraft> {
  return mapImportDraft(
    mock
      ? await patchMockDraft(mock, draftId, patch)
      : await apiPatch<ImportDraftDto>(draftPath(importId, draftId), patch),
  );
}

export function useUpdateDraft(importId: string, mock: ReviewMockScenario | null) {
  const queryClient = useQueryClient();
  return useMutation<ImportDraft, ApiError, { draftId: string; patch: ImportDraftPatch }>({
    networkMode: "always",
    mutationFn: ({ draftId, patch }) => patchDraft(importId, mock, draftId, patch),
    // Also after an error: a 404 or 409 means this list is out of date.
    onSettled: () => void invalidateImports(queryClient),
  });
}

export function useDeleteDraft(importId: string, mock: ReviewMockScenario | null) {
  const queryClient = useQueryClient();
  return useMutation<void, ApiError, string>({
    networkMode: "always",
    mutationFn: async (draftId) => {
      if (mock) await deleteMockDraft(mock, draftId);
      else await apiDelete(draftPath(importId, draftId));
    },
    onSettled: () => void invalidateImports(queryClient),
  });
}

/** The server calls behind lib/merchant/importPublish.ts. */
export function createPublishApi(
  importId: string,
  mock: ReviewMockScenario | null,
): PublishApi {
  return {
    markAvailable: (draftId) =>
      patchDraft(importId, mock, draftId, { availability_status: "available" }),
    publish: (draftIds, idempotencyKey) =>
      mock
        ? publishMockDrafts(mock, draftIds)
        : apiPost<PublishResponse>(
            `/merchant/imports/${encodeURIComponent(importId)}/publish`,
            { draft_ids: draftIds },
            { headers: { "Idempotency-Key": idempotencyKey } },
          ),
    listPublishedIds: async () =>
      new Set((await fetchAllDrafts(importId, mock, "published")).map((d) => d.id)),
  };
}
