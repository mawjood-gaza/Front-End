import type { ApiError } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";

export type MerchantImportDto = components["schemas"]["MerchantImportResponseDto"];
export type ImportType = MerchantImportDto["type"];
export type ImportStatus = MerchantImportDto["status"];

export const MAX_IMPORT_ROWS = 500;
export const MIN_VIDEO_SECONDS = 20;
export const MAX_VIDEO_SECONDS = 30;

/** Limits documented on SignUploadDto. The signed response is checked again before uploading. */
export const IMPORT_FILE_RULES: Record<
  ImportType,
  {
    purpose: "IMPORT_EXCEL" | "IMPORT_VIDEO";
    formats: string[];
    maxBytes: number;
    accept: string;
  }
> = {
  excel: {
    purpose: "IMPORT_EXCEL",
    formats: ["xlsx", "csv"],
    maxBytes: 10 * 1024 * 1024,
    accept: ".xlsx,.csv",
  },
  video: {
    purpose: "IMPORT_VIDEO",
    formats: ["mp4", "mov", "webm"],
    maxBytes: 30 * 1024 * 1024,
    accept: ".mp4,.mov,.webm,video/mp4,video/quicktime,video/webm",
  },
};

// ---------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------

export type ImportFailureReason =
  | "bad"
  | "size"
  | "many"
  | "cols"
  | "duration"
  | "net"
  | "fail";

export type ImportFailure = {
  reason: ImportFailureReason;
  /** Shown instead of the default copy when the code has its own meaning. */
  message?: string;
  maxBytes?: number;
};

const REASON_BY_CODE: Record<string, ImportFailureReason> = {
  UNSUPPORTED_FILE_TYPE: "bad",
  TOO_MANY_ROWS: "many",
  MISSING_REQUIRED_COLUMNS: "cols",
  VIDEO_DURATION_INVALID: "duration",
  NETWORK_ERROR: "net",
  REQUEST_TIMEOUT: "net",
  UPSTREAM_TIMEOUT: "net",
  SERVICE_UNAVAILABLE: "net",
};

/** Codes whose Arabic message is more useful than "we could not read the file". */
const CODES_WITH_OWN_MESSAGE = new Set([
  "STORE_NOT_APPROVED",
  "STORE_SUSPENDED",
  "RATE_LIMITED",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "SESSION_EXPIRED",
  "TOKEN_EXPIRED",
]);

export function classifyImportCode(code: unknown, status = 0): ImportFailureReason {
  if (typeof code === "string" && REASON_BY_CODE[code]) return REASON_BY_CODE[code];
  if (status === 413) return "size";
  if (status === 415) return "bad";
  return "fail";
}

export function classifyApiError(error: ApiError): ImportFailure {
  return {
    reason: classifyImportCode(error.code, error.status),
    message: CODES_WITH_OWN_MESSAGE.has(error.code) ? error.message : undefined,
  };
}

// ---------------------------------------------------------------------------
// Files and text
// ---------------------------------------------------------------------------

export function getFileExtension(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot + 1).toLowerCase();
}

export function validateImportFile(
  file: { name: string; size: number },
  rules: { formats: string[]; maxBytes: number },
): ImportFailure | null {
  const formats = rules.formats.map((f) => f.toLowerCase().replace(/^\./, ""));
  if (formats.length > 0 && !formats.includes(getFileExtension(file.name))) {
    return { reason: "bad" };
  }
  if (rules.maxBytes > 0 && file.size > rules.maxBytes) {
    return { reason: "size", maxBytes: rules.maxBytes };
  }
  return null;
}

