"use client";

import type { ReactNode } from "react";
import { CameraIcon, FileIcon, ImageIcon } from "@/components/icons/MawjoodIcons";
import {
  importHref,
  ImportPage,
  importStatusHref,
  LinkButton,
} from "@/components/merchant/import/ImportParts";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatArabicAgo } from "@/lib/format/date";
import { formatImportedProducts } from "@/lib/merchant/importHelpers";
import {
  isImportProcessing,
  useRecentImports,
  type ImportView,
} from "@/lib/merchant/useImports";

function MethodCard({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: ReactNode;
  description: string;
  action: ReactNode;
}) {
  return (
    <section className="flex flex-col items-start gap-4 rounded-md border border-border-subtle bg-surface-default p-4 text-start md:p-6">
      <span className="flex size-14 items-center justify-center rounded-md bg-surface-product text-text-primary">
        {icon}
      </span>
      <div className="flex flex-col gap-1">
        <h3 className="text-h2 text-text-primary">{title}</h3>
        <p className="text-body text-text-secondary">{description}</p>
      </div>
      {action}
    </section>
  );
}

function SavedImportRow({ item, isMocked }: { item: ImportView; isMocked: boolean }) {
  const isReady = item.status === "ready";
  const waiting = item.draft_counts.total - item.draft_counts.published;
  const ago = formatArabicAgo(item.created_at);
  const note = isReady
    ? `${formatImportedProducts(waiting)} بانتظار مراجعتك`
    : isImportProcessing(item.status)
      ? "لسا بنقرأ المنتجات"
      : "بانتظار مطابقة الأعمدة";

  return (
    <li className="flex flex-wrap items-center gap-3.5 border-t border-border-subtle p-3">
      <span className="flex size-14 shrink-0 items-center justify-center rounded-sm bg-surface-product-image">
        <ImageIcon className="size-6 text-text-secondary" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-start">
        <p className="truncate text-label-lg text-text-primary">
          {item.type === "video" ? "مسودة من فيديو " : "مسودة من ملف "}
          <bdi>{item.fileName}</bdi>
        </p>
        <p className="text-body-sm text-text-secondary">
          {ago ? `${note}، ${ago}` : note}
        </p>
      </div>
      <LinkButton
        variant="outline"
        href={importStatusHref(isMocked, item.id, isReady)}
        className="max-sm:w-full"
      >
        {isReady ? "متابعة المراجعة" : "متابعة"}
      </LinkButton>
    </li>
  );
}

export function ImportHome({ isMocked }: { isMocked: boolean }) {
  const { data, isPending, isError, refetch } = useRecentImports(isMocked);

  return (
    <ImportPage>
      <div className="flex flex-col gap-1 text-start">
        <h2 className="text-h2 text-text-primary">ضيف منتجاتك مرة وحدة</h2>
        <p className="text-body text-text-secondary">
          بنجهّز مسودات، وإنت بتراجعها. ما بينتشر شي قبل موافقتك.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <MethodCard
          icon={<FileIcon className="size-[26px]" />}
          title={
            <>
              ملف <bdi>Excel</bdi>
            </>
          }
          description="حتى 500 صف. مناسب إذا قائمتك جاهزة."
          action={
            <LinkButton href={importHref(isMocked, "excel")} className="w-full">
              استيراد من ملف
            </LinkButton>
          }
        />
        <MethodCard
          icon={<CameraIcon className="size-[26px]" />}
          title="فيديو لرفوف المتجر"
          description="من 20 إلى 30 ثانية. مناسب إذا ما عندك قائمة مكتوبة."
          action={
            <LinkButton
              variant="outline"
              href={importHref(isMocked, "video")}
              className="w-full"
            >
              استيراد من فيديو
            </LinkButton>
          }
        />
      </div>

      <section className="w-full overflow-hidden rounded-md border border-border-subtle bg-surface-default">
        <h3 className="px-4 py-3.5 text-start text-h3 text-text-primary">مسودات محفوظة</h3>
        {isPending ? (
          <div className="border-t border-border-subtle p-3">
            <Skeleton className="h-14 w-full" />
          </div>
        ) : isError ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle p-4">
            <p className="text-body text-text-secondary">ما قدرنا نجيب المسودات.</p>
            <Button variant="outline" size="sm" onClick={() => void refetch()}>
              إعادة المحاولة
            </Button>
          </div>
        ) : data.length === 0 ? (
          <p className="border-t border-border-subtle p-4 text-start text-body text-text-secondary">
            ما في مسودات محفوظة من هالجهاز.
          </p>
        ) : (
          <ul>
            {data.map((item) => (
              <SavedImportRow key={item.id} item={item} isMocked={isMocked} />
            ))}
          </ul>
        )}
      </section>
    </ImportPage>
  );
}
