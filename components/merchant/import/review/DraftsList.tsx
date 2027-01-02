"use client";

import type { ReactNode } from "react";
import { EditIcon, TrashIcon } from "@/components/icons/MawjoodIcons";
import { IconButton } from "@/components/ui/IconButton";
import { SelectionCheckbox } from "@/components/ui/SelectionCheckbox";
import { Skeleton } from "@/components/ui/Skeleton";
import { SpecLine } from "@/components/ui/SpecLine";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Table, TBody, TCell, THCell, THead, TRow } from "@/components/ui/Table";
import { getApiErrorMessage } from "@/lib/api/errors";
import {
  draftDisplayName,
  getFieldTones,
  isDraftSelectable,
  type DraftFieldTone,
  type ImportDraft,
} from "@/lib/merchant/importDrafts";

export type DraftsListProps = {
  drafts: ImportDraft[];
  categoryLabels: Map<string, string>;
  selectedIds: ReadonlySet<string>;
  /** error_code of drafts the last publish refused. */
  failedCodes: ReadonlyMap<string, string>;
  onToggle: (draft: ImportDraft) => void;
  onTogglePage: () => void;
  onEdit: (draft: ImportDraft) => void;
  onDelete: (draft: ImportDraft) => void;
};

function FieldValue({ tone, children }: { tone: DraftFieldTone; children: ReactNode }) {
  if (!tone) return <>{children}</>;
  return (
    <span
      className={`inline-block rounded-sm border px-2 py-1 ${
        tone === "bad"
          ? "border-status-unavailable text-status-unavailable"
          : "border-status-outdated text-status-outdated"
      }`}
    >
      {children}
    </span>
  );
}

function DraftStatusCell({
  draft,
  failedCode,
}: {
  draft: ImportDraft;
  failedCode: string | undefined;
}) {
  return (
    <div className="flex flex-col items-start gap-1">
      {draft.status === "ready" ? (
        <StatusBadge variant="new" label="جاهز" />
      ) : draft.status === "low_confidence" ? (
        <StatusBadge variant="pending" label="راجع الحقل" />
      ) : draft.status === "needs_fix" ? (
        <StatusBadge variant="rejected" label="بحاجة لتصحيح" />
      ) : (
        <StatusBadge variant="available" label="منشور" />
      )}
      {failedCode && (
        <span className="text-body-sm text-status-unavailable">
          ما انتشر: {getApiErrorMessage(failedCode, "راجع معلومات المنتج وجرّب مرة ثانية.")}
        </span>
      )}
    </div>
  );
}

/** The cells shared by the table row and the mobile card. */
function getDraftCells(
  draft: ImportDraft,
  categoryLabels: Map<string, string>,
  onEdit: () => void,
) {
  const toneOf = getFieldTones(draft);
  const isAvailable = draft.availability === "available";
  const nameTone = toneOf("name") ?? toneOf("brand");
  const specTone = toneOf("specs") ?? toneOf("expiry");

  return {
    name: (
      <FieldValue tone={nameTone}>
        <bdi>{draftDisplayName(draft)}</bdi>
      </FieldValue>
    ),
    specs: (
      <FieldValue tone={specTone}>
        <SpecLine as="span" text={draft.specLine || "بدون مواصفات"} />
      </FieldValue>
    ),
    category: (
      <FieldValue tone={toneOf("category")}>
        {categoryLabels.get(draft.categoryId) ?? (draft.categoryId ? "—" : "بدون فئة")}
      </FieldValue>
    ),
    match: !draft.catalogProductId ? (
      <FieldValue tone={toneOf("match")}>ما في تطابق</FieldValue>
    ) : toneOf("match") ? (
      <FieldValue tone="low">أقرب تطابق</FieldValue>
    ) : (
      "مطابق للدليل"
    ),
    price:
      draft.priceNis === null ? (
        <FieldValue tone="bad">بدون سعر</FieldValue>
      ) : (
        <FieldValue tone={toneOf("price")}>{draft.priceNis} شيكل</FieldValue>
      ),
    availability: (
      <FieldValue tone={toneOf("availability")}>
        {isAvailable ? (
          "متوفر"
        ) : (
          <button
            type="button"
            onClick={onEdit}
            className="cursor-pointer underline-offset-4 hover:text-text-primary hover:underline"
          >
            حدّد التوفر
          </button>
        )}
      </FieldValue>
    ),
  };
}

