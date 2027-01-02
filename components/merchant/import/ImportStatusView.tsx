"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { AlertIcon, CheckCircleIcon } from "@/components/icons/MawjoodIcons";
import { ColumnMappingCard } from "@/components/merchant/import/ColumnMappingCard";
import { ExcelErrorCard } from "@/components/merchant/import/ExcelErrorCard";
import {
  importHref,
  ImportPage,
  ImportResultCard,
  importStatusHref,
  LinkButton,
} from "@/components/merchant/import/ImportParts";
import { handOffFile } from "@/components/merchant/import/useImportSubmit";
import { AuthAlert } from "@/components/auth/AuthAlert";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Spinner } from "@/components/ui/Spinner";
import { ApiError } from "@/lib/api/client";
import {
  classifyImportCode,
  describeMissingColumns,
  formatImportedProducts,
  formatNeedsFixProducts,
  formatReadyProducts,
  suggestColumnRows,
  type ImportFailureReason,
} from "@/lib/merchant/importHelpers";
import { parseImportMockFlags } from "@/lib/merchant/importMock";
import { createClientIdempotencyKey } from "@/lib/merchant/useAddProduct";
import {
  useApplyColumnMapping,
  useCreateImport,
  useImportStatus,
  type ImportView,
} from "@/lib/merchant/useImports";

function ProcessingCard({
  item,
  isMocked,
  timedOut,
  onCheckAgain,
}: {
  item: ImportView;
  isMocked: boolean;
  timedOut: boolean;
  onCheckAgain: () => void;
}) {
  const isVideo = item.type === "video";
  const keepWorking = (
    <LinkButton variant="outline" href={`/merchant${isMocked ? "?mock=1" : ""}`}>
      كمّل شغلك، بنعلمك لما يخلص
    </LinkButton>
  );

  if (timedOut) {
    return (
      <ImportResultCard
        icon={<Spinner size="lg" />}
        title="لسا بدنا شوية وقت"
        description="القراءة أخذت أطول من العادة. ملفك محفوظ وبتقدر ترجعله بعدين."
      >
        <div className="flex flex-wrap justify-center gap-3">
          <Button onClick={onCheckAgain}>افحص مرة ثانية</Button>
          {keepWorking}
        </div>
      </ImportResultCard>
    );
  }

  return (
    <ImportResultCard
      icon={<Spinner size="lg" />}
      title={isVideo ? "جارٍ التعرّف على المنتجات" : "جارٍ قراءة المنتجات"}
      description={
        isVideo
          ? "ممكن ما نلقط كل الأسعار. رح تراجعها كلها بنفسك."
          : "بنطابق كل صف مع دليل موجود."
      }
    >
      {/* The backend reports no percentage, so the bar is indeterminate. */}
      <div
        role="progressbar"
        aria-label="جارٍ المعالجة"
        className="my-1 h-2 w-full overflow-hidden rounded-full bg-surface-product"
      >
        <div className="h-full w-3/5 animate-pulse rounded-full bg-action-primary motion-reduce:animate-none" />
      </div>
      {keepWorking}
    </ImportResultCard>
  );
}

function ReadyCard({ item, isMocked }: { item: ImportView; isMocked: boolean }) {
  const { total, ready, needs_fix, low_confidence, published } = item.draft_counts;

  if (total === 0) {
    return (
      <ImportResultCard
        icon={<AlertIcon className="size-[26px] text-status-outdated" />}
        title="ما لقينا منتجات"
        description={
          item.type === "video"
            ? "جرّب فيديو أوضح أو استورد من ملف."
            : "تأكد إنه الملف فيه منتجات وأسعار وارفعه مرة ثانية."
        }
      >
        <LinkButton href={importHref(isMocked, item.type)}>
          {item.type === "video" ? "فيديو جديد" : "ملف ثاني"}
        </LinkButton>
      </ImportResultCard>
    );
  }

  const parts = [
    ready > 0 ? formatReadyProducts(ready) : "",
    needs_fix > 0 ? formatNeedsFixProducts(needs_fix) : "",
    low_confidence > 0
      ? `${formatImportedProducts(low_confidence)} بثقة منخفضة`
      : "",
    published > 0
      ? `انتشر ${formatImportedProducts(published)}`
      : "لا منتج انتشر لسا",
  ].filter(Boolean);

  return (
    <ImportResultCard
      icon={<CheckCircleIcon className="size-[26px] text-status-available" />}
      title={`تم استخراج ${formatImportedProducts(total)}`}
      description={`${parts.join("، و")}.`}
    >
      <div className="flex flex-wrap justify-center gap-3">
        <LinkButton href={importStatusHref(isMocked, item.id, true)}>
          مراجعة المنتجات
        </LinkButton>
        <LinkButton variant="outline" href={importHref(isMocked)}>
          لاحقاً
        </LinkButton>
      </div>
    </ImportResultCard>
  );
}

/** Problems with the file itself: these screens offer another file in place. */
function isFileProblem(reason: ImportFailureReason): boolean {
  return ["bad", "size", "many", "cols"].includes(reason);
}

