"use client";

import { useState } from "react";
import { ProductThumb } from "@/components/merchant/overview/ProductThumb";
import { Button } from "@/components/ui/Button";
import { SpecLine } from "@/components/ui/SpecLine";

export type PriceAvailabilityValue = {
  priceText: string;
  availabilityStatus: "available" | "unavailable";
};

export function validateOfferPriceInput(raw: string): {
  valid: boolean;
  numeric?: number;
  error?: string;
} {
  const trimmed = raw.trim();
  const numeric = Number(trimmed);

  if (!trimmed || !Number.isFinite(numeric) || numeric <= 0) {
    return { valid: false, error: "اكتب سعر أكبر من صفر" };
  }

  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    return { valid: false, error: "اكتب سعر برقمين عشريين على الأكثر" };
  }

  return { valid: true, numeric };
}

export function PriceAvailabilityStep({
  productName,
  productImageUrl,
  summaryLine,
  value,
  onChange,
  onNext,
  onBack,
  backLabel,
  externalPriceError,
}: {
  productName: string;
  productImageUrl: string | null;
  summaryLine?: string | null;
  value: PriceAvailabilityValue;
  onChange: (next: PriceAvailabilityValue) => void;
  onNext: () => void;
  onBack: () => void;
  backLabel: string;
  externalPriceError?: string;
}) {
  const [priceError, setPriceError] = useState<string>("");
  const resolvedError = priceError || externalPriceError || "";
  const hasError = resolvedError.trim().length > 0;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const check = validateOfferPriceInput(value.priceText);
    if (!check.valid) {
      setPriceError(check.error ?? "اكتب سعر أكبر من صفر");
      return;
    }
    setPriceError("");
    onNext();
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex w-full flex-col gap-5 rounded-md border border-border-subtle bg-surface-default p-4 sm:p-6"
    >
      {/* Product summary strip */}
      <div className="flex items-center gap-3 rounded-md border border-border-subtle bg-surface-elevated/40 p-3">
        <ProductThumb src={productImageUrl} alt={productName} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-label text-text-primary">{productName}</p>
          {summaryLine && (
            <SpecLine
              text={summaryLine}
              className="mt-0.5 truncate text-body-sm text-text-secondary"
            />
          )}
        </div>
      </div>

      {/* Price input */}
      <div className="flex flex-col gap-2">
        <label
          htmlFor="offer-price-nis"
          className="text-start text-label text-text-primary"
        >
          سعرك بالشيكل
        </label>

        <div
          className={`flex h-[56px] w-full items-center gap-3 rounded-md px-4 transition-colors ${
            hasError
              ? "border-2 border-status-unavailable bg-surface-field"
              : "border border-border-default bg-surface-field focus-within:border-2 focus-within:border-border-focused"
          }`}
        >
          <input
            id="offer-price-nis"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            dir="ltr"
            value={value.priceText}
            placeholder="مثلاً 120"
            aria-invalid={hasError || undefined}
            onChange={(e) => {
              onChange({ ...value, priceText: e.target.value });
              if (priceError) setPriceError("");
            }}
            className="min-w-0 flex-1 bg-transparent text-start text-input text-text-field placeholder:text-text-field-placeholder focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          <span className="shrink-0 text-body-sm text-text-secondary">
            شيكل
          </span>
        </div>

        <p
          className={`text-start text-body-sm ${
            hasError ? "text-status-unavailable" : "text-text-secondary"
          }`}
        >
          {hasError ? resolvedError : "السعر النهائي للزبون"}
        </p>
      </div>

      {/* Availability radio cards */}
      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-1 text-start text-label text-text-primary">
          متوفر عندك هلأ؟
        </legend>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {(
            [
              {
                id: "available" as const,
                title: "متوفر",
                description: "بيظهر للناس مع وقت آخر تأكيد",
              },
              {
                id: "unavailable" as const,
                title: "غير متوفر",
                description: "بينحفظ عندك وما بيظهر كمتوفر",
              },
            ] as const
          ).map((option) => {
            const selected = value.availabilityStatus === option.id;
            return (
              <label
                key={option.id}
                className={`flex cursor-pointer items-start gap-3 rounded-md border p-4 transition-colors ${
                  selected
                    ? "border-2 border-border-focused bg-surface-elevated/50"
                    : "border-border-default bg-surface-default hover:bg-surface-elevated/30"
                }`}
              >
                <input
                  type="radio"
                  name="availability_status"
                  value={option.id}
                  checked={selected}
                  onChange={() =>
                    onChange({ ...value, availabilityStatus: option.id })
                  }
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${
                    selected
                      ? "border-border-focused"
                      : "border-border-strong"
                  }`}
                >
                  {selected && (
                    <span className="size-2.5 rounded-full bg-action-primary" />
                  )}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-label text-text-primary">
                    {option.title}
                  </span>
                  <span className="text-body-sm text-text-secondary">
                    {option.description}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <Button type="button" variant="outline" onClick={onBack}>
          {backLabel}
        </Button>
        <Button type="submit" variant="primary" className="sm:min-w-44">
          التالي: المراجعة
        </Button>
      </div>
    </form>
  );
}