function DraftActions({
  draft,
  onEdit,
  onDelete,
}: {
  draft: ImportDraft;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const name = draftDisplayName(draft);
  return (
    <div className="flex items-center gap-1">
      <IconButton
        variant="subtle"
        aria-label={`تصحيح ${name}`}
        onClick={onEdit}
        icon={<EditIcon className="size-[18px]" />}
      />
      <IconButton
        variant="subtle"
        aria-label={`حذف ${name}`}
        onClick={onDelete}
        icon={<TrashIcon className="size-[18px]" />}
      />
    </div>
  );
}

export function DraftsList({
  drafts,
  categoryLabels,
  selectedIds,
  failedCodes,
  onToggle,
  onTogglePage,
  onEdit,
  onDelete,
}: DraftsListProps) {
  const selectable = drafts.filter(isDraftSelectable);
  const selectedOnPage = selectable.filter((d) => selectedIds.has(d.id)).length;
  const allSelected = selectable.length > 0 && selectedOnPage === selectable.length;

  const rows = drafts.map((draft) => ({
    draft,
    cells: getDraftCells(draft, categoryLabels, () => onEdit(draft)),
    checkbox: (
      <SelectionCheckbox
        checked={selectedIds.has(draft.id)}
        disabled={!isDraftSelectable(draft)}
        ariaLabel={`تحديد ${draftDisplayName(draft)}`}
        onChange={() => onToggle(draft)}
      />
    ),
    status: <DraftStatusCell draft={draft} failedCode={failedCodes.get(draft.id)} />,
    actions: (
      <DraftActions
        draft={draft}
        onEdit={() => onEdit(draft)}
        onDelete={() => onDelete(draft)}
      />
    ),
  }));

  return (
    <>
      <div className="hidden lg:block">
        <Table>
          <THead>
            <TRow>
              <THCell className="w-12 px-3">
                <SelectionCheckbox
                  checked={allSelected}
                  indeterminate={selectedOnPage > 0 && !allSelected}
                  disabled={selectable.length === 0}
                  ariaLabel="تحديد كل المنتجات الجاهزة في هذه الصفحة"
                  onChange={onTogglePage}
                />
              </THCell>
              <THCell className="px-3">المنتج</THCell>
              <THCell className="px-3">الفئة</THCell>
              <THCell className="px-3">تطابق الدليل</THCell>
              <THCell className="px-3">السعر</THCell>
              <THCell className="px-3">التوفر</THCell>
              <THCell className="px-3">الحالة</THCell>
              <THCell className="px-3">الإجراءات</THCell>
            </TRow>
          </THead>
          <TBody>
            {rows.map(({ draft, cells, checkbox, status, actions }) => (
              <TRow key={draft.id}>
                <TCell className="w-12 px-3">{checkbox}</TCell>
                <TCell className="px-3">
                  <div className="flex min-w-[180px] flex-col items-start gap-0.5">
                    <span className="text-label-lg text-text-primary">{cells.name}</span>
                    <span className="text-body-sm text-text-secondary">{cells.specs}</span>
                  </div>
                </TCell>
                <TCell className="px-3 text-body-sm text-text-secondary">
                  {cells.category}
                </TCell>
                <TCell className="px-3 text-body-sm whitespace-nowrap text-text-secondary">
                  {cells.match}
                </TCell>
                <TCell className="px-3 text-body-sm whitespace-nowrap">{cells.price}</TCell>
                <TCell className="px-3 text-body-sm whitespace-nowrap text-text-secondary">
                  {cells.availability}
                </TCell>
                <TCell className="px-3">{status}</TCell>
                <TCell className="px-3">{actions}</TCell>
              </TRow>
            ))}
          </TBody>
        </Table>
      </div>

      <div className="flex flex-col gap-3 lg:hidden">
        {rows.map(({ draft, cells, checkbox, status, actions }) => (
          <article
            key={draft.id}
            className="flex flex-col gap-3 rounded-md border border-border-subtle bg-surface-default p-4"
          >
            <div className="flex items-start gap-2.5">
              {checkbox}
              <div className="flex min-w-0 flex-1 flex-col items-start gap-1 text-start">
                <span className="text-label-lg text-text-primary">{cells.name}</span>
                <span className="text-body-sm text-text-secondary">{cells.specs}</span>
              </div>
              {actions}
            </div>
            <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5 border-t border-border-subtle pt-3 text-start text-body-sm">
              {(
                [
                  ["السعر", cells.price],
                  ["التوفر", cells.availability],
                  ["الفئة", cells.category],
                  ["تطابق الدليل", cells.match],
                ] as const
              ).map(([label, value]) => (
                <div key={label} className="flex min-w-0 flex-col items-start gap-0.5">
                  <dt className="text-text-secondary">{label}</dt>
                  <dd className="text-text-primary">{value}</dd>
                </div>
              ))}
            </dl>
            {status}
          </article>
        ))}
      </div>
    </>
  );
}

export function DraftsListSkeleton() {
  return (
    <div
      aria-busy="true"
      className="overflow-hidden rounded-lg border border-border-default bg-surface-default"
    >
      {[1, 2, 3, 4, 5, 6, 7].map((row) => (
        <div
          key={row}
          className="flex items-center gap-4 border-t border-border-subtle px-4 py-3.5 first:border-t-0"
        >
          <Skeleton className="size-5 shrink-0 rounded-sm" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton variant="text" className="w-40" />
            <Skeleton variant="text" className="w-24" />
          </div>
          <Skeleton variant="text" className="w-16" />
          <Skeleton className="h-7 w-24 rounded-sm max-sm:hidden" />
        </div>
      ))}
    </div>
  );
}