function FailedCard({
  item,
  reason,
  isMocked,
  onMapManually,
}: {
  item: ImportView;
  reason: ImportFailureReason;
  isMocked: boolean;
  onMapManually: () => void;
}) {
  const router = useRouter();
  const createImport = useCreateImport(isMocked);

  if (item.type === "video") {
    const isDuration = reason === "duration";
    return (
      <ImportResultCard
        icon={<AlertIcon className="size-[26px] text-status-outdated" />}
        title={isDuration ? "مدة الفيديو مش مناسبة" : "الفيديو مش واضح كفاية"}
        description={
          isDuration
            ? "المدة لازم تكون من 20 إلى 30 ثانية."
            : "جرّب إضاءة أقوى وصوّر أقرب للرفوف."
        }
      >
        <div className="flex flex-wrap justify-center gap-3">
          <LinkButton href={importHref(isMocked, "video")}>فيديو جديد</LinkButton>
          <LinkButton variant="outline" href={importHref(isMocked, "excel")}>
            استيراد من ملف
          </LinkButton>
        </div>
      </ImportResultCard>
    );
  }

  const fileName = item.fileName ?? "ملف المنتجات";

  if (isFileProblem(reason)) {
    const canMap = reason === "cols" && item.detected_headers.length > 0;
    return (
      <ExcelErrorCard
        failure={{ reason }}
        fileName={fileName}
        missingColumns={
          canMap ? describeMissingColumns(suggestColumnRows(item.detected_headers)) : null
        }
        onRemove={() => router.push(importHref(isMocked, "excel"))}
        onSelect={(file) => {
          handOffFile(file);
          router.push(importHref(isMocked, "excel"));
        }}
      >
        {canMap && (
          <Button className="self-end" onClick={onMapManually}>
            مطابقة الأعمدة بنفسي
          </Button>
        )}
      </ExcelErrorCard>
    );
  }

  return (
    <ImportResultCard
      icon={<AlertIcon className="size-[26px] text-status-outdated" />}
      title="ما قدرنا نقرأ الملف"
      description="ما انضاف ولا انتشر شي. جرّب نفس الملف مرة ثانية أو ارفع غيره."
    >
      {createImport.error && (
        <div className="w-full max-w-md">
          <AuthAlert variant="error" title={createImport.error.message} />
        </div>
      )}
      <div className="flex flex-wrap justify-center gap-3">
        <Button
          loading={createImport.isPending}
          onClick={() =>
            createImport.mutate(
              {
                type: "excel",
                fileUrl: item.file_url,
                fileName,
                idempotencyKey: createClientIdempotencyKey(),
              },
              {
                onSuccess: ({ id }) => router.replace(importStatusHref(isMocked, id)),
              },
            )
          }
        >
          إعادة المحاولة
        </Button>
        <LinkButton variant="outline" href={importHref(isMocked, "excel")}>
          ملف ثاني
        </LinkButton>
      </div>
    </ImportResultCard>
  );
}

/** Everything after the import exists. Driven only by GET /merchant/imports/{id}. */
export function ImportStatusView({ importId }: { importId: string }) {
  const router = useRouter();
  const { isMocked } = parseImportMockFlags(useSearchParams());
  const { data, error, isFetching, refetch, timedOut, resumePolling } = useImportStatus(
    importId,
    isMocked,
  );
  const applyMapping = useApplyColumnMapping(importId, isMocked);
  const [mapManually, setMapManually] = useState(false);

  if (!data) {
    if (error && !isFetching) {
      const status = error instanceof ApiError ? error.status : 0;
      const isMissing = status === 404 || status === 400;
      return (
        <ImportPage>
          {isMissing || status === 403 ? (
            <ErrorState
              preset={isMissing ? "404" : "403"}
              title={isMissing ? "ما لقينا هالاستيراد" : undefined}
              description={isMissing ? "ممكن يكون الرابط غلط أو انحذف." : error.message}
              actionLabel="رجوع للاستيراد"
              actionHref={importHref(isMocked)}
            />
          ) : (
            <ErrorState
              preset={status === 0 ? "offline" : "500"}
              onRetry={() => void refetch()}
            />
          )}
        </ImportPage>
      );
    }
    return (
      <ImportPage>
        <Skeleton className="h-[325px] w-full" />
      </ImportPage>
    );
  }

  const reason = classifyImportCode(data.error_code);
  const isFailed = data.status === "failed";
  const mappingRejected = applyMapping.error?.code === "TOO_MANY_ROWS";
  const showMapping =
    !mappingRejected &&
    (data.status === "needs_mapping" || (isFailed && reason === "cols" && mapManually));

  if (showMapping) {
    return (
      <ImportPage
        backLabel="رجوع للملف"
        onBack={() => router.push(importHref(isMocked, "excel"))}
      >
        <ColumnMappingCard
          headers={data.detected_headers}
          savedMapping={data.column_mapping}
          submitting={applyMapping.isPending}
          error={applyMapping.error}
          onSubmit={(mapping) => applyMapping.mutate(mapping)}
        />
      </ImportPage>
    );
  }

  if (isFailed || (mappingRejected && data.status === "needs_mapping")) {
    const failedReason = mappingRejected ? "many" : reason;
    const showBack = data.type === "excel" && isFileProblem(failedReason);
    return (
      <ImportPage
        backLabel="رجوع للاستيراد"
        onBack={showBack ? () => router.push(importHref(isMocked)) : undefined}
      >
        <FailedCard
          item={data}
          reason={failedReason}
          isMocked={isMocked}
          onMapManually={() => setMapManually(true)}
        />
      </ImportPage>
    );
  }

  return (
    <ImportPage>
      {data.status === "ready" ? (
        <ReadyCard item={data} isMocked={isMocked} />
      ) : (
        <ProcessingCard
          item={data}
          isMocked={isMocked}
          timedOut={timedOut}
          onCheckAgain={resumePolling}
        />
      )}
    </ImportPage>
  );
}
