"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AuthAlert } from "@/components/auth/AuthAlert";
import { BoxIcon, CheckCircleIcon } from "@/components/icons/MawjoodIcons";
import {
  importHref,
  ImportPage,
  ImportResultCard,
  importStatusHref,
  LinkButton,
} from "@/components/merchant/import/ImportParts";
import { DraftEditDrawer } from "@/components/merchant/import/review/DraftEditDrawer";
import {
  DraftsList,
  DraftsListSkeleton,
} from "@/components/merchant/import/review/DraftsList";
import {
  PublishConfirmDialog,
  PublishProgressDialog,
} from "@/components/merchant/import/review/PublishDialogs";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadErrorState } from "@/components/ui/LoadErrorState";
import { Pagination } from "@/components/ui/Pagination";
import { TabStrip, type TabStripItem } from "@/components/ui/TabStrip";
import { useToast } from "@/components/ui/Toast";
import { ApiError } from "@/lib/api/client";
import { formatSelectedProductsText } from "@/lib/format/date";
import {
  countOpenDrafts,
  draftDisplayName,
  DRAFTS_PAGE_SIZE,
  formatPublishCount,
  formatPublishedOf,
  formatPublishReady,
  isDraftSelectable,
  mapImportDraft,
  type DraftTab,
  type ImportDraft,
  type ImportDraftCounts,
  type ImportDraftPatch,
} from "@/lib/merchant/importDrafts";
import {
  formatImportedProducts,
  formatNeedsFixProducts,
  formatReadyProducts,
} from "@/lib/merchant/importHelpers";
import {
  MOCK_EDIT_DRAFT_ID,
  MOCK_REMOVE_DRAFT_ID,
  parseReviewMock,
  peekMockDrafts,
  type ReviewMockScenario,
} from "@/lib/merchant/importReviewMock";
import {
  buildCategoryPathLookup,
  useCatalogCategoriesTree,
} from "@/lib/merchant/useAddProduct";
import {
  fetchAllDrafts,
  useDeleteDraft,
  useImportDrafts,
  useImportStatus,
  useUpdateDraft,
} from "@/lib/merchant/useImports";
import { usePublishDrafts, type PublishOutcome } from "@/lib/merchant/usePublishDrafts";

const NO_FAILURES: ReadonlyMap<string, string> = new Map();

type ConfirmTarget = { drafts: ImportDraft[] | "ready"; count: number };

// ---------------------------------------------------------------------------
// Starting point of each ?mock screen
// ---------------------------------------------------------------------------

function initialTab(mock: ReviewMockScenario | null): DraftTab {
  if (mock === "bad" || mock === "edit" || mock === "fixed") return "needs_fix";
  return mock === "low" ? "low_confidence" : "all";
}

function initialDraft(mock: ReviewMockScenario | null, id: string): ImportDraft | null {
  const dto = mock && peekMockDrafts(mock).find((d) => d.id === id);
  return dto ? mapImportDraft(dto) : null;
}

const byId = (drafts: ImportDraft[]) => new Map(drafts.map((d) => [d.id, d]));

// ---------------------------------------------------------------------------
// Title, subtitle and banner
// ---------------------------------------------------------------------------

function getSummary(
  counts: ImportDraftCounts,
  outcome: PublishOutcome | null,
): { title: string; subtitle: string } {
  const open = countOpenDrafts(counts);

  if (outcome?.kind === "paused") {
    return {
      title: "النشر متوقف مؤقتاً",
      subtitle: `${formatPublishedOf(outcome.succeeded, outcome.total)}.`,
    };
  }
  if (outcome?.kind === "partial") {
    const isOne = outcome.failed.length === 1;
    return {
      title: formatPublishedOf(outcome.succeeded, outcome.total),
      subtitle: isOne
        ? "منتج واحد ما انتشر، ومسودته محفوظة."
        : `${formatPublishCount(outcome.failed.length)} ما انتشرت، ومسوداتها محفوظة.`,
    };
  }
  if (outcome?.kind === "done") {
    return {
      title: formatPublishedOf(
        Math.max(counts.published, outcome.succeeded),
        counts.total,
      ),
      subtitle:
        counts.ready > 0
          ? `باقي ${formatPublishCount(open)} بالمسودات.`
          : `باقي ${formatPublishCount(open)} بالمسودات${
              counts.needs_fix > 0
                ? `، منها ${formatPublishCount(counts.needs_fix)} بحاجة لتصحيح`
                : ""
            }.`,
    };
  }

  const parts = [
    counts.ready > 0 ? formatReadyProducts(counts.ready) : "",
    counts.needs_fix > 0 ? formatNeedsFixProducts(counts.needs_fix) : "",
    counts.low_confidence > 0
      ? `${formatImportedProducts(counts.low_confidence)} بثقة منخفضة`
      : "",
    counts.published > 0 ? `انتشر ${formatImportedProducts(counts.published)}` : "",
  ].filter(Boolean);
  return {
    title: `تم استخراج ${formatImportedProducts(counts.total)}`,
    subtitle: `${parts.join("، و")}.`,
  };
}

