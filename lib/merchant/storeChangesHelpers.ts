import type { AreaDto } from "@/components/store-application/types";
import { formatLocalPhoneDisplay } from "@/lib/format/phone";
import type {
  PendingMajorChangesView,
  StoreProfileViewModel,
} from "@/lib/merchant/storeProfileMock";

export function formatArabicDayMonth(isoDate: string): string {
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

export function formatArabicFullDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  try {
    return new Intl.DateTimeFormat("ar-u-nu-latn", {
      timeZone: "Asia/Gaza",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  } catch {
    return isoDate;
  }
}

export type MajorChangeDiffRow = {
  key: "name" | "whatsapp" | "phone" | "area" | "location";
  label: string;
  oldValue: string;
  newValue: string;
  isLtr?: boolean;
  oldCoords?: { lat: number; lng: number };
  newCoords?: { lat: number; lng: number };
};

export function resolveAreaName(areas: AreaDto[], areaId?: string): string {
  if (!areaId) return "";
  return areas.find((a) => a.id === areaId)?.name_ar ?? areaId;
}

export function resolveChangedSubjectNoun(rows: MajorChangeDiffRow[]): string {
  if (rows.length === 1) {
    const k = rows[0].key;
    if (k === "phone" || k === "whatsapp") return "الرقم";
    if (k === "name") return "الاسم";
    if (k === "area") return "المنطقة";
    if (k === "location") return "الموقع";
  }
  const allPhones =
    rows.length > 0 &&
    rows.every((r) => r.key === "phone" || r.key === "whatsapp");
  if (allPhones) return "الرقم";
  return "المعلومات";
}

export function buildPendingChangeDiffRows({
  profile,
  pending,
  areas,
}: {
  profile: StoreProfileViewModel;
  pending: PendingMajorChangesView;
  areas: AreaDto[];
}): MajorChangeDiffRow[] {
  const rows: MajorChangeDiffRow[] = [];
  const fieldsObj = (pending.fields ?? {}) as Record<string, unknown>;

  const nextName =
    pending.name ??
    (typeof fieldsObj.name === "string" ? fieldsObj.name : undefined);
  if (nextName !== undefined && nextName !== profile.name) {
    rows.push({
      key: "name",
      label: "اسم المتجر",
      oldValue: profile.name,
      newValue: nextName,
    });
  }

  const nextWhatsapp =
    pending.whatsapp !== undefined
      ? pending.whatsapp
      : typeof fieldsObj.whatsapp === "string" || fieldsObj.whatsapp === null
        ? (fieldsObj.whatsapp as string | null)
        : undefined;
  if (nextWhatsapp !== undefined && nextWhatsapp !== profile.whatsapp) {
    rows.push({
      key: "whatsapp",
      label: "واتساب المتجر",
      oldValue: profile.whatsapp
        ? formatLocalPhoneDisplay(profile.whatsapp)
        : "غير محدد",
      newValue: nextWhatsapp
        ? formatLocalPhoneDisplay(nextWhatsapp)
        : "غير محدد",
      isLtr: true,
    });
  }

  const nextPhone =
    pending.phone ??
    (typeof fieldsObj.phone === "string" ? fieldsObj.phone : undefined);
  if (nextPhone !== undefined && nextPhone !== profile.phone) {
    rows.push({
      key: "phone",
      label: "رقم التواصل مع الإدارة",
      oldValue: formatLocalPhoneDisplay(profile.phone) || "غير محدد",
      newValue: formatLocalPhoneDisplay(nextPhone) || "غير محدد",
      isLtr: true,
    });
  }

  const nextAreaId =
    pending.areaId ??
    (typeof fieldsObj.area_id === "string" ? fieldsObj.area_id : undefined);
  if (nextAreaId !== undefined && nextAreaId !== profile.areaId) {
    rows.push({
      key: "area",
      label: "المنطقة",
      oldValue: profile.areaName || resolveAreaName(areas, profile.areaId),
      newValue: resolveAreaName(areas, nextAreaId),
    });
  }

  const nextLat =
    pending.latitude ??
    (typeof fieldsObj.latitude === "number" ? fieldsObj.latitude : undefined);
  const nextLng =
    pending.longitude ??
    (typeof fieldsObj.longitude === "number" ? fieldsObj.longitude : undefined);

  if (
    nextLat !== undefined &&
    nextLng !== undefined &&
    (nextLat !== profile.latitude || nextLng !== profile.longitude)
  ) {
    rows.push({
      key: "location",
      label: "موقع المتجر",
      oldValue:
        profile.latitude !== null && profile.longitude !== null
          ? `${profile.latitude.toFixed(4)}, ${profile.longitude.toFixed(4)}`
          : "غير محدد",
      newValue: `${nextLat.toFixed(4)}, ${nextLng.toFixed(4)}`,
      isLtr: true,
      oldCoords:
        profile.latitude !== null && profile.longitude !== null
          ? { lat: profile.latitude, lng: profile.longitude }
          : undefined,
      newCoords: { lat: nextLat, lng: nextLng },
    });
  }

  // Fallback for approved state where profile already updated to match pending
  if (rows.length === 0 && pending.status === "approved") {
    if (nextWhatsapp !== undefined) {
      rows.push({
        key: "whatsapp",
        label: "واتساب المتجر",
        oldValue: formatLocalPhoneDisplay("+970590000000"),
        newValue: nextWhatsapp
          ? formatLocalPhoneDisplay(nextWhatsapp)
          : "غير محدد",
        isLtr: true,
      });
    } else if (nextPhone !== undefined) {
      rows.push({
        key: "phone",
        label: "رقم التواصل مع الإدارة",
        oldValue: formatLocalPhoneDisplay(profile.phone),
        newValue: formatLocalPhoneDisplay(nextPhone),
        isLtr: true,
      });
    } else if (nextName !== undefined) {
      rows.push({
        key: "name",
        label: "اسم المتجر",
        oldValue: profile.name,
        newValue: nextName,
      });
    }
  }

  return rows;
}
