"use client";

import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import {
  formatWorkingHoursSummary,
  fromBackendWorkingHours,
  resolveCategoryPair,
  safeText,
  type AreaDto,
  type CategoryDto,
  type StoreDto,
} from "@/components/store-application/types";
import { apiGetAllPages, apiGetList } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import { formatLocalPhoneDisplay } from "@/lib/format/phone";
import { isDevMockValue } from "@/lib/mock/guard";

export type AdminStoreStatus = StoreDto["status"];
export type VerificationMethod =
  components["schemas"]["AddVerificationNoteDto"]["method"];

export type ParsedVerificationNote = {
  id: string;
  method: VerificationMethod;
  note: string;
  author: string;
  createdAt?: string;
};

export type AdminStoreViewMeta = {
  address?: string;
  areaName?: string;
  categoryLabel?: string;
  resubmitted?: boolean;
  resubmittedAt?: string;
  previousRejectionReason?: string;
};

export type AdminStoreItem = StoreDto & {
  __mockMeta?: AdminStoreViewMeta;
};

export const STORE_STATUS_LABELS: Record<AdminStoreStatus, string> = {
  pending: "قيد المراجعة",
  rejected: "مرفوض، بانتظار التعديل",
  approved: "معتمد",
  suspended: "موقوف",
};

export function isDevMockEnabled(rawMockParam: string | null): boolean {
  return isDevMockValue(rawMockParam, "1");
}

export function isStoreWaitingOneDay(submittedAt: string): boolean {
  const date = new Date(submittedAt);
  if (Number.isNaN(date.getTime())) return false;
  return Date.now() - date.getTime() >= 24 * 60 * 60 * 1000;
}

export function isStoreResubmitted(store: AdminStoreItem): boolean {
  if (store.__mockMeta?.resubmitted) return true;
  const raw = store as Record<string, unknown>;
  if (typeof raw.resubmitted_at === "string" && raw.resubmitted_at.trim()) {
    return true;
  }
  return Boolean(store.status === "pending" && safeText(store.rejection_reason));
}

export function parseVerificationNotes(
  store: StoreDto,
): ParsedVerificationNote[] {
  const rawList = Array.isArray(store.verification_notes)
    ? store.verification_notes
    : [];

  const parsed: ParsedVerificationNote[] = [];
  rawList.forEach((entry, idx) => {
    if (typeof entry === "string" && entry.trim()) {
      parsed.push({
        id: `note-${idx}`,
        method: "other",
        note: entry.trim(),
        author: "الإدارة",
      });
      return;
    }
    if (entry && typeof entry === "object") {
      const obj = entry as Record<string, unknown>;
      const methodRaw = obj.method;
      const method: VerificationMethod =
        methodRaw === "phone_call" ||
        methodRaw === "site_visit" ||
        methodRaw === "other"
          ? methodRaw
          : "other";
      const noteText =
        typeof obj.note === "string"
          ? obj.note.trim()
          : typeof obj.message === "string"
            ? obj.message.trim()
            : "";
      if (!noteText) return;
      const author =
        typeof obj.admin_name === "string" && obj.admin_name.trim()
          ? obj.admin_name.trim()
          : typeof obj.author === "string" && obj.author.trim()
            ? obj.author.trim()
            : typeof obj.created_by_name === "string" &&
                obj.created_by_name.trim()
              ? obj.created_by_name.trim()
              : "الإدارة";
      const createdAt =
        typeof obj.created_at === "string" ? obj.created_at : undefined;
      const id =
        typeof obj.id === "string" && obj.id ? obj.id : `note-${idx}`;
      parsed.push({ id, method, note: noteText, author, createdAt });
    }
  });

  return parsed.slice().reverse();
}

export function summarizeVerificationCount(
  notes: ParsedVerificationNote[],
): string {
  const calls = notes.filter((n) => n.method === "phone_call").length;
  const visits = notes.filter((n) => n.method === "site_visit").length;
  const others = notes.filter((n) => n.method === "other").length;

  if (calls === 0 && visits === 0 && others === 0) {
    return "لسا بدون ملاحظات";
  }
  if (calls > 0 && visits > 0) {
    return "مكالمة وزيارة";
  }
  if (calls === 1 && visits === 0) {
    return "مكالمة واحدة مسجّلة";
  }
  if (calls > 1 && visits === 0) {
    return `${calls} مكالمات مسجّلة`;
  }
  if (visits === 1 && calls === 0) {
    return "زيارة ميدانية مسجّلة";
  }
  if (visits > 1 && calls === 0) {
    return `${visits} زيارات مسجّلة`;
  }
  return `${notes.length} ملاحظات مسجّلة`;
}

