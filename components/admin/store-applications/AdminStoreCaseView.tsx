"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  AddVerificationNoteDialog,
  ApproveStoreDialog,
  ImagePreviewDialog,
  RejectStoreDialog,
} from "@/components/admin/store-applications/StoreApplicationDialogs";
import {
  AlertIcon,
  CheckCircleIcon,
  CheckIcon,
  InfoIcon,
  PhoneIcon,
  PinIcon,
  StoreIcon,
  XIcon,
} from "@/components/icons/MawjoodIcons";
import type {
  AreaDto,
  CategoryDto,
  StoreDto,
} from "@/components/store-application/types";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadErrorState } from "@/components/ui/LoadErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TBody, TCell, THCell, THead, TRow, Table } from "@/components/ui/Table";
import { useToast } from "@/components/ui/Toast";
import {
  buildDevMockAdminStores,
  getStoreDisplayFields,
  isDevMockEnabled,
  isStoreResubmitted,
  isStoreWaitingOneDay,
  STORE_STATUS_LABELS,
  summarizeVerificationCount,
  useAdminStoreList,
  type AdminStoreItem,
  type VerificationMethod,
} from "@/lib/admin/storeApplications";
import { ApiError, apiGet, apiPost } from "@/lib/api/client";
import {
  formatArabicDateTime,
  formatArabicRelativeTime,
} from "@/lib/format/date";

const AdminStoreMapPreview = dynamic(
  () =>
    import("@/components/admin/store-applications/AdminStoreMapPreview").then(
      (mod) => mod.AdminStoreMapPreview,
    ),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[210px] w-full rounded-md" />,
  },
);

