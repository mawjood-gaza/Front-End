"use client";

import { useState } from "react";
import { AuthAlert } from "@/components/auth/AuthAlert";
import { DownIcon } from "@/components/icons/MawjoodIcons";
import { ImportCard } from "@/components/merchant/import/ImportParts";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { StatusBadge, type StatusBadgeVariant } from "@/components/ui/StatusBadge";
import type { ApiError } from "@/lib/api/client";
import {
  buildColumnMapping,
  changeColumnField,
  describeMissingColumns,
  IMPORT_FIELD_OPTIONS,
  suggestColumnRows,
  type ColumnChoice,
  type ColumnMatch,
} from "@/lib/merchant/importHelpers";

const MATCH_BADGE: Record<ColumnMatch, { variant: StatusBadgeVariant; label: string }> = {
  matched: { variant: "available", label: "مطابق" },
  review: { variant: "outdated", label: "راجع المطابقة" },
  unused: { variant: "unconfirmed", label: "مش مستخدم" },
};

export function ColumnMappingCard({
  headers,
  savedMapping,
  submitting,
  error,
  onSubmit,
}: {
  headers: string[];
  savedMapping: unknown;
  submitting: boolean;
  error: ApiError | null;
  onSubmit: (mapping: Record<string, string>) => void;
}) {
  const [rows, setRows] = useState(() => suggestColumnRows(headers, savedMapping));
  const missing = describeMissingColumns(rows);

  const serverError =
    error?.code === "MISSING_REQUIRED_COLUMNS"
      ? "عمود اسم المنتج أو السعر ناقص. راجع المطابقة وجرّب مرة ثانية."
      : error?.code === "INVALID_STATE"
        ? "هالملف ما عاد بانتظار المطابقة. حدّث الصفحة."
        : error?.message;

  return (
    <ImportCard
      title="هيك فهمنا أعمدة ملفك"
      description="الاقتراح آلي. راجعه وعدّل أي عمود غلط."
    >
      {serverError && <AuthAlert variant="error" title={serverError} />}

      <ul className="flex flex-col gap-4">
        {rows.map((row, index) => {
          const badge = MATCH_BADGE[row.match];
          return (
            <li
              key={`${index}-${row.header}`}
              className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 py-1 max-md:border-b max-md:border-border-subtle max-md:pb-4 md:grid-cols-[200px_18px_1fr_130px]"
            >
              <div className="flex min-w-0 flex-col gap-0.5 text-start">
                <p className="text-label-lg break-words text-text-primary">
                  <bdi>{row.header}</bdi>
                </p>
                <p className="text-body-sm text-text-secondary">عمود من ملفك</p>
              </div>
              <DownIcon className="size-[18px] rotate-90 text-text-primary max-md:hidden" />
              <Select
                label="الحقل بموجود"
                aria-label={`الحقل بموجود لعمود ${row.header}`}
                value={row.field}
                disabled={submitting}
                options={IMPORT_FIELD_OPTIONS}
                containerClassName="max-md:order-last max-md:col-span-2"
                onChange={(e) =>
                  setRows(changeColumnField(rows, index, e.target.value as ColumnChoice))
                }
              />
              <div className="flex md:justify-end">
                <StatusBadge variant={badge.variant} label={badge.label} />
              </div>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap items-center justify-end gap-3">
        {missing && (
          <p role="status" className="text-body-sm text-status-outdated">
            اختار عمود {missing} عشان تكمّل.
          </p>
        )}
        <Button
          disabled={Boolean(missing)}
          loading={submitting}
          onClick={() => onSubmit(buildColumnMapping(rows))}
        >
          استخراج المنتجات
        </Button>
      </div>
    </ImportCard>
  );
}