function formatNumber(value: number, maximumFractionDigits = 0): string {
  return new Intl.NumberFormat("ar-u-nu-latn", { maximumFractionDigits }).format(value);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${formatNumber(Math.max(1, Math.round(bytes / 1024)))} كيلوبايت`;
  }
  return `${formatNumber(bytes / (1024 * 1024), 1)} ميجابايت`;
}

export function formatSeconds(seconds: number): string {
  return `${formatNumber(seconds, 1)} ثانية`;
}

export function formatImportedProducts(count: number): string {
  const rest = count % 100;
  if (count === 1) return "منتج واحد";
  if (count === 2) return "منتجين";
  if (rest >= 3 && rest <= 10) return `${formatNumber(count)} منتجات`;
  if (rest >= 11) return `${formatNumber(count)} منتجاً`;
  return `${formatNumber(count)} منتج`;
}

/** Adds the word that agrees with the counted noun: one, two, 3-10, 11-99. */
function pickByCount(count: number, forms: [string, string, string, string]): string {
  const rest = count % 100;
  if (count === 2) return forms[1];
  if (rest >= 3 && rest <= 10) return forms[2];
  return rest >= 11 ? forms[3] : forms[0];
}

export function formatReadyProducts(count: number): string {
  const adjective = pickByCount(count, ["جاهز", "جاهزين", "جاهزة", "جاهزاً"]);
  return `${formatImportedProducts(count)} ${adjective} للنشر`;
}

export function formatNeedsFixProducts(count: number): string {
  const verb = pickByCount(count, ["يحتاج", "يحتاجوا", "تحتاج", "يحتاج"]);
  return `${formatImportedProducts(count)} ${verb} إلى تصحيح`;
}

export function isVideoDurationAllowed(seconds: number): boolean {
  return seconds >= MIN_VIDEO_SECONDS && seconds <= MAX_VIDEO_SECONDS;
}

// ---------------------------------------------------------------------------
// Column mapping
// ---------------------------------------------------------------------------

/**
 * Keys sent to POST /merchant/imports/{id}/column-mapping.
 * Swagger (ColumnMappingDto): name and price are required; brand and
 * availability appear in its example. "specs" is not documented there.
 */
export type ImportFieldKey = "name" | "price" | "brand" | "specs" | "availability";
export type ColumnChoice = ImportFieldKey | "ignore";
export type ColumnMatch = "matched" | "review" | "unused";

export type ColumnRow = {
  header: string;
  field: ColumnChoice;
  match: ColumnMatch;
};

export const IMPORT_FIELD_OPTIONS: { value: ColumnChoice; label: string }[] = [
  { value: "name", label: "اسم المنتج" },
  { value: "price", label: "السعر بالشيكل" },
  { value: "brand", label: "الماركة" },
  { value: "specs", label: "المواصفات" },
  { value: "availability", label: "التوفر" },
  { value: "ignore", label: "تجاهل العمود" },
];

const EXACT_HEADERS: Record<ImportFieldKey, string[]> = {
  name: ["اسم المنتج", "اسم الصنف", "المنتج", "الصنف", "الاسم", "اسم", "name", "name_ar", "product", "product name", "item", "item name"],
  price: ["السعر", "سعر", "سعر البيع", "السعر بالشيكل", "price", "price_nis", "price nis", "sale price", "selling price"],
  brand: ["الماركة", "ماركة", "الشركة", "العلامة التجارية", "brand"],
  specs: ["المواصفات", "مواصفات", "الوحدة", "الوحدة والمواصفات", "specs", "specifications", "unit"],
  availability: ["التوفر", "متوفر", "حالة التوفر", "availability", "available", "in stock"],
};

const PARTIAL_HEADERS: [ImportFieldKey, string[]][] = [
  ["price", ["سعر", "price"]],
  ["brand", ["ماركة", "شركة", "brand", "manufacturer"]],
  ["specs", ["مواصفات", "وحدة", "ملاحظات", "وصف", "حجم", "spec", "unit", "note", "description", "size"]],
  ["availability", ["توفر", "مخزون", "stock", "availab"]],
  ["name", ["منتج", "صنف", "اسم", "product", "item", "name"]],
];

function normalizeHeader(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[_\-:*()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Suggests one field per column; a field is never suggested twice. */
export function suggestColumnRows(headers: string[], saved?: unknown): ColumnRow[] {
  const rows: ColumnRow[] = headers
    .filter((h) => typeof h === "string" && h.trim().length > 0)
    .map((header) => ({ header, field: "ignore", match: "unused" }));
  const used = new Set<ImportFieldKey>();

  const assign = (row: ColumnRow, field: ImportFieldKey, match: ColumnMatch) => {
    if (used.has(field) || row.field !== "ignore") return;
    row.field = field;
    row.match = match;
    used.add(field);
  };

  // A mapping the server already holds wins over our own guesses.
  if (saved && typeof saved === "object") {
    for (const [field, header] of Object.entries(saved as Record<string, unknown>)) {
      const row = rows.find((r) => r.header === header);
      if (row && field in EXACT_HEADERS) assign(row, field as ImportFieldKey, "matched");
    }
  }

  for (const row of rows) {
    const header = normalizeHeader(row.header);
    for (const field of Object.keys(EXACT_HEADERS) as ImportFieldKey[]) {
      if (EXACT_HEADERS[field].some((h) => normalizeHeader(h) === header)) {
        assign(row, field, "matched");
      }
    }
  }

  for (const row of rows) {
    const header = normalizeHeader(row.header);
    for (const [field, words] of PARTIAL_HEADERS) {
      if (words.some((w) => header.includes(normalizeHeader(w)))) {
        assign(row, field, "review");
      }
    }
  }

  return rows;
}

/** Choosing a field for one column frees it from any other column. */
export function changeColumnField(
  rows: ColumnRow[],
  index: number,
  field: ColumnChoice,
): ColumnRow[] {
  return rows.map((row, i) => {
    if (i === index) {
      return { ...row, field, match: field === "ignore" ? "unused" : "matched" };
    }
    if (field !== "ignore" && row.field === field) {
      return { ...row, field: "ignore", match: "unused" };
    }
    return row;
  });
}

export function buildColumnMapping(rows: ColumnRow[]): Record<string, string> {
  const mapping: Record<string, string> = {};
  for (const row of rows) {
    if (row.field !== "ignore") mapping[row.field] = row.header;
  }
  return mapping;
}

/** "السعر", "اسم المنتج", both, or null when nothing required is missing. */
export function describeMissingColumns(rows: ColumnRow[]): string | null {
  const hasName = rows.some((r) => r.field === "name");
  const hasPrice = rows.some((r) => r.field === "price");
  if (hasName && hasPrice) return null;
  if (hasName) return "السعر";
  if (hasPrice) return "اسم المنتج";
  return "اسم المنتج وعمود السعر";
}
