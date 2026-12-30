"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  ClockSmallIcon,
  StoreIcon,
} from "@/components/icons/MawjoodIcons";
import {
  DAYS_ORDER,
  formatArabicTime,
} from "@/components/store-application/types";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { SpecLine } from "@/components/ui/SpecLine";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { StoreMapPreview } from "@/components/ui/StoreMapPreview";
import { formatLocalPhoneDisplay } from "@/lib/format/phone";
import { parseStoreMockFlags } from "@/lib/merchant/storeProfileMock";
import {
  getGazaTodayKey,
  useStoreProfileData,
} from "@/lib/merchant/useStoreProfile";

function formatShortArabicDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  try {
    return new Intl.DateTimeFormat("ar-u-nu-latn", {
      timeZone: "Asia/Gaza",
      day: "numeric",
      month: "long",
    }).format(date);
  } catch {
    return isoDate;
  }
}

export function StoreProfileView() {
  const searchParams = useSearchParams();
  const mockFlags = parseStoreMockFlags(searchParams);
  const { profile, isLoading, isError } = useStoreProfileData({
    isMocked: mockFlags.isMocked,
    noImg: mockFlags.noImg,
  });

  const [imgFailed, setImgFailed] = useState<string | null>(null);
  const todayKey = getGazaTodayKey();

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-5">
          <Skeleton className="h-48 w-full rounded-md" />
          <Skeleton className="h-72 w-full rounded-md" />
        </div>
        <div className="flex flex-col gap-5">
          <Skeleton className="h-72 w-full rounded-md" />
          <Skeleton className="h-36 w-full rounded-md" />
        </div>
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <div className="rounded-md border border-border-subtle bg-surface-default py-12">
        <ErrorState
          title="ما تحمّلت بيانات المتجر"
          description="افحص الإنترنت وجرّب مرة ثانية."
          actionLabel="إعادة المحاولة"
          onRetry={() => window.location.reload()}
        />
      </div>
    );
  }

  const suffix = mockFlags.querySuffix;
  const showStoreImg = Boolean(profile.imageUrl && imgFailed !== profile.imageUrl);

  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
      {/* Primary Column (Start / Right in RTL) */}
      <div className="flex min-w-0 flex-col gap-5">
        {/* Card 1: الصورة والوصف */}
        <section className="flex flex-col gap-4 rounded-md border border-border-subtle bg-surface-default p-4 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-md bg-surface-product-image">
                {showStoreImg ? (
                  <Image
                    src={profile.imageUrl!}
                    alt={profile.name}
                    width={80}
                    height={80}
                    unoptimized
                    onError={() => setImgFailed(profile.imageUrl)}
                    className="size-full object-cover"
                  />
                ) : (
                  <StoreIcon className="size-8 text-text-secondary" />
                )}
              </div>

              <div className="flex min-w-0 flex-1 flex-col items-start gap-1 text-start">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-h1 text-text-primary">{profile.name}</h1>
                </div>
                {profile.categoryLabel && (
                  <SpecLine
                    text={profile.categoryLabel}
                    className="text-body-sm text-text-secondary"
                  />
                )}
                {profile.areaName && (
                  <span className="text-caption text-text-secondary">
                    {profile.areaName}
                  </span>
                )}
              </div>
            </div>

            <Link
              href={`/merchant/store/edit${suffix}`}
              className="inline-flex h-11 w-full shrink-0 items-center justify-center rounded-md border border-border-strong px-4 text-button text-text-primary transition-colors hover:bg-surface-elevated sm:w-auto"
            >
              تعديل الصورة والوصف
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge variant="available" label="متجر معتمد" />
          </div>

          {profile.description ? (
            <p className="text-body text-text-primary">{profile.description}</p>
          ) : (
            <p className="text-body text-text-secondary">
              لسا ما أضفت وصف للمتجر.
            </p>
          )}
        </section>

        {/* Card 4: معلومات بدها موافقة الإدارة */}
        <section className="flex flex-col gap-4 rounded-md border border-border-subtle bg-surface-default p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-h2 text-text-primary">
                معلومات بدها موافقة الإدارة
              </h2>
              {profile.hasPendingMajorChanges && (
                <StatusBadge variant="outdated" label="قيد المراجعة" />
              )}
            </div>

            <Link
              href={`/merchant/store/changes/new${suffix}`}
              className="text-button text-text-link hover:underline"
            >
              طلب تعديل
            </Link>
          </div>

          <dl className="divide-y divide-border-subtle border-t border-border-subtle">
            <div className="flex flex-wrap items-center justify-between gap-2 py-3">
              <dt className="text-body-sm text-text-secondary">
                رقم التواصل مع الإدارة
              </dt>
              <dd dir="ltr" className="text-label text-text-primary">
                {formatLocalPhoneDisplay(profile.phone) || "غير محدد"}
              </dd>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 py-3">
              <dt className="text-body-sm text-text-secondary">
                واتساب المتجر
              </dt>
              <dd dir="ltr" className="text-label text-text-primary">
                {profile.whatsapp
                  ? formatLocalPhoneDisplay(profile.whatsapp)
                  : "غير محدد"}
              </dd>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 py-3">
              <dt className="text-body-sm text-text-secondary">المنطقة</dt>
              <dd className="text-label text-text-primary">
                {profile.areaName || "غير محدد"}
              </dd>
            </div>

            {profile.addressText && (
              <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                <dt className="text-body-sm text-text-secondary">العنوان</dt>
                <dd className="text-label text-text-primary">
                  {profile.addressText}
                </dd>
              </div>
            )}
          </dl>

          {profile.latitude !== null && profile.longitude !== null && (
            <StoreMapPreview
              latitude={profile.latitude}
              longitude={profile.longitude}
              storeName={profile.name}
            />
          )}
        </section>
      </div>

      {/* Secondary Column (End / Left in RTL) */}
      <div className="flex min-w-0 flex-col gap-5">
        {/* Card 2: الدوام */}
        <section className="flex flex-col gap-3 rounded-md border border-border-subtle bg-surface-default p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-h3 text-text-primary">الدوام</h2>
            <Link
              href={`/merchant/store/hours${suffix}`}
              className="text-button text-text-link hover:underline"
            >
              تعديل الدوام
            </Link>
          </div>

          <dl className="flex flex-col divide-y divide-border-subtle border-t border-border-subtle">
            {DAYS_ORDER.map(({ key, label }) => {
              const day = profile.workingHours[key];
              const isToday = key === todayKey;

              return (
                <div
                  key={key}
                  className={`flex items-center justify-between gap-2 py-2.5 ${
                    isToday
                      ? "-mx-2 rounded-sm bg-surface-elevated/60 px-2"
                      : ""
                  }`}
                >
                  <dt className="flex items-center gap-1.5 text-body-sm text-text-secondary">
                    <span
                      className={
                        isToday ? "font-semibold text-text-primary" : ""
                      }
                    >
                      {label}
                    </span>
                    {isToday && (
                      <span className="text-caption text-text-link">اليوم</span>
                    )}
                  </dt>
                  <dd
                    className={`text-label ${
                      day.is_open
                        ? "text-text-primary"
                        : "text-text-secondary"
                    }`}
                  >
                    {day.is_open
                      ? `${formatArabicTime(day.open)} إلى ${formatArabicTime(day.close)}`
                      : "مغلق"}
                  </dd>
                </div>
              );
            })}
          </dl>

          <p className="inline-flex items-center gap-1.5 text-caption text-text-secondary">
            <ClockSmallIcon className="size-3.5 shrink-0" />
            <span>بتوقيت غزة</span>
          </p>
        </section>

        {/* Card 3: إغلاق استثنائي */}
        <section className="flex flex-col gap-3 rounded-md border border-border-subtle bg-surface-default p-4 sm:p-5">
          <h2 className="text-h3 text-text-primary">إغلاق استثنائي</h2>

          {profile.activeOrUpcomingClosure ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <StatusBadge
                  variant={
                    profile.activeOrUpcomingClosure.status === "active"
                      ? "unavailable"
                      : "outdated"
                  }
                  label={
                    profile.activeOrUpcomingClosure.status === "active"
                      ? "إغلاق حالي"
                      : "إغلاق قادم"
                  }
                />
                <span className="text-label text-text-primary">
                  {formatShortArabicDate(
                    profile.activeOrUpcomingClosure.startDate,
                  )}
                  {profile.activeOrUpcomingClosure.endDate
                    ? ` – ${formatShortArabicDate(profile.activeOrUpcomingClosure.endDate)}`
                    : ""}
                </span>
              </div>

              {profile.activeOrUpcomingClosure.reason && (
                <p className="text-body-sm text-text-secondary">
                  {profile.activeOrUpcomingClosure.reason}
                </p>
              )}

              <Link
                href={`/merchant/store/closures/new${suffix}`}
                className="inline-flex h-11 w-full items-center justify-center rounded-md border border-border-strong px-4 text-button text-text-primary transition-colors hover:bg-surface-elevated"
              >
                تفاصيل الإغلاق
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <p className="text-body-sm text-text-secondary">
                مسافر أو عندك ظرف؟ بلّغ الناس متى بترجع.
              </p>
              <Link
                href={`/merchant/store/closures/new${suffix}`}
                className="inline-flex h-12 w-full items-center justify-center rounded-md border border-border-strong px-4 text-button text-text-primary transition-colors hover:bg-surface-elevated"
              >
                إضافة إغلاق
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