export function getStoreDisplayFields(
  store: AdminStoreItem,
  areas: AreaDto[],
  categories: CategoryDto[],
) {
  const matchedArea = areas.find((a) => a.id === store.area_id);
  const areaName =
    matchedArea?.name_ar ?? store.__mockMeta?.areaName ?? "غزة";
  const areaEnabled = matchedArea ? matchedArea.enabled !== false : true;

  const { mainCategory, subCategory } = resolveCategoryPair(
    categories,
    store.primary_category_id,
  );
  const categoryLabel =
    mainCategory && subCategory
      ? `${mainCategory.name_ar}، ${subCategory.name_ar}`
      : subCategory?.name_ar ??
        mainCategory?.name_ar ??
        store.__mockMeta?.categoryLabel ??
        "—";

  const shortCategory =
    mainCategory?.name_ar ??
    subCategory?.name_ar ??
    store.__mockMeta?.categoryLabel?.split("،")[0]?.trim() ??
    "—";

  const whatsappRaw = safeText(store.whatsapp) || store.phone;
  const whatsappDisplay = formatLocalPhoneDisplay(whatsappRaw);
  const hoursSummary = formatWorkingHoursSummary(
    fromBackendWorkingHours(store.working_hours),
  );
  const address = store.__mockMeta?.address;
  const imageUrl = safeText(store.image_url);
  const notes = parseVerificationNotes(store);

  return {
    areaName,
    areaEnabled,
    categoryLabel,
    shortCategory,
    whatsappDisplay,
    hoursSummary,
    address,
    imageUrl,
    notes,
  };
}