function ReviewBanner({
  outcome,
  tab,
  counts,
}: {
  outcome: PublishOutcome | null;
  tab: DraftTab;
  counts: ImportDraftCounts;
}) {
  if (outcome?.kind === "paused") {
    return outcome.message ? (
      <AuthAlert title="ما قدرنا نكمّل النشر" body={outcome.message} />
    ) : (
      <AuthAlert
        title="انقطع الاتصال أثناء النشر"
        body={`انتشر ${formatPublishCount(outcome.succeeded)}. لما يرجع الإنترنت بنكمّل من الـ${outcome.left} الباقيين.`}
      />
    );
  }
  if (outcome?.kind === "partial") {
    return (
      <AuthAlert
        variant="warning"
        title={
          outcome.failed.length === 1
            ? "منتج واحد ما انتشر"
            : `${formatPublishCount(outcome.failed.length)} ما انتشرت`
        }
        body="إعادة المحاولة بتشمل اللي ما انتشر بس، وما بتكرر المنشور."
      />
    );
  }
  if (tab === "needs_fix" && counts.needs_fix > 0) {
    return (
      <AuthAlert
        variant="warning"
        title="المنتجات الغلط ما بتنتشر"
        body="صلّح السعر أو المواصفات وبتنتقل للجاهز."
      />
    );
  }
  if (tab === "low_confidence" && counts.low_confidence > 0) {
    return (
      <AuthAlert
        variant="info"
        title="اقتراحات بحاجة لعينك"
        body="الحقول المحددة اقترحها النظام ومش متأكد منها. افتح التعديل وأكّدها."
      />
    );
  }
  return null;
}

// ---------------------------------------------------------------------------
// The screen once the import is ready
// ---------------------------------------------------------------------------

