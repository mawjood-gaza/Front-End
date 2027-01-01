import type { components } from "@/lib/api/schema";
import { formatImportedProducts } from "@/lib/merchant/importHelpers";
import { asNonEmptyString } from "@/lib/merchant/offers";

export type ImportDraftDto = components["schemas"]["MerchantImportDraftDto"];
export type ImportDraftStatus = ImportDraftDto["status"];
export type ImportDraftCounts = components["schemas"]["ImportDraftCountsDto"];
export type DraftTab = "all" | "ready" | "low_confidence" | "needs_fix";

export const DRAFTS_PAGE_SIZE = 7;
const LOW_CONFIDENCE_BELOW = 0.7;

export type ImportDraft = {
  id: string;
  name: string;
  brand: string;
  categoryId: string;
  catalogProductId: string | null;
  specs: Record<string, unknown>;
  specLine: string;
  priceNis: number | null;
  availability: "available" | "unavailable";
  expiryDate: string | null;
  confidence: Record<string, unknown>;
  issues: string[];
  status: ImportDraftStatus;
};

/** Body of PATCH .../drafts/{draftId}. The generated type marks nullable strings as objects. */
export type ImportDraftPatch = {
  name_ar?: string;
  brand?: string | null;
  category_id?: string | null;
  catalog_product_id?: string | null;
  specs?: Record<string, unknown>;
  price_nis?: number;
  availability_status?: "available" | "unavailable";
  expiry_date?: string | null;
};

function toPrice(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const price = Number(value);
  return Number.isFinite(price) && price > 0 ? price : null;
}

/** Text of a spec value, or null when it is not a plain value we can show or edit. */
export function specValueText(value: unknown): string | null {
  if (typeof value === "string") return value.trim() || null;
  if (typeof value === "number") return String(value);
  if (typeof value === "boolean") return value ? "نعم" : "لا";
  return null;
}

export function mapImportDraft(dto: ImportDraftDto): ImportDraft {
  const specs = (dto.specs ?? {}) as Record<string, unknown>;
  const brand = asNonEmptyString(dto.brand) ?? "";
  const specTexts = Object.entries(specs)
    .filter(([key]) => key.toLowerCase() !== "brand")
    .flatMap(([, value]) => specValueText(value) ?? []);
  return {
    id: dto.id,
    name: asNonEmptyString(dto.name_ar) ?? asNonEmptyString(dto.name_en) ?? "",
    brand,
    categoryId: asNonEmptyString(dto.category_id) ?? "",
    catalogProductId: asNonEmptyString(dto.catalog_product_id),
    specs,
    specLine: [brand, ...specTexts].filter(Boolean).slice(0, 4).join("، "),
    priceNis: toPrice(dto.price_nis),
    availability: dto.availability_status,
    expiryDate: asNonEmptyString(dto.expiry_date),
    confidence: (dto.confidence ?? {}) as Record<string, unknown>,
    issues: dto.issues ?? [],
    status: dto.status,
  };
}

export function draftDisplayName(draft: ImportDraft): string {
  return draft.name || "منتج بدون اسم";
}

/** Drafts that need a fix are never published, so they cannot be selected. */
export function isDraftSelectable(draft: ImportDraft): boolean {
  return draft.status === "ready" || draft.status === "low_confidence";
}

// ---------------------------------------------------------------------------
// Issues and confidence, per field
// ---------------------------------------------------------------------------

export type DraftField =
  | "name"
  | "price"
  | "category"
  | "availability"
  | "specs"
  | "brand"
  | "match"
  | "expiry";

/** Swagger only says issues are strings, so both codes and Arabic text are matched. */
const FIELD_PATTERNS: [DraftField, RegExp][] = [
  ["price", /price|سعر/i],
  ["expiry", /expir|انتهاء|صلاحية/i],
  ["category", /categor|فئة|تصنيف/i],
  ["availability", /availab|stock|توفر/i],
  ["match", /match|catalog|تطابق|الدليل/i],
  ["specs", /spec|attribute|مواصف/i],
  ["brand", /brand|ماركة/i],
  ["name", /name|title|اسم/i],
];

export function fieldOf(key: string): DraftField | null {
  return FIELD_PATTERNS.find(([, pattern]) => pattern.test(key))?.[0] ?? null;
}

export type DraftIssue = {
  code: string;
  field: DraftField | null;
  title: string;
  body: string;
};

const MISSING_TEXT: Partial<Record<DraftField, { title: string; body: string }>> = {
  name: { title: "الاسم ناقص", body: "اكتب اسم المنتج عشان يصير جاهز." },
  price: { title: "السعر ناقص", body: "حط السعر عشان يصير جاهز." },
  category: { title: "الفئة ناقصة", body: "اختار الفئة عشان يصير جاهز." },
};

const INVALID_TEXT: Record<DraftField, { title: string; body: string }> = {
  name: { title: "راجع اسم المنتج", body: "الاسم مش واضح أو مش مقبول." },
  price: { title: "راجع السعر", body: "السعر المكتوب مش مقبول." },
  category: { title: "راجع الفئة", body: "اختار الفئة المناسبة للمنتج." },
  availability: { title: "راجع التوفر", body: "حدّد إذا المنتج متوفر عندك." },
  specs: { title: "راجع المواصفات", body: "في مواصفات ناقصة أو مش واضحة." },
  brand: { title: "راجع الماركة", body: "الماركة مش واضحة." },
  match: { title: "راجع تطابق الدليل", body: "تأكد إنه نفس المنتج الموجود بالدليل." },
  expiry: { title: "راجع تاريخ الانتهاء", body: "التاريخ لازم يكون بالمستقبل." },
};

