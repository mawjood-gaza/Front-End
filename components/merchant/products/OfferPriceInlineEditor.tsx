"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, XIcon } from "@/components/icons/MawjoodIcons";
import { Spinner } from "@/components/ui/Spinner";
import { getSaveErrorMessage } from "@/lib/api/errors";

export function OfferPriceInlineEditor({
  initialPrice,
  productName,
  isSaving,
  onSave,
  onCancel,
  helperText = "التوفر ما بيتغيّر",
}: {
  initialPrice: number;
  productName: string;
  isSaving: boolean;
  onSave: (priceNis: number) => Promise<void>;
  onCancel: () => void;
  helperText?: string;
}) {
  const [draft, setDraft] = useState(String(initialPrice));
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  async function handleSubmit() {
    const trimmed = draft.trim();
    const numeric = Number(trimmed);
    if (!trimmed || !Number.isFinite(numeric) || numeric <= 0) {
      setError("اكتب سعر أكبر من صفر");
      inputRef.current?.focus();
      return;
    }

    if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
      setError("اكتب سعر برقمين عشريين على الأكثر");
      inputRef.current?.focus();
      return;
    }

    if (numeric === initialPrice) {
      onCancel();
      return;
    }

    setError(null);
    try {
      await onSave(numeric);
    } catch (err) {
      setError(getSaveErrorMessage(err, "ما انحفظ. جرّب مرة ثانية"));
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-1.5">
        <div
          className={`flex h-11 min-w-0 flex-1 items-center gap-1.5 rounded-md border-2 bg-surface-field px-2.5 transition-colors ${
            error ? "border-status-unavailable" : "border-border-focused"
          }`}
        >
          <input
            ref={inputRef}
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            dir="ltr"
            value={draft}
            disabled={isSaving}
            aria-label={`سعر ${productName}`}
            aria-invalid={Boolean(error) || undefined}
            onChange={(e) => {
              setDraft(e.target.value);
              if (error) setError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void handleSubmit();
              } else if (e.key === "Escape") {
                e.preventDefault();
                onCancel();
              }
            }}
            className="min-w-0 flex-1 bg-transparent text-start text-label-lg text-text-field focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          <span className="shrink-0 text-body-sm text-text-secondary">
            شيكل
          </span>
        </div>
        <button
          type="button"
          disabled={isSaving}
          onClick={() => void handleSubmit()}
          aria-label="حفظ السعر"
          title="حفظ"
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md bg-action-primary text-action-on-primary transition-colors hover:bg-action-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving ? (
            <Spinner size="sm" />
          ) : (
            <CheckIcon className="size-[18px]" />
          )}
        </button>
        <button
          type="button"
          disabled={isSaving}
          onClick={onCancel}
          aria-label="إلغاء تعديل السعر"
          title="إلغاء"
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border-default text-text-secondary transition-colors hover:bg-surface-elevated hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-60"
        >
          <XIcon className="size-[18px]" />
        </button>
      </div>
      <p
        role={error ? "alert" : undefined}
        className={`text-body-sm ${
          error ? "text-status-unavailable" : "text-text-secondary"
        }`}
      >
        {isSaving ? "جارٍ الحفظ" : (error ?? helperText)}
      </p>
    </div>
  );
}