function ReviewScreen({
  importId,
  counts,
  mock,
}: {
  importId: string;
  counts: ImportDraftCounts;
  mock: ReviewMockScenario | null;
}) {
  const toast = useToast();
  const [tab, setTab] = useState<DraftTab>(() => initialTab(mock));
  const [page, setPage] = useState(1);
  const [selection, setSelection] = useState<ReadonlyMap<string, ImportDraft>>(() =>
    mock === "all" ? byId(peekMockDrafts(mock, "ready").map(mapImportDraft)) : new Map(),
  );
  const [selectingAll, setSelectingAll] = useState(false);
  const [editing, setEditing] = useState<ImportDraft | null>(() =>
    mock === "edit" ? initialDraft(mock, MOCK_EDIT_DRAFT_ID) : null,
  );
  const [deleting, setDeleting] = useState<ImportDraft | null>(() =>
    mock === "remove" ? initialDraft(mock, MOCK_REMOVE_DRAFT_ID) : null,
  );
  const [confirming, setConfirming] = useState<ConfirmTarget | null>(() =>
    mock === "confirm" ? { drafts: "ready", count: counts.ready } : null,
  );
  const [hasChosenPerProduct, setHasChosenPerProduct] = useState(false);

  const { data: categoryTree = [] } = useCatalogCategoriesTree(mock !== null);
  const categoryLabels = buildCategoryPathLookup(categoryTree);
  const list = useImportDrafts({
    importId,
    tab,
    page,
    hasPublished: counts.published > 0,
    enabled: true,
    mock,
  });
  const updateDraft = useUpdateDraft(importId, mock);
  const deleteDraft = useDeleteDraft(importId, mock);
  const { reset: resetUpdate } = updateDraft;

  const publishing = usePublishDrafts({
    importId,
    mock,
    onFinished: (outcome, succeededIds) => {
      forgetSelected(succeededIds);
      setHasChosenPerProduct(false);
      setTab("all");
      setPage(1);
      if (outcome.kind === "done") {
        toast.success(`انتشر ${formatPublishCount(outcome.succeeded)}`);
      }
    },
  });
  const { outcome, progress } = publishing;

  // Toasts of the screens that are shown after an action.
  const mockToastShown = useRef(false);
  useEffect(() => {
    if (mockToastShown.current || (mock !== "fixed" && mock !== "done")) return;
    mockToastShown.current = true;
    toast.success(
      mock === "fixed" ? "«سماعات لاسلكية» صار جاهز للنشر" : "انتشر 42 منتج",
    );
  }, [mock, toast]);

  // The last row of the last page was deleted, fixed or published.
  const items = list.data?.items ?? [];
  const total = list.data?.total ?? 0;
  const lastPage = Math.max(1, Math.ceil(total / DRAFTS_PAGE_SIZE));
  if (list.data && !list.isPlaceholderData && items.length === 0 && page > lastPage) {
    setPage(lastPage);
  }

  const closeEdit = useCallback(() => {
    setEditing(null);
    resetUpdate();
  }, [resetUpdate]);
  const closeDelete = useCallback(() => setDeleting(null), []);
  const closeConfirm = useCallback(() => setConfirming(null), []);

  function forgetSelected(ids: string[]) {
    setSelection((prev) => {
      const next = new Map(prev);
      ids.forEach((id) => next.delete(id));
      return next;
    });
  }

  function changeTab(next: DraftTab) {
    setTab(next);
    setPage(1);
  }

  function toggle(draft: ImportDraft) {
    if (!isDraftSelectable(draft)) return;
    setSelection((prev) => {
      const next = new Map(prev);
      if (!next.delete(draft.id)) next.set(draft.id, draft);
      return next;
    });
  }

  function togglePage() {
    const selectable = items.filter(isDraftSelectable);
    setSelection((prev) => {
      const next = new Map(prev);
      const allSelected = selectable.every((d) => prev.has(d.id));
      for (const draft of selectable) {
        if (allSelected) next.delete(draft.id);
        else next.set(draft.id, draft);
      }
      return next;
    });
  }

  async function selectAllReady() {
    setSelectingAll(true);
    try {
      const ready = await fetchAllDrafts(importId, mock, "ready");
      setSelection((prev) => new Map([...prev, ...byId(ready)]));
    } catch (error) {
      toast.error(
        error instanceof ApiError ? error.message : "ما قدرنا نحدد المنتجات. جرّب مرة ثانية.",
      );
    } finally {
      setSelectingAll(false);
    }
  }

  function saveEdit(patch: ImportDraftPatch) {
    if (!editing) return;
    if (Object.keys(patch).length === 0) {
      closeEdit();
      return;
    }
    updateDraft.mutate(
      { draftId: editing.id, patch },
      {
        onSuccess: (draft) => {
          publishing.noteDraftChanged(draft.id, "edited");
          setSelection((prev) => {
            if (!prev.has(draft.id)) return prev;
            const next = new Map(prev);
            if (isDraftSelectable(draft)) next.set(draft.id, draft);
            else next.delete(draft.id);
            return next;
          });
          closeEdit();
          if (draft.status === "ready") {
            toast.success(`«${draftDisplayName(draft)}» صار جاهز للنشر`);
          } else {
            toast.info("انحفظ التصحيح، بس لسا في معلومات بدها مراجعة.");
          }
        },
      },
    );
  }

  function confirmDelete() {
    if (!deleting) return;
    const { id } = deleting;
    deleteDraft.mutate(id, {
      onSuccess: () => {
        publishing.noteDraftChanged(id, "deleted");
        forgetSelected([id]);
        toast.success("انحذفت المسودة");
      },
      onError: (error) => toast.error(error.message),
      onSettled: closeDelete,
    });
  }

  async function publish(markAllAvailable: boolean) {
    if (!confirming) return;
    const target = confirming;
    setConfirming(null);
    try {
      await publishing.start(target.drafts, markAllAvailable);
    } catch (error) {
      setConfirming(target);
      toast.error(
        error instanceof ApiError ? error.message : "ما بلّش النشر. جرّب مرة ثانية.",
      );
    }
  }

  const openCount = countOpenDrafts(counts);

  if (openCount === 0 && !progress) {
    return (
      <ImportPage>
        {counts.published > 0 ? (
          <ImportResultCard
            icon={<CheckCircleIcon className="size-[26px] text-status-available" />}
            title="انتشرت كل المنتجات"
            description={`${formatPublishCount(counts.published)} صاروا ظاهرين للناس، وما في مسودات باقية.`}
          >
            <div className="flex flex-wrap justify-center gap-3">
              <LinkButton href={`/merchant/products${mock ? "?mock=1" : ""}`}>
                منتجاتي
              </LinkButton>
              <LinkButton variant="outline" href={importHref(mock !== null)}>
                استيراد جديد
              </LinkButton>
            </div>
          </ImportResultCard>
        ) : (
          <ImportResultCard
            icon={<BoxIcon className="size-[26px]" />}
            title="ما في مسودات"
            description="هالاستيراد ما فيه منتجات للمراجعة."
          >
            <LinkButton href={importHref(mock !== null)}>استيراد جديد</LinkButton>
          </ImportResultCard>
        )}
      </ImportPage>
    );
  }

  const tabs: TabStripItem<DraftTab>[] = [
    { key: "all", label: "الكل", count: openCount },
    { key: "ready", label: "جاهز", count: counts.ready },
    { key: "low_confidence", label: "ثقة منخفضة", count: counts.low_confidence },
    { key: "needs_fix", label: "بحاجة لتصحيح", count: counts.needs_fix },
  ];
  const { title, subtitle } = getSummary(counts, outcome);
  const failedCodes = outcome
    ? new Map(outcome.failed.map((f) => [f.draft_id, f.error_code]))
    : NO_FAILURES;
  const selected = [...selection.values()];

  let primaryAction: ReactNode;
  if (outcome?.kind === "paused") {
    primaryAction = <Button onClick={() => void publishing.resume()}>متابعة النشر</Button>;
  } else if (outcome?.kind === "partial") {
    primaryAction = (
      <Button onClick={() => void publishing.retryFailed()}>
        إعادة المحاولة لـ {formatPublishCount(outcome.failed.length)}
      </Button>
    );
  } else if (counts.ready > 0) {
    primaryAction = (
      <Button onClick={() => setConfirming({ drafts: "ready", count: counts.ready })}>
        {formatPublishReady(counts.ready)}
      </Button>
    );
  } else {
    primaryAction = (
      <Button
        onClick={() => changeTab(counts.needs_fix > 0 ? "needs_fix" : "low_confidence")}
      >
        تصحيح الباقي
      </Button>
    );
  }

  return (
    <div className={`flex w-full flex-col gap-4 ${selected.length > 0 ? "max-lg:pb-32" : ""}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1 text-start">
          <h2 className="text-h2 text-text-primary">{title}</h2>
          <p className="text-body text-text-secondary">{subtitle}</p>
        </div>
        {primaryAction}
      </div>

      <ReviewBanner outcome={outcome} tab={tab} counts={counts} />

      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-3">
        <div className="min-w-0 flex-1">
          <TabStrip
            tabs={tabs}
            active={tab}
            ariaLabel="تصنيف المسودات حسب الحالة"
            onChange={changeTab}
          />
        </div>
        {counts.ready > 0 && (
          <Button
            variant="text"
            size="sm"
            className="self-start"
            loading={selectingAll}
            onClick={() => void selectAllReady()}
          >
            تحديد كل الجاهز
          </Button>
        )}
      </div>

      {!list.data ? (
        list.error ? (
          <div className="rounded-md border border-border-subtle bg-surface-default py-10">
            <LoadErrorState
              title="ما تحمّلت المسودات"
              error={list.error}
              onRetry={list.refetch}
            />
          </div>
        ) : (
          <DraftsListSkeleton />
        )
      ) : items.length === 0 ? (
        <div className="rounded-md border border-border-subtle bg-surface-default py-10">
          <EmptyState
            icon={<CheckCircleIcon className="size-6" />}
            title="ما في منتجات هون"
            description="باقي المسودات بتلاقيها تحت «الكل»."
          />
        </div>
      ) : (
        <>
          <DraftsList
            drafts={items}
            categoryLabels={categoryLabels}
            selectedIds={new Set(selection.keys())}
            failedCodes={failedCodes}
            onToggle={toggle}
            onTogglePage={togglePage}
            onEdit={setEditing}
            onDelete={setDeleting}
          />
          <Pagination
            page={page}
            pageSize={DRAFTS_PAGE_SIZE}
            itemsOnPage={items.length}
            total={total}
            onChange={setPage}
          />
        </>
      )}

      {selected.length > 0 && (
        <div
          role="region"
          aria-label="المنتجات المحددة"
          className="z-20 flex flex-col gap-2.5 rounded-md border border-border-default bg-surface-default px-4 py-3 shadow-xl max-lg:fixed max-lg:inset-x-4 max-lg:bottom-[84px] lg:sticky lg:bottom-4 lg:flex-row lg:items-center lg:justify-between"
        >
          <p className="text-label text-text-primary">
            {formatSelectedProductsText(selected.length)}
          </p>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              className="max-sm:flex-1"
              onClick={() => setConfirming({ drafts: selected, count: selected.length })}
            >
              {formatPublishReady(selected.length)}
            </Button>
            <Button variant="outline" size="sm" onClick={() => setSelection(new Map())}>
              إلغاء التحديد
            </Button>
          </div>
        </div>
      )}

      {editing && (
        <DraftEditDrawer
          key={editing.id}
          draft={editing}
          categoryTree={categoryTree}
          saving={updateDraft.isPending}
          error={updateDraft.error}
          onSave={saveEdit}
          onClose={closeEdit}
        />
      )}

      <ConfirmDialog
        open={deleting !== null}
        variant="destructive"
        title={deleting ? `حذف «${draftDisplayName(deleting)}» من المسودات؟` : ""}
        description="ما بيأثر على منتجاتك المنشورة."
        confirmLabel="حذف المسودة"
        cancelLabel="إلغاء"
        loading={deleteDraft.isPending}
        onConfirm={confirmDelete}
        onClose={closeDelete}
      />

      {confirming && (
        <PublishConfirmDialog
          count={confirming.count}
          needsFixCount={counts.needs_fix}
          hasChosenPerProduct={hasChosenPerProduct}
          onPublish={(markAllAvailable) => void publish(markAllAvailable)}
          onSetPerProduct={() => {
            setHasChosenPerProduct(true);
            setConfirming(null);
          }}
          onClose={closeConfirm}
        />
      )}

      {progress && <PublishProgressDialog progress={progress} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Loading the import
// ---------------------------------------------------------------------------

export function ImportReviewView({ importId }: { importId: string }) {
  const mock = parseReviewMock(useSearchParams());
  const { data, error, isFetching, refetch } = useImportStatus(
    importId,
    mock !== null,
    mock,
  );

  if (!data) {
    if (!error || isFetching) return <DraftsListSkeleton />;
    const isMissing =
      error instanceof ApiError && (error.status === 404 || error.status === 400);
    return (
      <ImportPage>
        {isMissing ? (
          <ErrorState
            preset="404"
            title="ما لقينا هالاستيراد"
            description="ممكن يكون الرابط غلط أو انحذف."
            actionLabel="رجوع للاستيراد"
            actionHref={importHref(mock !== null)}
          />
        ) : (
          <LoadErrorState
            title="ما تحمّل الاستيراد"
            error={error}
            onRetry={() => void refetch()}
          />
        )}
      </ImportPage>
    );
  }

  if (data.status !== "ready") {
    return (
      <ImportPage>
        <ImportResultCard
          icon={<BoxIcon className="size-[26px]" />}
          title="المنتجات لسا مش جاهزة للمراجعة"
          description="شوف وين وصل الاستيراد، وبعدها بتقدر تراجع وتنشر."
        >
          <LinkButton href={importStatusHref(mock !== null, importId)}>
            حالة الاستيراد
          </LinkButton>
        </ImportResultCard>
      </ImportPage>
    );
  }

  return (
    <ReviewScreen
      key={mock ?? "live"}
      importId={importId}
      counts={data.draft_counts}
      mock={mock}
    />
  );
}