export function AdminStoreCaseView({ storeId }: { storeId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const toast = useToast();

  const isMock = isDevMockEnabled(searchParams.get("mock"));
  const statusFilter = searchParams.get("status") ?? "pending";
  const areaFilter = searchParams.get("area") ?? "";
  const searchQuery = searchParams.get("q") ?? "";
  const sortOrder = searchParams.get("sort") === "newest" ? "newest" : "oldest";

  const [noteOpen, setNoteOpen] = useState(false);
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [imageOpen, setImageOpen] = useState(false);

  const [savingNote, setSavingNote] = useState(false);
  const [approving, setApproving] = useState(false);
  const [rejecting, setRejecting] = useState(false);

  const areasQuery = useQuery<AreaDto[]>({
    queryKey: ["public", "areas"],
    staleTime: 10 * 60 * 1000,
    enabled: !isMock,
    queryFn: () => apiGet<AreaDto[]>("/areas"),
  });

  const categoriesQuery = useQuery<CategoryDto[]>({
    queryKey: ["public", "categories", "tree"],
    staleTime: 10 * 60 * 1000,
    enabled: !isMock,
    queryFn: () =>
      apiGet<CategoryDto[]>("/categories", { query: { tree: true } }),
  });

  const mockListQuery = useQuery<AdminStoreItem[]>({
    queryKey: ["admin", "stores", "mock"],
    enabled: isMock,
    staleTime: Infinity,
    initialData: isMock ? buildDevMockAdminStores : undefined,
    queryFn: () => buildDevMockAdminStores(),
  });

  const realStoreQuery = useQuery<AdminStoreItem>({
    queryKey: ["admin", "store", storeId],
    enabled: !isMock,
    staleTime: 15_000,
    queryFn: () => apiGet<StoreDto>(`/admin/stores/${storeId}`),
  });

  const realListQuery = useAdminStoreList(statusFilter, areaFilter, !isMock);

  const areas = useMemo<AreaDto[]>(() => {
    if (isMock) {
      return [
        {
          id: "mock-area-nasr",
          name_ar: "النصر",
          name_en: "Al-Nasr",
          city: "Gaza City",
          enabled: true,
          created_at: "",
          updated_at: "",
        },
        {
          id: "mock-area-tal",
          name_ar: "تل الهوا",
          name_en: "Tal Al-Hawa",
          city: "Gaza City",
          enabled: true,
          created_at: "",
          updated_at: "",
        },
        {
          id: "mock-area-rimal",
          name_ar: "الرمال",
          name_en: "Al-Rimal",
          city: "Gaza City",
          enabled: true,
          created_at: "",
          updated_at: "",
        },
        {
          id: "mock-area-radwan",
          name_ar: "الشيخ رضوان",
          name_en: "Sheikh Radwan",
          city: "Gaza City",
          enabled: true,
          created_at: "",
          updated_at: "",
        },
      ];
    }
    return areasQuery.data ?? [];
  }, [areasQuery.data, isMock]);

  const categories = useMemo(
    () => (isMock ? [] : categoriesQuery.data ?? []),
    [categoriesQuery.data, isMock],
  );

  const filteredList = useMemo(() => {
    const base = isMock
      ? (mockListQuery.data ?? []).filter((s) => {
          if (statusFilter !== "all" && s.status !== statusFilter) return false;
          if (areaFilter && s.area_id !== areaFilter) return false;
          return true;
        })
      : realListQuery.data ?? [];

    const q = searchQuery.trim().toLowerCase();
    const matched = q
      ? base.filter((s) => s.name.toLowerCase().includes(q))
      : base;

    return matched.slice().sort((a, b) => {
      const ta = new Date(a.submitted_at).getTime() || 0;
      const tb = new Date(b.submitted_at).getTime() || 0;
      return sortOrder === "oldest" ? ta - tb : tb - ta;
    });
  }, [
    areaFilter,
    isMock,
    mockListQuery.data,
    realListQuery.data,
    searchQuery,
    sortOrder,
    statusFilter,
  ]);

  const store = useMemo<AdminStoreItem | null>(() => {
    if (isMock) {
      return (
        (mockListQuery.data ?? []).find((s) => s.id === storeId) ?? null
      );
    }
    return realStoreQuery.data ?? null;
  }, [isMock, mockListQuery.data, realStoreQuery.data, storeId]);

  const currentIndex = filteredList.findIndex((s) => s.id === storeId);
  const prevStore = currentIndex > 0 ? filteredList[currentIndex - 1] : null;
  const nextStore =
    currentIndex >= 0 && currentIndex < filteredList.length - 1
      ? filteredList[currentIndex + 1]
      : null;

  const listQueryString = searchParams.toString();
  const listHref = listQueryString
    ? `/admin/store-applications?${listQueryString}`
    : "/admin/store-applications";

  function buildCaseHref(id: string): string {
    return listQueryString
      ? `/admin/store-applications/${id}?${listQueryString}`
      : `/admin/store-applications/${id}`;
  }

  function findNextAfterDecision(): AdminStoreItem | null {
    const remaining = filteredList.filter((s) => s.id !== storeId);
    if (remaining.length === 0) return null;
    if (currentIndex >= 0 && currentIndex < filteredList.length - 1) {
      return filteredList[currentIndex + 1];
    }
    return remaining[0];
  }

  async function handleSaveNote(payload: {
    method: VerificationMethod;
    note: string;
  }) {
    if (!store || savingNote) return;
    setSavingNote(true);
    try {
      if (isMock) {
        const nextEntry = {
          id: `mock-note-${Date.now()}`,
          method: payload.method,
          note: payload.note,
          admin_name: "أحمد",
          created_at: new Date().toISOString(),
        };
        queryClient.setQueryData<AdminStoreItem[]>(
          ["admin", "stores", "mock"],
          (prev) =>
            (prev ?? []).map((item) =>
              item.id === store.id
                ? {
                    ...item,
                    verification_notes: [
                      ...(Array.isArray(item.verification_notes)
                        ? item.verification_notes
                        : []),
                      nextEntry,
                    ],
                  }
                : item,
            ),
        );
        setNoteOpen(false);
        toast.success("تم حفظ ملاحظة التحقق");
        return;
      }

      const updated = await apiPost<StoreDto>(
        `/admin/stores/${store.id}/verification-notes`,
        payload,
      );
      queryClient.setQueryData(["admin", "store", store.id], updated);
      await queryClient.invalidateQueries({ queryKey: ["admin", "stores"] });
      setNoteOpen(false);
      toast.success("تم حفظ ملاحظة التحقق");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "تعذر حفظ ملاحظة التحقق.",
      );
    } finally {
      setSavingNote(false);
    }
  }

  async function handleApprove() {
    if (!store || approving) return;
    setApproving(true);
    try {
      const nextCase = findNextAfterDecision();

      if (isMock) {
        queryClient.setQueryData<AdminStoreItem[]>(
          ["admin", "stores", "mock"],
          (prev) =>
            (prev ?? []).map((item) =>
              item.id === store.id
                ? {
                    ...item,
                    status: "approved",
                    approved_at:
                      new Date().toISOString() as unknown as Record<
                        string,
                        never
                      >,
                  }
                : item,
            ),
        );
        setApproveOpen(false);
        if (nextCase) {
          toast.success(`تم اعتماد ${store.name}. هذا الطلب التالي.`);
          router.replace(buildCaseHref(nextCase.id));
        } else {
          toast.success(`تم اعتماد ${store.name}.`);
          router.replace(listHref);
        }
        return;
      }

      await apiPost<StoreDto>(`/admin/stores/${store.id}/approve`);
      await queryClient.invalidateQueries({ queryKey: ["admin", "stores"] });
      setApproveOpen(false);
      if (nextCase) {
        toast.success(`تم اعتماد ${store.name}. هذا الطلب التالي.`);
        router.replace(buildCaseHref(nextCase.id));
      } else {
        toast.success(`تم اعتماد ${store.name}.`);
        router.replace(listHref);
      }
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "تعذر اعتماد المتجر.",
      );
    } finally {
      setApproving(false);
    }
  }

  async function handleReject(reason: string) {
    if (!store || rejecting) return;
    setRejecting(true);
    try {
      const nextCase = findNextAfterDecision();

      if (isMock) {
        queryClient.setQueryData<AdminStoreItem[]>(
          ["admin", "stores", "mock"],
          (prev) =>
            (prev ?? []).map((item) =>
              item.id === store.id
                ? {
                    ...item,
                    status: "rejected",
                    rejection_reason: reason as unknown as Record<string, never>,
                  }
                : item,
            ),
        );
        setRejectOpen(false);
        if (nextCase) {
          toast.info("انبعت الرفض مع السبب. هذا الطلب التالي.");
          router.replace(buildCaseHref(nextCase.id));
        } else {
          toast.info("انبعت الرفض مع السبب.");
          router.replace(listHref);
        }
        return;
      }

      await apiPost<StoreDto>(`/admin/stores/${store.id}/reject`, { reason });
      await queryClient.invalidateQueries({ queryKey: ["admin", "stores"] });
      setRejectOpen(false);
      if (nextCase) {
        toast.info("انبعت الرفض مع السبب. هذا الطلب التالي.");
        router.replace(buildCaseHref(nextCase.id));
      } else {
        toast.info("انبعت الرفض مع السبب.");
        router.replace(listHref);
      }
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "تعذر إرسال الرفض.",
      );
    } finally {
      setRejecting(false);
    }
  }

  if (!isMock && realStoreQuery.isPending) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-12 w-full rounded-md" />
        <Skeleton className="h-64 w-full rounded-md" />
      </div>
    );
  }

  const loadError = isMock ? null : realStoreQuery.error;
  const isNotFound =
    loadError instanceof ApiError &&
    (loadError.status === 404 || loadError.code === "NOT_FOUND");

  if (loadError && !isNotFound) {
    return (
      <div className="rounded-md border border-border-subtle bg-surface-default p-6">
        <LoadErrorState
          title="ما قدرنا نحمّل طلب المتجر"
          error={loadError}
          onRetry={() => void realStoreQuery.refetch()}
        />
      </div>
    );
  }

  if (isNotFound || !store) {
    return (
      <div className="rounded-md border border-border-subtle bg-surface-default p-6">
        <ErrorState
          preset="404"
          title="الطلب غير موجود"
          description="ما لقينا طلب المتجر المطلوب."
          actionLabel="كل القائمة"
          actionHref={listHref}
        />
      </div>
    );
  }

  const meta = getStoreDisplayFields(store, areas, categories);
  const hasPhoneNote = meta.notes.some((n) => n.method === "phone_call");
  const hasVisitNote = meta.notes.some((n) => n.method === "site_visit");
  const resubmitted = isStoreResubmitted(store);
  const resubmittedAt =
    store.__mockMeta?.resubmittedAt ??
    ((store as Record<string, unknown>).resubmitted_at as string | undefined);
  const previousRejection =
    store.__mockMeta?.previousRejectionReason ??
    ((resubmitted &&
      typeof store.rejection_reason === "string" &&
      store.rejection_reason) ||
      "");

  const statusBadge =
    store.status === "approved" ? (
      <StatusBadge variant="approved" label="معتمد" />
    ) : store.status === "rejected" ? (
      <StatusBadge variant="rejected" label="مرفوض، بانتظار التعديل" />
    ) : store.status === "suspended" ? (
      <StatusBadge variant="unavailable" label="موقوف" />
    ) : (
      <StatusBadge variant="outdated" label={STORE_STATUS_LABELS.pending} />
    );

  const checklistRows = [
    {
      label: "الاسم",
      value: store.name,
      verified: hasPhoneNote,
      checkText: hasPhoneNote ? "نفس الاسم على الواجهة" : "لسا ما تأكد",
    },
    {
      label: "الفئة",
      value: meta.categoryLabel,
      verified: true,
      checkText: "ضمن الفئات المسموحة",
    },
    {
      label: "المنطقة",
      value: meta.areaName,
      verified: meta.areaEnabled,
      checkText: meta.areaEnabled ? "منطقة مفعّلة" : "منطقة معطّلة",
    },
    {
      label: "العنوان",
      value: meta.address || "غير مرفق",
      verified: hasVisitNote,
      checkText: hasVisitNote ? "زيارة أكّدت العنوان" : "لسا بدون زيارة",
    },
    {
      label: "واتساب",
      value: meta.whatsappDisplay,
      verified: hasPhoneNote,
      checkText: hasPhoneNote ? "رد على المكالمة" : "لسا ما تأكد",
      ltr: true,
    },
    {
      label: "الدوام",
      value: meta.hoursSummary,
      verified: false,
      checkText: "لسا ما تأكد",
    },
  ];

  const waitingGroup = filteredList.filter((s) =>
    isStoreWaitingOneDay(s.submitted_at),
  );
  const todayGroup = filteredList.filter(
    (s) => !isStoreWaitingOneDay(s.submitted_at),
  );

  return (
    <div
      className={`flex w-full flex-col gap-5 xl:flex-row xl:items-start ${
        store.status === "pending" ? "max-md:pb-28" : ""
      }`}
    >
      {/* Start Queue Sidebar (xl+) */}
      <aside className="hidden w-[320px] shrink-0 flex-col overflow-hidden rounded-md border border-border-default bg-surface-default xl:flex">
        <div className="flex items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2">
            <h2 className="text-h3 text-text-primary">طلبات المتاجر</h2>
            <span className="text-label-lg text-text-link">
              {filteredList.length}
            </span>
          </div>
          <Link
            href={listHref}
            className="text-button text-text-link hover:underline"
          >
            كل القائمة
          </Link>
        </div>

        {waitingGroup.length > 0 && (
          <div className="border-t border-border-subtle px-4 pt-2.5 pb-1.5">
            <span className="text-label text-text-secondary">
              انتظر يوم أو أكثر
            </span>
          </div>
        )}
        {waitingGroup.map((item) => {
          const itemMeta = getStoreDisplayFields(item, areas, categories);
          const active = item.id === store.id;
          return (
            <Link
              key={item.id}
              href={buildCaseHref(item.id)}
              className={`flex items-center gap-3 border-t border-border-subtle px-3.5 py-3 text-start transition-colors ${
                active
                  ? "border-s-[3px] border-s-action-primary bg-surface-product"
                  : "hover:bg-surface-elevated"
              }`}
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-surface-elevated text-text-primary">
                <StoreIcon className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-label text-text-primary">
                  {item.name}
                </span>
                <span className="block truncate text-body-sm text-text-secondary">
                  {itemMeta.areaName}، {itemMeta.shortCategory}
                </span>
              </span>
              <span className="shrink-0 text-caption text-text-secondary">
                {formatArabicRelativeTime(item.submitted_at)}
              </span>
            </Link>
          );
        })}

        {todayGroup.length > 0 && (
          <div className="border-t border-border-subtle px-4 pt-2.5 pb-1.5">
            <span className="text-label text-text-secondary">وصل اليوم</span>
          </div>
        )}
        {todayGroup.map((item) => {
          const itemMeta = getStoreDisplayFields(item, areas, categories);
          const active = item.id === store.id;
          return (
            <Link
              key={item.id}
              href={buildCaseHref(item.id)}
              className={`flex items-center gap-3 border-t border-border-subtle px-3.5 py-3 text-start transition-colors ${
                active
                  ? "border-s-[3px] border-s-action-primary bg-surface-product"
                  : "hover:bg-surface-elevated"
              }`}
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-surface-elevated text-text-primary">
                <StoreIcon className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-label text-text-primary">
                  {item.name}
                </span>
                <span className="block truncate text-body-sm text-text-secondary">
                  {itemMeta.areaName}، {itemMeta.shortCategory}
                </span>
              </span>
              <span className="shrink-0 text-caption text-text-secondary">
                {formatArabicRelativeTime(item.submitted_at)}
              </span>
            </Link>
          );
        })}
      </aside>

      {/* Main Case Frame */}
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        {/* Top Case Nav + Pager */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <Link
              href={listHref}
              className="inline-flex h-10 items-center text-button text-text-link hover:underline xl:hidden"
            >
              كل القائمة
            </Link>
            {filteredList.length > 0 && currentIndex >= 0 && (
              <span className="text-body-sm text-text-secondary">
                طلب {currentIndex + 1} من {filteredList.length}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!prevStore}
              onClick={() => prevStore && router.push(buildCaseHref(prevStore.id))}
            >
              السابقة
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!nextStore}
              onClick={() => nextStore && router.push(buildCaseHref(nextStore.id))}
            >
              التالية
            </Button>
          </div>
        </div>

        {/* Store Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            {meta.imageUrl && (
              <button
                type="button"
                onClick={() => setImageOpen(true)}
                aria-label="تكبير صورة المتجر"
                className="h-[72px] w-[100px] shrink-0 cursor-pointer overflow-hidden rounded-md border border-border-default bg-surface-product transition-opacity hover:opacity-90 md:h-[84px] md:w-[120px]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={meta.imageUrl}
                  alt={store.name}
                  className="size-full object-cover"
                />
              </button>
            )}
            <div className="min-w-0 text-start">
              <h2 className="text-h1 text-text-primary">{store.name}</h2>
              <p className="mt-0.5 text-body text-text-secondary">
                {resubmitted && resubmittedAt
                  ? `أعاد التاجر الإرسال ${formatArabicDateTime(resubmittedAt)}`
                  : `وصل الطلب ${formatArabicDateTime(store.submitted_at)}`}
              </p>
            </div>
          </div>

          {statusBadge}
        </div>

        {/* Previous rejection reason on resubmitted case */}
        {resubmitted && previousRejection && (
          <div className="flex items-start gap-3 rounded-md bg-status-outdated-surface px-4 py-3 text-start">
            <AlertIcon className="mt-0.5 size-5 shrink-0 text-status-outdated" />
            <div className="min-w-0 flex-1">
              <p className="text-label text-status-outdated">
                السبب السابق للرفض
              </p>
              <p className="mt-0.5 text-body-sm text-text-primary">
                {previousRejection}
              </p>
            </div>
          </div>
        )}

        {/* Checklist Cards (< 768px) */}
        <div className="flex flex-col gap-2.5 md:hidden">
          {checklistRows.map((row) => (
            <div
              key={row.label}
              className="flex flex-col gap-1.5 rounded-md border border-border-default bg-surface-default p-3.5 text-start"
            >
              <span className="text-body-sm text-text-secondary">
                {row.label}
              </span>
              <span
                className="text-body text-text-primary"
                dir={row.ltr ? "ltr" : "auto"}
              >
                {row.value}
              </span>
              <div className="flex items-center gap-2 pt-0.5 text-label">
                {row.verified ? (
                  <CheckCircleIcon className="size-[18px] shrink-0 text-status-available" />
                ) : (
                  <InfoIcon className="size-[18px] shrink-0 text-text-secondary" />
                )}
                <span className="text-text-primary">{row.checkText}</span>
              </div>
            </div>
          ))}

          {meta.imageUrl && (
            <div className="flex flex-col gap-1.5 rounded-md border border-border-default bg-surface-default p-3.5 text-start">
              <span className="text-body-sm text-text-secondary">
                صورة الواجهة
              </span>
              <div>
                <Button
                  variant="text"
                  size="sm"
                  onClick={() => setImageOpen(true)}
                >
                  عرض الصورة
                </Button>
              </div>
              <div className="flex items-center gap-2 pt-0.5 text-label">
                <InfoIcon className="size-[18px] shrink-0 text-text-secondary" />
                <span className="text-text-primary">
                  {hasVisitNote ? "تم التحقق" : "لسا ما تأكد"}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Checklist Table (>= 768px) */}
        <div className="hidden md:block">
          <Table>
            <THead>
              <TRow>
                <THCell className="w-[100px]">البند</THCell>
                <THCell>كتبه التاجر</THCell>
                <THCell>التحقق</THCell>
              </TRow>
            </THead>
            <TBody>
              {checklistRows.map((row) => (
                <TRow key={row.label}>
                  <TCell className="text-body-sm text-text-secondary">
                    {row.label}
                  </TCell>
                  <TCell className="text-body text-text-primary">
                    <span dir={row.ltr ? "ltr" : "auto"}>{row.value}</span>
                  </TCell>
                  <TCell>
                    <span className="inline-flex items-center gap-2 text-label">
                      {row.verified ? (
                        <CheckCircleIcon className="size-[18px] shrink-0 text-status-available" />
                      ) : (
                        <InfoIcon className="size-[18px] shrink-0 text-text-secondary" />
                      )}
                      <span className="text-text-primary">{row.checkText}</span>
                    </span>
                  </TCell>
                </TRow>
              ))}

              {meta.imageUrl && (
                <TRow>
                  <TCell className="text-body-sm text-text-secondary">
                    صورة الواجهة
                  </TCell>
                  <TCell>
                    <Button
                      variant="text"
                      size="sm"
                      onClick={() => setImageOpen(true)}
                    >
                      عرض الصورة
                    </Button>
                  </TCell>
                  <TCell>
                    <span className="inline-flex items-center gap-2 text-label">
                      <InfoIcon className="size-[18px] shrink-0 text-text-secondary" />
                      <span className="text-text-primary">
                        {hasVisitNote ? "تم التحقق" : "لسا ما تأكد"}
                      </span>
                    </span>
                  </TCell>
                </TRow>
              )}
            </TBody>
          </Table>
        </div>

        {/* Map preview */}
        {typeof store.latitude === "number" &&
          typeof store.longitude === "number" && (
            <AdminStoreMapPreview
              latitude={store.latitude}
              longitude={store.longitude}
              storeName={store.name}
            />
          )}

        {/* Decision Bar (only when pending) */}
        {store.status === "pending" && (
          <div className="sticky bottom-0 z-20 flex flex-col gap-2 rounded-md border border-border-strong bg-surface-elevated px-4 py-3.5 shadow-lg max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:rounded-none max-md:pb-[calc(14px+env(safe-area-inset-bottom))]">
            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                variant="primary"
                iconStart={<CheckIcon className="size-[18px]" />}
                onClick={() => setApproveOpen(true)}
                className="max-sm:flex-1"
              >
                اعتماد المتجر
              </Button>
              <Button
                variant="outline"
                iconStart={<XIcon className="size-[18px]" />}
                onClick={() => setRejectOpen(true)}
                className="border-status-unavailable text-status-unavailable hover:bg-status-unavailable-surface max-sm:flex-1"
              >
                رفض مع سبب
              </Button>
            </div>
            <p className="text-body-sm text-text-secondary">
              القرار بينكتب بسجل الإدارة مع اسمك والوقت.
            </p>
          </div>
        )}
      </div>

      {/* End Verification Log Sidebar */}
      <aside className="flex w-full shrink-0 flex-col gap-4 rounded-md border border-border-default bg-surface-default p-4 xl:w-[312px]">
        <div className="flex flex-col gap-1 text-start">
          <h3 className="text-h3 text-text-primary">سجل التحقق</h3>
          <p className="text-body text-text-secondary">مين تحقق، كيف، ومتى</p>
        </div>

        <div className="flex flex-col gap-3.5">
          {meta.notes.map((entry) => (
            <div key={entry.id} className="flex items-start gap-2.5">
              <span className="mt-0.5 shrink-0 text-status-available">
                {entry.method === "phone_call" ? (
                  <PhoneIcon className="size-[18px]" />
                ) : entry.method === "site_visit" ? (
                  <PinIcon className="size-[18px]" />
                ) : (
                  <InfoIcon className="size-[18px]" />
                )}
              </span>
              <div className="min-w-0 flex-1 text-start">
                <p className="text-label text-text-primary">
                  {entry.method === "phone_call"
                    ? `مكالمة: ${entry.note}`
                    : entry.method === "site_visit"
                      ? `زيارة ميدانية: ${entry.note}`
                      : entry.note}
                </p>
                <p className="mt-0.5 text-body-sm text-text-secondary">
                  {entry.author}
                  {entry.createdAt
                    ? `، ${formatArabicDateTime(entry.createdAt)}`
                    : ""}
                </p>
              </div>
            </div>
          ))}

          {resubmitted && previousRejection && (
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 shrink-0 text-status-outdated">
                <AlertIcon className="size-[18px]" />
              </span>
              <div className="min-w-0 flex-1 text-start">
                <p className="text-label text-text-primary">
                  رفض سابق: {previousRejection}
                </p>
              </div>
            </div>
          )}

          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 shrink-0 text-text-secondary">
              <StoreIcon className="size-[18px]" />
            </span>
            <div className="min-w-0 flex-1 text-start">
              <p className="text-label text-text-primary">وصل الطلب</p>
              <p className="mt-0.5 text-body-sm text-text-secondary">
                {formatArabicDateTime(store.submitted_at)}
              </p>
            </div>
          </div>
        </div>

        <Button
          variant="outline"
          fullWidth
          onClick={() => setNoteOpen(true)}
        >
          إضافة ملاحظة تحقق
        </Button>

        <div className="flex flex-col gap-1 border-t border-border-subtle pt-3 text-start">
          <h4 className="text-h3 text-text-primary">بعد القرار</h4>
          <p className="text-body text-text-secondary">
            الاعتماد بيفتح اللوحة للتاجر. الرفض بيرجّع الطلب إله مع السبب،
            وبيقدر يعيد الإرسال.
          </p>
        </div>
      </aside>

      {/* Dialogs */}
      <AddVerificationNoteDialog
        open={noteOpen}
        loading={savingNote}
        onClose={() => setNoteOpen(false)}
        onSubmit={handleSaveNote}
      />

      <ApproveStoreDialog
        open={approveOpen}
        loading={approving}
        storeName={store.name}
        areaAndCategory={`${meta.areaName}، ${meta.shortCategory}`}
        verificationSummary={summarizeVerificationCount(meta.notes)}
        onClose={() => setApproveOpen(false)}
        onConfirm={handleApprove}
      />

      <RejectStoreDialog
        open={rejectOpen}
        loading={rejecting}
        onClose={() => setRejectOpen(false)}
        onConfirm={handleReject}
      />

      <ImagePreviewDialog
        open={imageOpen}
        imageUrl={meta.imageUrl}
        storeName={store.name}
        onClose={() => setImageOpen(false)}
      />
    </div>
  );
}
