import type { components } from "@/lib/api/schema";
export { formatArabicDateTime } from "@/lib/format/date";
export { normalizePalestinianMobile } from "@/lib/format/phone";

export type CategoryDto = components["schemas"]["CategoryResponseDto"];
export type AreaDto = components["schemas"]["AreaResponseDto"] & {
  latitude?: number;
  longitude?: number;
};
export type StoreDto = components["schemas"]["StoreResponseDto"];
export type SignedUploadDto = components["schemas"]["SignedUploadResponseDto"];

export type DayKey = "sat" | "sun" | "mon" | "tue" | "wed" | "thu" | "fri";

export type DayHours = {
  is_open: boolean;
  open: string;
  close: string;
};

export type WorkingHoursMap = Record<DayKey, DayHours>;

export type WizardStep = 1 | 2 | 3 | 4;

export type StoreDraft = {
  step: WizardStep;
  name: string;
  mainCategoryId: string;
  subCategoryId: string;
  areaId: string;
  address: string;
  hasPin: boolean;
  latitude: number;
  longitude: number;
  whatsapp: string;
  phone: string;
  description: string;
  hoursSet: boolean;
  hours: WorkingHoursMap;
  imageUrl: string;
  imageName: string;
};

export const STORE_DRAFT_STORAGE_KEY = "mawjood-store-draft";

export const GAZA_CENTER = {
  lat: 31.5017,
  lng: 34.4668,
} as const;

export const MAX_STORE_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_STORE_IMAGE_MIME = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const DAYS_ORDER: ReadonlyArray<{ key: DayKey; label: string }> = [
  { key: "sat", label: "السبت" },
  { key: "sun", label: "الأحد" },
  { key: "mon", label: "الاثنين" },
  { key: "tue", label: "الثلاثاء" },
  { key: "wed", label: "الأربعاء" },
  { key: "thu", label: "الخميس" },
  { key: "fri", label: "الجمعة" },
];

export const WIZARD_STEPS: ReadonlyArray<{ step: WizardStep; label: string }> = [
  { step: 1, label: "معلومات المتجر" },
  { step: 2, label: "الموقع" },
  { step: 3, label: "التواصل والدوام" },
  { step: 4, label: "المراجعة" },
];

export function createDefaultWorkingHours(): WorkingHoursMap {
  return {
    sat: { is_open: true, open: "09:00", close: "21:00" },
    sun: { is_open: true, open: "09:00", close: "21:00" },
    mon: { is_open: true, open: "09:00", close: "21:00" },
    tue: { is_open: true, open: "09:00", close: "21:00" },
    wed: { is_open: true, open: "09:00", close: "21:00" },
    thu: { is_open: true, open: "09:00", close: "21:00" },
    fri: { is_open: false, open: "09:00", close: "21:00" },
  };
}

export function createEmptyDraft(): StoreDraft {
  return {
    step: 1,
    name: "",
    mainCategoryId: "",
    subCategoryId: "",
    areaId: "",
    address: "",
    hasPin: false,
    latitude: GAZA_CENTER.lat,
    longitude: GAZA_CENTER.lng,
    whatsapp: "",
    phone: "",
    description: "",
    hoursSet: false,
    hours: createDefaultWorkingHours(),
    imageUrl: "",
    imageName: "",
  };
}

export function hasUnsavedDraftData(draft: StoreDraft): boolean {
  return Boolean(
    draft.name.trim() ||
      draft.mainCategoryId ||
      draft.subCategoryId ||
      draft.areaId ||
      draft.address.trim() ||
      draft.hasPin ||
      draft.whatsapp.trim() ||
      draft.phone.trim() ||
      draft.description.trim() ||
      draft.hoursSet ||
      draft.imageUrl,
  );
}

export function formatArabicTime(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const suffix = h >= 12 ? "م" : "ص";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  const mins = String(m).padStart(2, "0");
  return `${hour12}:${mins} ${suffix}`;
}

export function formatWorkingHoursSummary(hours: WorkingHoursMap): string {
  const openDays = DAYS_ORDER.filter((d) => hours[d.key].is_open);
  if (openDays.length === 0) {
    return "مغلق طوال الأسبوع";
  }

  const first = hours[openDays[0].key];
  const allSameTime = openDays.every(
    (d) =>
      hours[d.key].open === first.open && hours[d.key].close === first.close,
  );

  const satToThuOpen =
    DAYS_ORDER.slice(0, 6).every((d) => hours[d.key].is_open) &&
    !hours.fri.is_open;

  if (satToThuOpen && allSameTime) {
    return `السبت للخميس، ${formatArabicTime(first.open)} إلى ${formatArabicTime(first.close)}`;
  }

  if (openDays.length === 7 && allSameTime) {
    return `يومياً، ${formatArabicTime(first.open)} إلى ${formatArabicTime(first.close)}`;
  }

  if (allSameTime) {
    const names = openDays.map((d) => d.label).join("، ");
    return `${names}، ${formatArabicTime(first.open)} إلى ${formatArabicTime(first.close)}`;
  }

  return `${openDays.length} أيام مفتوحة (مواعيد متنوعة)`;
}

export function toBackendWorkingHours(
  hours: WorkingHoursMap,
): Record<string, never> {
  const payload: Record<
    string,
    { is_open: boolean; open?: string; close?: string }
  > = {};
  for (const { key } of DAYS_ORDER) {
    const day = hours[key];
    payload[key] = day.is_open
      ? { is_open: true, open: day.open, close: day.close }
      : { is_open: false };
  }
  return payload as unknown as Record<string, never>;
}

export function buildTimeOptions(): Array<{ value: string; label: string }> {
  const options: Array<{ value: string; label: string }> = [];
  for (let h = 0; h < 24; h += 1) {
    for (const m of [0, 30]) {
      const value = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
      options.push({
        value,
        label: formatArabicTime(value),
      });
    }
  }
  return options;
}

export function safeText(val: unknown): string {
  return typeof val === "string" ? val : "";
}

export function fromBackendWorkingHours(raw: unknown): WorkingHoursMap {
  const base = createDefaultWorkingHours();
  if (!raw || typeof raw !== "object") return base;
  const record = raw as Record<string, unknown>;

  for (const { key } of DAYS_ORDER) {
    const item = record[key];
    if (item && typeof item === "object") {
      const d = item as {
        is_open?: unknown;
        open?: unknown;
        close?: unknown;
      };
      base[key] = {
        is_open: Boolean(d.is_open),
        open: typeof d.open === "string" && d.open ? d.open : "09:00",
        close: typeof d.close === "string" && d.close ? d.close : "21:00",
      };
    }
  }

  return base;
}

export function resolveCategoryPair(
  categories: CategoryDto[],
  targetId?: string,
): {
  mainCategory?: CategoryDto;
  subCategory?: CategoryDto;
} {
  if (!targetId) return {};
  for (const main of categories) {
    if (main.id === targetId) {
      return { mainCategory: main, subCategory: undefined };
    }
    const sub = (main.children ?? []).find((c) => c.id === targetId);
    if (sub) {
      return { mainCategory: main, subCategory: sub };
    }
  }
  return {};
}
