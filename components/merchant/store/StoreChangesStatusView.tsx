"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { AuthAlert } from "@/components/auth/AuthAlert";
import { DownIcon } from "@/components/icons/MawjoodIcons";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { MajorChangeDiffRowCard } from "@/components/merchant/store/MajorChangeDiffRow";
import {
  buildPendingChangeDiffRows,
  resolveChangedSubjectNoun,
} from "@/lib/merchant/storeChangesHelpers";
import { parseStoreMockFlags } from "@/lib/merchant/storeProfileMock";
import { useStoreProfileData } from "@/lib/merchant/useStoreProfile";

export function StoreChangesStatusView() {
  const searchParams = useSearchParams();
  const mockFlags = parseStoreMockFlags(searchParams);

  const { profile, areas, isLoading, isError } = useStoreProfileData({
    isMocked: mockFlags.isMocked,
    scenario: mockFlags.scenario,
  });

  const pending = profile?.pendingMajorChanges ?? null;

  const diffRows = useMemo(() => {
    if (!profile || !pending) return [];
    return buildPendingChangeDiffRows({ profile, pending, areas });
  }, [areas, pending, profile]);

  const noun = useMemo(() => resolveChangedSubjectNoun(diffRows), [diffRows]);

  const suffix = mockFlags.querySuffix;
  const profileHref = `/merchant/store${suffix}`;
  const resubmitHref = useMemo(() => {
    const params = new URLSearchParams(
      suffix.startsWith("?") ? suffix.slice(1) : "",
    );
    params.set("prefill", "rejected");
    const qs = params.toString();
    return `/merchant/store/changes/new${qs ? `?${qs}` : ""}`;
  }, [suffix]);

  if (isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-[880px] flex-col gap-4">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-20 w-full rounded-md" />
        <Skeleton className="h-64 w-full rounded-md" />
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <div className="mx-auto flex w-full max-w-[880px] flex-col gap-4">
        <div className="rounded-md border border-border-subtle bg-surface-default py-12">
          <ErrorState
            title="ما تحمّلت حالة الطلب"
            description="افحص الإنترنت وجرّب مرة ثانية."
            actionLabel="إعادة المحاولة"
            onRetry={() => window.location.reload()}
          />
        </div>
      </div>
    );
  }

  const oldCaption =
    pending?.status === "approved" ? `${noun} السابق` : "الحالي، ظاهر للناس";
  const newCaption =
    pending?.status === "rejected"
      ? "مرفوض"
      : pending?.status === "approved"
        ? "الجديد، ظاهر للناس"
        : "الجديد، قيد المراجعة";

  return (
    <div className="mx-auto flex w-full max-w-[880px] flex-col gap-4">
      <div>
        <Link
          href={profileHref}
          className="inline-flex h-10 items-center gap-1.5 text-button text-text-link hover:underline"
        >
          <DownIcon className="size-4 -rotate-90" />
          <span>رجوع لملف المتجر</span>
        </Link>
      </div>

      {!pending ? (
        <section className="rounded-md border border-border-subtle bg-surface-default px-4 py-10">
          <EmptyState
            title="ما في طلبات تعديل حالياً"
            description="بتقدر تطلب تعديل اسم المتجر أو الأرقام أو المنطقة والموقع."
            actionLabel="طلب تعديل"
            actionHref={`/merchant/store/changes/new${suffix}`}
          />
        </section>
      ) : (
        <>
          {pending.status === "pending" && (
            <AuthAlert
              variant="info"
              title="تعديلك قيد المراجعة"
              body={`الناس لسا شايفين ${noun} الحالي، ومتجرك شغّال عادي.`}
            />
          )}

          {pending.status === "approved" && (
            <AuthAlert
              variant="success"
              title="وافقت الإدارة على التعديل"
              body={`${noun} الجديد صار ظاهر للناس.`}
            />
          )}

          {pending.status === "rejected" && (
            <AuthAlert
              variant="error"
              title="ما انقبل التعديل"
              body={`${pending.reviewReason ? `${pending.reviewReason} ` : ""}${noun} الحالي لسا ظاهر للناس.`}
            />
          )}

          <section className="flex flex-col gap-4 rounded-md border border-border-subtle bg-surface-default p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h1 className="text-h2 text-text-primary">طلب التعديل</h1>
              {pending.status === "rejected" && (
                <StatusBadge variant="unavailable" label="مرفوض" />
              )}
              {pending.status === "pending" && (
                <StatusBadge variant="outdated" label="قيد المراجعة" />
              )}
              {pending.status === "approved" && (
                <StatusBadge variant="available" label="تمت الموافقة" />
              )}
            </div>

            {diffRows.length > 0 && (
              <div className="flex flex-col gap-3">
                {diffRows.map((row) => (
                  <MajorChangeDiffRowCard
                    key={row.key}
                    row={row}
                    oldCaption={oldCaption}
                    newCaption={newCaption}
                    storeName={profile.name}
                  />
                ))}
              </div>
            )}

            <div className="flex flex-col gap-3 pt-1 sm:flex-row-reverse sm:items-center sm:justify-start">
              {pending.status === "rejected" ? (
                <>
                  <Link
                    href={resubmitHref}
                    className="inline-flex h-12 w-full items-center justify-center rounded-md bg-action-primary px-5 text-button text-action-on-primary transition-colors hover:bg-action-primary-hover sm:w-auto"
                  >
                    تعديل وإعادة الإرسال
                  </Link>
                  <Link
                    href={profileHref}
                    className="inline-flex h-12 w-full items-center justify-center rounded-md border border-border-strong px-5 text-button text-text-primary transition-colors hover:bg-surface-elevated sm:w-auto"
                  >
                    ملف المتجر
                  </Link>
                </>
              ) : (
                <Link
                  href={profileHref}
                  className="inline-flex h-12 w-full items-center justify-center rounded-md bg-action-primary px-5 text-button text-action-on-primary transition-colors hover:bg-action-primary-hover sm:w-auto"
                >
                  ملف المتجر
                </Link>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
