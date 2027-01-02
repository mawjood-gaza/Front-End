"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  AlertIcon,
  CheckCircleIcon,
  ClockIcon,
  XIcon,
} from "@/components/icons/MawjoodIcons";
import { StoreReviewSummary } from "@/components/store-application/StoreReviewSummary";
import { StoreStatusTimeline } from "@/components/store-application/StoreStatusTimeline";
import { StoreTopBar } from "@/components/store-application/StoreTopBar";
import {
  formatWorkingHoursSummary,
  fromBackendWorkingHours,
  resolveCategoryPair,
  safeText,
  type AreaDto,
  type CategoryDto,
} from "@/components/store-application/types";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { apiGet } from "@/lib/api/client";
import { formatArabicDateTime } from "@/lib/format/date";
import { useMe } from "@/lib/hooks/useMe";
import { useStoreAccess } from "@/lib/merchant/useStoreAccess";

export function StoreApplicationStatusView() {
  const router = useRouter();
  const {
    state,
    store,
    isLoading: accessLoading,
    isError: accessError,
    isConfirmedNoStore,
    isMocked,
  } = useStoreAccess();
  const { data: me, isLoading: meLoading } = useMe(!isMocked);
  const [showDetails, setShowDetails] = useState(false);

  const categoriesQuery = useQuery<CategoryDto[]>({
    queryKey: ["public", "categories", "tree"],
    enabled: !isMocked,
    staleTime: 10 * 60 * 1000,
    queryFn: () =>
      apiGet<CategoryDto[]>("/categories", { query: { tree: true } }),
  });

  const areasQuery = useQuery<AreaDto[]>({
    queryKey: ["public", "areas"],
    enabled: !isMocked,
    staleTime: 10 * 60 * 1000,
    queryFn: () => apiGet<AreaDto[]>("/areas"),
  });

  useEffect(() => {
    if (isMocked) return;
    if (!me) return;
    if (me.platform_role === "ADMIN") {
      router.replace("/admin");
      return;
    }
    if (me.platform_role === "MERCHANT" && !me.email_verified) {
      router.replace("/verify-email");
    }
  }, [me, isMocked, router]);

  useEffect(() => {
    if (accessLoading || accessError || isMocked) return;
    if (isConfirmedNoStore) {
      router.replace("/merchant/store-application");
    }
  }, [accessError, accessLoading, isConfirmedNoStore, isMocked, router]);

  const storeAreaId = store?.area_id;
  const areaName = useMemo(() => {
    if (!storeAreaId) return "—";
    const match = (areasQuery.data ?? []).find((a) => a.id === storeAreaId);
    if (match?.name_ar) return match.name_ar;
    return isMocked ? "الرمال" : "—";
  }, [areasQuery.data, isMocked, storeAreaId]);

  const storePrimaryCategoryId = store?.primary_category_id;
  const categoryLabel = useMemo(() => {
    if (!storePrimaryCategoryId) {
      return isMocked ? "إلكترونيات، شواحن وكوابل" : "—";
    }
    const { mainCategory, subCategory } = resolveCategoryPair(
      categoriesQuery.data ?? [],
      storePrimaryCategoryId,
    );
    if (mainCategory && subCategory) {
      return `${mainCategory.name_ar}، ${subCategory.name_ar}`;
    }
    return subCategory?.name_ar ?? mainCategory?.name_ar ?? "—";
  }, [categoriesQuery.data, isMocked, storePrimaryCategoryId]);

  if ((!isMocked && meLoading) || accessLoading || !store) {
    return (
      <div className="flex min-h-screen w-full flex-col bg-background-primary text-text-primary">
        <StoreTopBar isMocked={isMocked} />
        <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col px-4 py-6 md:py-8">
          <div className="flex flex-col gap-5 rounded-md border border-border-subtle bg-surface-default p-6">
            <div className="flex items-center gap-4">
              <Skeleton className="size-14 rounded-lg" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-7 w-56 rounded-sm" />
                <Skeleton className="h-5 w-72 rounded-sm" />
              </div>
            </div>
            <Skeleton className="h-24 w-full rounded-md" />
            <Skeleton className="h-40 w-full rounded-md" />
          </div>
        </main>
      </div>
    );
  }

  // stView: read-only submitted application summary
  if (showDetails) {
    const hoursSummary = formatWorkingHoursSummary(
      fromBackendWorkingHours(store.working_hours),
    );
    const imageUrl = safeText(store.image_url);
    const imageName = imageUrl
      ? imageUrl.split("/").pop()?.split("?")[0] || "صورة-المتجر"
      : undefined;

    return (
      <div className="flex min-h-screen w-full flex-col bg-background-primary text-text-primary">
        <StoreTopBar isMocked={isMocked} />
        <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col px-4 py-6 md:py-8">
          <div className="flex w-full flex-col gap-5 rounded-md border border-border-subtle bg-surface-default p-4 md:p-6">
            <div className="flex flex-col gap-1 text-start">
              <h1 className="text-h1 text-text-primary">طلبك المرسل</h1>
              <p className="text-body text-text-secondary">
                للقراءة فقط لحد ما يصير في رد.
              </p>
            </div>

            <StoreReviewSummary
              name={store.name}
              categoryLabel={categoryLabel}
              areaLabel={areaName}
              whatsapp={safeText(store.whatsapp)}
              phone={store.phone}
              hoursSummary={hoursSummary}
              description={safeText(store.description)}
              imageUrl={imageUrl}
              imageName={imageName}
            />

            <div className="flex w-full items-center justify-end">
              <Button
                variant="outline"
                onClick={() => setShowDetails(false)}
                className="max-md:w-full"
              >
                رجوع لحالة الطلب
              </Button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const submittedAtText = formatArabicDateTime(store.submitted_at);
  const approvedAtText =
    formatArabicDateTime(store.approved_at) ||
    formatArabicDateTime(store.updated_at);
  const resubmittedAtRaw = (store as Record<string, unknown>).resubmitted_at;
  const resubmittedAtText = formatArabicDateTime(resubmittedAtRaw);
  const rejectionReason = safeText(store.rejection_reason);
  const suspensionReason = safeText(store.suspension_reason);

  return (
    <div className="flex min-h-screen w-full flex-col bg-background-primary text-text-primary">
      <StoreTopBar isMocked={isMocked} />

      <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col px-4 py-6 md:py-8">
        <div className="flex w-full flex-col gap-5 rounded-md border border-border-subtle bg-surface-default p-4 md:p-6">
          {/* stPending / stResent */}
          {state === "pending" && (
            <>
              <div className="flex items-start gap-4">
                <div className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-surface-product text-text-primary">
                  <ClockIcon className="size-[26px]" />
                </div>
                <div className="min-w-0 flex-1 text-start">
                  <h1 className="text-h1 text-text-primary">
                    طلب اعتماد متجرك قيد المراجعة.
                  </h1>
                  <p className="mt-1 text-body text-text-secondary">
                    {resubmittedAtText
                      ? "وصل تعديلك، والإدارة رح تراجعه من جديد."
                      : "متجرك ما بيظهر للناس ولا بتقدر تضيف منتجات لحد الاعتماد."}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2 rounded-md bg-surface-field p-4">
                <div className="flex items-center justify-between gap-3 text-body">
                  <span className="text-text-secondary">المتجر</span>
                  <span className="text-label text-text-primary">
                    {store.name}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 text-body">
                  <span className="text-text-secondary">المنطقة</span>
                  <span className="text-label text-text-primary">
                    {areaName}
                  </span>
                </div>
                {resubmittedAtText && rejectionReason && (
                  <div className="flex items-center justify-between gap-3 text-body">
                    <span className="text-text-secondary">طلب التعديل</span>
                    <span className="text-label text-text-primary">
                      {rejectionReason}
                    </span>
                  </div>
                )}
              </div>

              <StoreStatusTimeline
                steps={[
                  {
                    title: resubmittedAtText ? "أرسلت التعديل" : "وصل الطلب",
                    note: resubmittedAtText || submittedAtText || undefined,
                    state: "done",
                  },
                  {
                    title: "مراجعة الإدارة",
                    state: "current",
                  },
                  {
                    title: "القرار",
                    state: "upcoming",
                  },
                ]}
              />

              <div className="flex w-full items-center justify-end">
                <Button
                  variant="outline"
                  onClick={() => setShowDetails(true)}
                  className="max-md:w-full"
                >
                  عرض الطلب
                </Button>
              </div>
            </>
          )}

          {/* stApproved */}
          {state === "approved" && (
            <>
              <div className="flex items-start gap-4">
                <div className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-surface-product text-status-available">
                  <CheckCircleIcon className="size-[26px]" />
                </div>
                <div className="min-w-0 flex-1 text-start">
                  <h1 className="text-h1 text-text-primary">
                    تم اعتماد متجرك بنجاح.
                  </h1>
                  <p className="mt-1 text-body text-text-secondary">
                    ضيف أول منتج عشان يبلّش يظهر للناس.
                  </p>
                </div>
              </div>

              <StoreStatusTimeline
                steps={[
                  { title: "وصل الطلب", state: "done" },
                  { title: "مراجعة الإدارة", state: "done" },
                  {
                    title: "تم الاعتماد",
                    note: approvedAtText || undefined,
                    state: "done",
                  },
                ]}
              />

              <div className="flex w-full flex-col-reverse gap-3 md:flex-row md:justify-end">
                <Link
                  href="/merchant/products/new"
                  className="inline-flex h-12 items-center justify-center rounded-md border border-border-strong px-4 text-button text-text-primary transition-colors hover:bg-surface-elevated"
                >
                  إضافة منتج
                </Link>
                <Link
                  href="/merchant"
                  className="inline-flex h-12 items-center justify-center rounded-md bg-action-primary px-4 text-button text-action-on-primary transition-colors hover:bg-action-primary-hover active:bg-action-primary-pressed"
                >
                  دخول اللوحة
                </Link>
              </div>
            </>
          )}

          {/* stRejected (needs_changes) */}
          {state === "needs_changes" && (
            <>
              <div className="flex items-start gap-4">
                <div className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-surface-product text-status-outdated">
                  <AlertIcon className="size-[26px]" />
                </div>
                <div className="min-w-0 flex-1 text-start">
                  <h1 className="text-h1 text-text-primary">
                    يحتاج طلبك إلى تعديل.
                  </h1>
                  <p className="mt-1 text-body text-text-secondary">
                    عدّل المطلوب وابعته مرة ثانية. باقي معلوماتك محفوظة.
                  </p>
                </div>
              </div>

              <div
                role="alert"
                className="flex w-full items-start gap-3 rounded-md bg-status-outdated-surface px-4 py-3 text-start"
              >
                <AlertIcon className="mt-0.5 size-6 shrink-0 text-status-outdated" />
                <div className="min-w-0 flex-1">
                  <p className="text-label text-status-outdated">سبب الإدارة</p>
                  <p className="mt-0.5 text-body-sm text-text-primary">
                    {rejectionReason ||
                      "يرجى مراجعة بيانات الطلب وإعادة الإرسال."}
                  </p>
                </div>
              </div>

              <StoreStatusTimeline
                steps={[
                  { title: "وصل الطلب", state: "done" },
                  { title: "مراجعة الإدارة", state: "done" },
                  { title: "بانتظار تعديلك", state: "current" },
                ]}
              />

              <div className="flex w-full items-center justify-end">
                <Link
                  href="/merchant/store-application/fix"
                  className="inline-flex h-12 w-full items-center justify-center rounded-md bg-action-primary px-4 text-button text-action-on-primary transition-colors hover:bg-action-primary-hover active:bg-action-primary-pressed md:w-auto"
                >
                  تعديل الطلب
                </Link>
              </div>
            </>
          )}

          {/* stSuspended */}
          {state === "suspended" && (
            <>
              <div className="flex items-start gap-4">
                <div className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-surface-product text-status-unavailable">
                  <XIcon className="size-[26px]" />
                </div>
                <div className="min-w-0 flex-1 text-start">
                  <h1 className="text-h1 text-text-primary">
                    تم إيقاف متجرك مؤقتاً.
                  </h1>
                  <p className="mt-1 text-body text-text-secondary">
                    متجرك ومنتجاتك مخفيين عن الناس. بياناتك محفوظة وما انحذف شي.
                  </p>
                </div>
              </div>

              <div
                role="alert"
                className="flex w-full items-start gap-3 rounded-md bg-status-unavailable-surface px-4 py-3 text-start"
              >
                <AlertIcon className="mt-0.5 size-6 shrink-0 text-status-unavailable" />
                <div className="min-w-0 flex-1">
                  <p className="text-label text-status-unavailable">
                    سبب الإيقاف
                  </p>
                  <p className="mt-0.5 text-body-sm text-text-primary">
                    {suspensionReason ||
                      "تواصل مع الإدارة لمعرفة تفاصيل الإيقاف."}
                  </p>
                </div>
              </div>

              <div className="flex w-full flex-col-reverse gap-3 md:flex-row md:justify-end">
                <Link
                  href="/merchant/account"
                  className="inline-flex h-12 items-center justify-center rounded-md border border-border-strong px-4 text-button text-text-primary transition-colors hover:bg-surface-elevated"
                >
                  إعدادات الحساب
                </Link>
                <Link
                  href="/merchant/notifications"
                  className="inline-flex h-12 items-center justify-center rounded-md bg-action-primary px-4 text-button text-action-on-primary transition-colors hover:bg-action-primary-hover active:bg-action-primary-pressed"
                >
                  الرد على الإدارة
                </Link>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
