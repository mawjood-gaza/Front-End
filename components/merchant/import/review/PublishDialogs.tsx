"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Spinner } from "@/components/ui/Spinner";
import { formatPublishCount } from "@/lib/merchant/importDrafts";
import type { PublishProgress } from "@/lib/merchant/usePublishDrafts";

type AvailabilityChoice = "allAvailable" | "perProduct";

/**
 * irConfirm. The second option first sends the merchant back to the list to set
 * each product; after that it publishes with what the list says.
 */
export function PublishConfirmDialog({
  count,
  needsFixCount,
  hasChosenPerProduct,
  onPublish,
  onSetPerProduct,
  onClose,
}: {
  count: number;
  /** Drafts that stay behind because they need a fix. */
  needsFixCount: number;
  hasChosenPerProduct: boolean;
  onPublish: (markAllAvailable: boolean) => void;
  onSetPerProduct: () => void;
  onClose: () => void;
}) {
  const [choice, setChoice] = useState<AvailabilityChoice>(
    hasChosenPerProduct ? "perProduct" : "allAvailable",
  );
  const goesBackToList = choice === "perProduct" && !hasChosenPerProduct;
  const options: { id: AvailabilityChoice; title: string; description: string }[] = [
    {
      id: "allAvailable",
      title: "كلهم متوفرين عندي هلأ",
      description: "بيتسجّل وقت التأكيد الآن",
    },
    hasChosenPerProduct
      ? {
          id: "perProduct",
          title: "حسب التوفر اللي حددته",
          description: "كل منتج بينتشر زي ما هو بالقائمة",
        }
      : {
          id: "perProduct",
          title: "بدي أحدد التوفر لكل منتج",
          description: "بنرجعك للقائمة",
        },
  ];

  return (
    <Dialog
      open
      onClose={onClose}
      title={`نشر ${formatPublishCount(count)}؟`}
      description={`راجع التوفر قبل النشر.${
        needsFixCount > 0
          ? ` ${formatPublishCount(needsFixCount)} بالمسودات بحاجة لتصحيح، وبتضل محفوظة.`
          : ""
      }`}
      maxWidthClassName="md:max-w-[480px]"
      actions={
        <>
          <Button
            className="w-full md:w-auto md:flex-1"
            onClick={() =>
              goesBackToList ? onSetPerProduct() : onPublish(choice === "allAvailable")
            }
          >
            {goesBackToList ? "رجوع للقائمة" : `نشر ${formatPublishCount(count)}`}
          </Button>
          <Button variant="outline" className="w-full md:w-auto md:flex-1" onClick={onClose}>
            رجوع
          </Button>
        </>
      }
    >
      <fieldset className="flex flex-col gap-3">
        <legend className="sr-only">توفر المنتجات</legend>
        {options.map((option) => {
          const selected = choice === option.id;
          return (
            <label
              key={option.id}
              className={`flex cursor-pointer items-center gap-3 rounded-md border px-4 py-3.5 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-border-focused ${
                selected
                  ? "border-border-focused bg-surface-product"
                  : "border-border-default bg-surface-field"
              }`}
            >
              <input
                type="radio"
                name="publish_availability"
                checked={selected}
                onChange={() => setChoice(option.id)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 ${
                  selected ? "border-border-focused" : "border-border-strong"
                }`}
              >
                {selected && <span className="size-2.5 rounded-full bg-action-primary" />}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-start">
                <span className="text-label-lg text-text-primary">{option.title}</span>
                <span className="text-body-sm text-text-secondary">
                  {option.description}
                </span>
              </span>
            </label>
          );
        })}
      </fieldset>
    </Dialog>
  );
}

/** Publishing cannot be dismissed halfway. */
const keepOpen = () => {};

const STEP_LABELS: Record<PublishProgress["step"], string> = {
  prepare: "بنجهّز المنتجات",
  mark: "بنسجّل التوفر",
  publish: "جارٍ النشر",
};

/** irPub */
export function PublishProgressDialog({ progress }: { progress: PublishProgress }) {
  const { step, done, total } = progress;
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <Dialog
      open
      onClose={keepOpen}
      title="جارٍ نشر المنتجات"
      description="المنتج اللي انتشر ما بينعاد إذا انقطع الاتصال. خلّي الصفحة مفتوحة."
      maxWidthClassName="md:max-w-[440px]"
    >
      <div className="flex flex-col gap-2.5" aria-live="polite">
        <div className="flex items-center gap-2 text-label text-text-primary">
          <Spinner size="md" />
          <span>{STEP_LABELS[step]}</span>
          {total > 0 && (
            <span className="ms-auto text-text-secondary">
              {done} من {total}
            </span>
          )}
        </div>
        <div
          role="progressbar"
          aria-label={STEP_LABELS[step]}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="h-2 w-full overflow-hidden rounded-full bg-surface-product"
        >
          <div
            className="h-full rounded-full bg-action-primary transition-[width] duration-200"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>
    </Dialog>
  );
}
