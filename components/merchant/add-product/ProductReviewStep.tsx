"use client";

import Link from "next/link";
import { AuthAlert } from "@/components/auth/AuthAlert";
import { CheckCircleIcon, StoreIcon } from "@/components/icons/MawjoodIcons";
import { ProductThumb } from "@/components/merchant/overview/ProductThumb";
import { Button } from "@/components/ui/Button";
import { SpecLine } from "@/components/ui/SpecLine";
import { Spinner } from "@/components/ui/Spinner";
import { StatusBadge } from "@/components/ui/StatusBadge";

export type ReviewDetailRow = {
  label: string;
  value: string;
  isLtr?: boolean;
};

export type PublishFeedbackState = {
  isDuplicate?: boolean;
  existingOfferId?: string | null;
  contentRuleMessage?: string | null;
  genericTitle?: string;
  genericBody?: string;
};

export function ProductReviewStep({
  mode,
  productName,
  productImageUrl,
  previewSubtitle,
  storeName,
  priceNis,
  availabilityStatus,
  extraRows = [],
  isPublishing,
  publishError,
  createdOfferId,
  onPublish,
  onBack,
  onAddAnother,
}: {
  mode: "catalog" | "custom";
  productName: string;
  productImageUrl: string | null;
  previewSubtitle?: string | null;
  storeName: string;
  priceNis: number;
  availabilityStatus: "available" | "unavailable";
  extraRows?: ReviewDetailRow[];
  isPublishing: boolean;
  publishError: PublishFeedbackState | null;
  createdOfferId: string | null;
  onPublish: () => void;
  onBack: () => void;
  onAddAnother: () => void;
}) {
  if (createdOfferId) {
    const isAvailable = availabilityStatus === "available";
    const detailsHref = `/merchant/products/${createdOfferId}`;

    return (
      <div className="flex w-full flex-col items-center gap-4 rounded-md border border-border-subtle bg-surface-default px-6 py-10 text-center">
        <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-status-available-surface text-status-available">
          <CheckCircleIcon className="size-7" />
        </div>

        {mode === "catalog" ? (
          <>
            <h2 className="text-h2 text-text-primary">
              {isAvailable ? "المنتج صار ظاهر للناس" : "انحفظ المنتج عندك"}
            </h2>
            <p className="max-w-md text-body text-text-secondary">
              {isAvailable
                ? `${productName}، ${priceNis} شيكل، متوفر.`
                : `${productName}، ${priceNis} شيكل، غير متوفر — ما بيظهر كمتوفر للناس حالياً.`}
            </p>
            <div className="mt-2 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
              <Link
                href={detailsHref}
                className="inline-flex h-12 w-full items-center justify-center rounded-md bg-action-primary px-5 text-button text-action-on-primary transition-colors hover:bg-action-primary-hover active:bg-action-primary-pressed sm:w-auto"
              >
                عرض المنتج
              </Link>
              <Button
                type="button"
                variant="outline"
                onClick={onAddAnother}
                className="w-full sm:w-auto"
              >
                إضافة منتج ثاني
              </Button>
            </div>
          </>
        ) : (
          <>
            <h2 className="text-h2 text-text-primary">انضاف المنتج المخصّص</h2>
            <p className="max-w-md text-body text-text-secondary">
              {isAvailable
                ? "بيظهر للناس من هلأ. إذا اندمج مع منتج بالدليل بيوصلك إشعار."
                : "انحفظ عندك كغير متوفر، وما بيظهر كمتوفر للناس حالياً. إذا اندمج مع منتج بالدليل بيوصلك إشعار."}
            </p>
            <div className="mt-2 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
              <Button
                type="button"
                variant="primary"
                onClick={onAddAnother}
                className="w-full sm:w-auto"
              >
                إضافة منتج ثاني
              </Button>
              <Link
                href={detailsHref}
                className="inline-flex h-12 w-full items-center justify-center rounded-md border border-border-strong px-5 text-button text-text-primary transition-colors hover:bg-surface-elevated sm:w-auto"
              >
                عرض المنتج
              </Link>
            </div>
          </>
        )}
      </div>
    );
  }

  const isAvailable = availabilityStatus === "available";
  const rows: ReviewDetailRow[] = [
    { label: "السعر", value: `${priceNis} شيكل` },
    {
      label: "التوفر",
      value: isAvailable ? "متوفر، تأكيد الآن" : "غير متوفر",
    },
    ...extraRows,
    { label: "المتجر", value: storeName },
  ];

  return (
    <div className="flex w-full flex-col gap-5 rounded-md border border-border-subtle bg-surface-default p-4 sm:p-6">
      <h2 className="text-h2 text-text-primary">هيك رح يظهر منتجك</h2>

      {/* Consumer preview card */}
      <div className="flex flex-col gap-3 rounded-md border border-border-default bg-surface-elevated/40 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <ProductThumb src={productImageUrl} alt={productName} size="lg" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="text-label-lg text-text-primary">{productName}</p>
            {previewSubtitle && (
              <SpecLine
                text={previewSubtitle}
                className="truncate text-body-sm text-text-secondary"
              />
            )}
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-caption text-text-secondary">
              <span className="inline-flex items-center gap-1">
                <StoreIcon className="size-3.5 shrink-0" />
                <span>{storeName}</span>
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
          <StatusBadge
            variant={isAvailable ? "available" : "unavailable"}
          />
          <span className="text-label-lg text-text-primary">
            {priceNis} شيكل
          </span>
        </div>
      </div>

      {mode === "custom" && (
        <AuthAlert
          variant="info"
          title="الإدارة ممكن تدمجه مع منتج مشابه بالدليل، وعرضك وسعرك بيضلوا محفوظين."
        />
      )}

      {/* Summary rows */}
      <dl className="divide-y divide-border-subtle border-y border-border-subtle">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex flex-wrap items-center justify-between gap-2 py-3"
          >
            <dt className="text-body-sm text-text-secondary">{row.label}</dt>
            <SpecLine
              as="dd"
              text={row.value}
              className="text-label text-text-primary"
            />
          </div>
        ))}
      </dl>

      {/* Error feedback (duplicate / content rule / publish failure) */}
      {publishError && (
        <div className="flex flex-col gap-3">
          {publishError.isDuplicate ? (
            <div className="flex flex-col gap-3 rounded-md border border-status-available/30 bg-status-available-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <StatusBadge variant="available" label="عندك بالقائمة" />
                  <span className="text-body-sm text-text-primary">
                    هالمنتج مضاف بمتجرك من قبل.
                  </span>
                </div>
                <Link
                  href={
                    publishError.existingOfferId
                      ? `/merchant/products/${publishError.existingOfferId}`
                      : "/merchant/products"
                  }
                  className="inline-flex h-10 items-center justify-center rounded-md border border-border-strong px-3.5 text-button text-text-primary transition-colors hover:bg-surface-elevated"
                >
                  فتح منتجك
                </Link>
              </div>
            </div>
          ) : publishError.contentRuleMessage ? (
            <AuthAlert
              variant="error"
              title="تعذر نشر المنتج"
              body={publishError.contentRuleMessage}
            />
          ) : (
            <div className="flex flex-col gap-3">
              <AuthAlert
                variant="error"
                title={publishError.genericTitle ?? "ما انتشر المنتج"}
                body={
                  publishError.genericBody ??
                  "معلوماتك محفوظة. جرّب مرة ثانية، وما رح يتكرر المنتج."
                }
              />
            </div>
          )}
        </div>
      )}

      {/* Action buttons */}
      <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <Button
          type="button"
          variant="outline"
          disabled={isPublishing}
          onClick={onBack}
        >
          رجوع للسعر
        </Button>

        {publishError &&
        !publishError.isDuplicate &&
        !publishError.contentRuleMessage ? (
          <Button
            type="button"
            variant="primary"
            disabled={isPublishing}
            onClick={onPublish}
            className="gap-2 sm:min-w-44"
          >
            {isPublishing ? (
              <>
                <Spinner size="sm" />
                <span>جارٍ النشر</span>
              </>
            ) : (
              "إعادة المحاولة"
            )}
          </Button>
        ) : (
          <Button
            type="button"
            variant="primary"
            disabled={isPublishing || Boolean(publishError?.isDuplicate)}
            onClick={onPublish}
            className="gap-2 sm:min-w-44"
          >
            {isPublishing ? (
              <>
                <Spinner size="sm" />
                <span>جارٍ النشر</span>
              </>
            ) : (
              "نشر المنتج"
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