function missingFields(draft: ImportDraft): DraftField[] {
  const missing: DraftField[] = [];
  if (!draft.name) missing.push("name");
  if (draft.priceNis === null) missing.push("price");
  if (!draft.categoryId) missing.push("category");
  return missing;
}

export function getDraftIssues(draft: ImportDraft): DraftIssue[] {
  const missing = missingFields(draft);
  const describe = (code: string): DraftIssue => {
    const field = fieldOf(code);
    if (!field) {
      const isArabic = /[\u0600-\u06FF]/.test(code);
      return {
        code,
        field,
        title: isArabic ? code : "في معلومة بدها مراجعة",
        body: isArabic ? "" : `راجع بيانات المنتج. رمز المشكلة: ${code}`,
      };
    }
    const text =
      (missing.includes(field) ? MISSING_TEXT[field] : undefined) ?? INVALID_TEXT[field];
    return { code, field, ...text };
  };

  const issues = draft.issues.filter(Boolean).map(describe);
  // The server says "needs fix" without saying why: point at what is empty.
  if (issues.length === 0 && draft.status === "needs_fix") {
    return missing.map((field) => describe(field));
  }
  return issues.filter(
    (issue, i) =>
      issues.findIndex((x) => x.title === issue.title && x.body === issue.body) === i,
  );
}

export function getLowConfidenceFields(draft: ImportDraft): Set<DraftField> {
  const fields = new Set<DraftField>();
  for (const [key, value] of Object.entries(draft.confidence)) {
    const field = fieldOf(key);
    if (field && typeof value === "number" && value < LOW_CONFIDENCE_BELOW) {
      fields.add(field);
    }
  }
  return fields;
}

export type DraftFieldTone = "bad" | "low" | undefined;

/** How one field is highlighted: an issue (red) wins over low confidence (yellow). */
export function getFieldTones(draft: ImportDraft): (field: DraftField) => DraftFieldTone {
  const bad = new Set(getDraftIssues(draft).map((issue) => issue.field));
  const low = getLowConfidenceFields(draft);
  return (field) => {
    if (draft.status === "ready") return undefined;
    if (draft.status === "needs_fix" && bad.has(field)) return "bad";
    return low.has(field) || bad.has(field) ? "low" : undefined;
  };
}

// ---------------------------------------------------------------------------
// Editing
// ---------------------------------------------------------------------------

/** What the edit drawer holds once its fields are validated. */
export type DraftEdit = {
  name: string;
  brand: string;
  categoryId: string;
  specs: Record<string, unknown>;
  priceNis: number;
  availability: "available" | "unavailable";
  expiryDate: string | null;
};

const sameSpecs = (a: Record<string, unknown>, b: Record<string, unknown>) => {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...keys].every((key) => JSON.stringify(a[key]) === JSON.stringify(b[key]));
};

/**
 * Only the changed fields. Saving a low-confidence draft untouched means
 * "I checked it": then its uncertain fields are sent as they are, because an
 * empty PATCH would tell the server nothing.
 */
export function buildDraftPatch(draft: ImportDraft, edit: DraftEdit): ImportDraftPatch {
  const patch: ImportDraftPatch = {};
  if (edit.name !== draft.name) patch.name_ar = edit.name;
  if (edit.brand !== draft.brand) patch.brand = edit.brand || null;
  if (edit.categoryId !== draft.categoryId) patch.category_id = edit.categoryId || null;
  if (!sameSpecs(edit.specs, draft.specs)) patch.specs = edit.specs;
  if (edit.priceNis !== draft.priceNis) patch.price_nis = edit.priceNis;
  if (edit.availability !== draft.availability) {
    patch.availability_status = edit.availability;
  }
  if (edit.expiryDate !== draft.expiryDate) patch.expiry_date = edit.expiryDate;

  if (Object.keys(patch).length > 0 || draft.status !== "low_confidence") return patch;

  for (const field of getLowConfidenceFields(draft)) {
    if (field === "name") patch.name_ar = edit.name;
    if (field === "brand") patch.brand = edit.brand || null;
    if (field === "category") patch.category_id = edit.categoryId || null;
    if (field === "specs") patch.specs = edit.specs;
    if (field === "price") patch.price_nis = edit.priceNis;
    if (field === "availability") patch.availability_status = edit.availability;
    if (field === "expiry") patch.expiry_date = edit.expiryDate;
    if (field === "match") patch.catalog_product_id = draft.catalogProductId;
  }
  return patch;
}

// ---------------------------------------------------------------------------
// Counts and copy
// ---------------------------------------------------------------------------

/** Drafts not published yet. */
export function countOpenDrafts(counts: ImportDraftCounts): number {
  return Math.max(0, counts.total - counts.published);
}

/** Open drafts that are not ready: they need a fix or a second look. */
export function countDraftsToReview(counts: ImportDraftCounts): number {
  return Math.max(0, countOpenDrafts(counts) - counts.ready);
}

/** "نشر 42 منتج", "نشر 3 منتجات". */
export function formatPublishCount(count: number): string {
  if (count === 1) return "منتج واحد";
  if (count === 2) return "منتجين";
  return count % 100 >= 3 && count % 100 <= 10 ? `${count} منتجات` : `${count} منتج`;
}

export function formatPublishReady(count: number): string {
  const few = count % 100 >= 3 && count % 100 <= 10;
  const adjective = count === 2 ? "جاهزين" : few ? "جاهزة" : "جاهز";
  return `نشر ${formatPublishCount(count)} ${adjective}`;
}

/** "انتشر 39 من 42 منتجاً". */
export function formatPublishedOf(published: number, total: number): string {
  const noun = formatImportedProducts(total);
  return total <= 2 ? `انتشر ${published} من ${total}` : `انتشر ${published} من ${noun}`;
}