export function buildDevMockAdminStores(): AdminStoreItem[] {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3_600_000).toISOString();

  const standardHours = {
    sat: { is_open: true, open: "09:00", close: "20:00" },
    sun: { is_open: true, open: "09:00", close: "20:00" },
    mon: { is_open: true, open: "09:00", close: "20:00" },
    tue: { is_open: true, open: "09:00", close: "20:00" },
    wed: { is_open: true, open: "09:00", close: "20:00" },
    thu: { is_open: true, open: "09:00", close: "20:00" },
    fri: { is_open: false },
  } as unknown as Record<string, never>;

  return [
    {
      id: "mock-store-alnoor",
      merchant_id: "mock-m-1",
      area_id: "mock-area-nasr",
      primary_category_id: "mock-cat-electronics",
      name: "متجر النور للإلكترونيات",
      description:
        "متجر متخصص بالشواحن والسماعات الأصلية" as unknown as Record<
          string,
          never
        >,
      image_url: "/images/product-s25.png" as unknown as Record<string, never>,
      latitude: 31.5186,
      longitude: 34.4552,
      phone: "+970590000000",
      whatsapp: "+970590000000" as unknown as Record<string, never>,
      working_hours: standardHours,
      exceptional_closures: [],
      status: "pending",
      rejection_reason: null,
      suspension_reason: null,
      verification_notes: [
        {
          id: "n-1",
          method: "phone_call",
          note: "الرقم شغّال والتاجر أكّد الاسم",
          admin_name: "ليان",
          created_at: hoursAgo(2),
        },
      ],
      pending_major_changes: null,
      submitted_at: hoursAgo(49),
      approved_at: null,
      is_open_now: true,
      closure_reason: null,
      reopens_at: null,
      has_coordinates: true,
      has_whatsapp: true,
      created_at: hoursAgo(49),
      updated_at: hoursAgo(2),
      __mockMeta: {
        areaName: "النصر",
        categoryLabel: "إلكترونيات، شواحن وسماعات",
        address: "شارع النصر، قرب مستشفى العيون",
      },
    },
    {
      id: "mock-store-care",
      merchant_id: "mock-m-2",
      area_id: "mock-area-tal",
      primary_category_id: "mock-cat-care",
      name: "ركن العناية",
      description:
        "منتجات عناية يومية وأصلية" as unknown as Record<string, never>,
      image_url: "/images/product-buds.png" as unknown as Record<string, never>,
      latitude: 31.4955,
      longitude: 34.4471,
      phone: "+970591112233",
      whatsapp: "+970591112233" as unknown as Record<string, never>,
      working_hours: standardHours,
      exceptional_closures: [],
      status: "pending",
      rejection_reason:
        "صورة الواجهة مش واضحة والعنوان ناقصه أقرب معلم." as unknown as Record<
          string,
          never
        >,
      suspension_reason: null,
      verification_notes: [],
      pending_major_changes: null,
      submitted_at: hoursAgo(26),
      approved_at: null,
      is_open_now: true,
      closure_reason: null,
      reopens_at: null,
      has_coordinates: true,
      has_whatsapp: true,
      created_at: hoursAgo(32),
      updated_at: hoursAgo(26),
      __mockMeta: {
        areaName: "تل الهوا",
        categoryLabel: "تجميل وعناية",
        address: "دوار الدحدوح، مقابل الصيدلية المركزية",
        resubmitted: true,
        resubmittedAt: hoursAgo(26),
        previousRejectionReason:
          "صورة الواجهة مش واضحة والعنوان ناقصه أقرب معلم.",
      },
    },
    {
      id: "mock-store-mobile",
      merchant_id: "mock-m-3",
      area_id: "mock-area-rimal",
      primary_category_id: "mock-cat-electronics",
      name: "موبايل سنتر",
      description: null,
      image_url: null,
      latitude: 31.512,
      longitude: 34.449,
      phone: "+970562223344",
      whatsapp: "+970562223344" as unknown as Record<string, never>,
      working_hours: standardHours,
      exceptional_closures: [],
      status: "pending",
      rejection_reason: null,
      suspension_reason: null,
      verification_notes: [],
      pending_major_changes: null,
      submitted_at: hoursAgo(6),
      approved_at: null,
      is_open_now: true,
      closure_reason: null,
      reopens_at: null,
      has_coordinates: true,
      has_whatsapp: true,
      created_at: hoursAgo(6),
      updated_at: hoursAgo(6),
      __mockMeta: {
        areaName: "الرمال",
        categoryLabel: "إلكترونيات",
        address: "شارع الوحدة، قرب مفترق السرايا",
      },
    },
    {
      id: "mock-store-zahra",
      merchant_id: "mock-m-4",
      area_id: "mock-area-radwan",
      primary_category_id: "mock-cat-care",
      name: "زهرة للتجميل",
      description: null,
      image_url: null,
      latitude: 31.525,
      longitude: 34.458,
      phone: "+970593334455",
      whatsapp: "+970593334455" as unknown as Record<string, never>,
      working_hours: standardHours,
      exceptional_closures: [],
      status: "pending",
      rejection_reason: null,
      suspension_reason: null,
      verification_notes: [],
      pending_major_changes: null,
      submitted_at: hoursAgo(1),
      approved_at: null,
      is_open_now: true,
      closure_reason: null,
      reopens_at: null,
      has_coordinates: true,
      has_whatsapp: true,
      created_at: hoursAgo(1),
      updated_at: hoursAgo(1),
      __mockMeta: {
        areaName: "الشيخ رضوان",
        categoryLabel: "تجميل وعناية",
      },
    },
  ];
}

/**
 * Every store matching the filters. The backend has no q, sort or tab counts
 * yet, so the admin pages work those out from the full list.
 */
export function useAdminStoreList(
  statusFilter: string,
  areaFilter: string,
  enabled: boolean,
) {
  return useQuery<AdminStoreItem[]>({
    queryKey: ["admin", "stores", "list", statusFilter, areaFilter],
    enabled,
    staleTime: 30_000,
    queryFn: async ({ signal }) => {
      const res = await apiGetAllPages<StoreDto>("/admin/stores", {
        query: {
          status: statusFilter !== "all" ? statusFilter : undefined,
          area_id: areaFilter || undefined,
        },
        signal,
      });
      return res.data;
    },
  });
}

export function useAdminPendingStoreCount(enabled = true) {
  const searchParams = useSearchParams();
  const isMock = isDevMockEnabled(searchParams.get("mock"));

  const query = useQuery({
    queryKey: ["admin", "stores", "pending-count"],
    enabled: enabled && !isMock,
    staleTime: 30_000,
    queryFn: async () => {
      const res = await apiGetList<StoreDto>("/admin/stores", {
        query: { status: "pending", page: 1, limit: 1 },
      });
      return res.meta.total;
    },
  });

  if (isMock) return 4;
  return query.data;
}
