import type { ImportType, MerchantImportDto } from "@/lib/merchant/importHelpers";

const SCENARIOS = [
  "home",
  "upload",
  "uploading",
  "ready",
  "map",
  "proc",
  "done",
  "video",
  "videoReady",
  "videoLong",
  "videoUploading",
  "videoProc",
] as const;
const FAILS = ["bad", "many", "cols", "fail", "net", "videoFail", "videoNet"] as const;

export type ImportMockScenario = (typeof SCENARIOS)[number];
export type ImportMockFail = (typeof FAILS)[number];
export type ImportStep = "home" | ImportType;

export type ImportMockFlags = {
  isMocked: boolean;
  scenario: ImportMockScenario | null;
  fail: ImportMockFail | null;
};

type ParamsReader = { get: (key: string) => string | null };

const NO_MOCK: ImportMockFlags = { isMocked: false, scenario: null, fail: null };

export function parseImportMockFlags(params: ParamsReader): ImportMockFlags {
  if (process.env.NODE_ENV === "production") return NO_MOCK;
  const raw = params.get("mock");
  if (raw === null) return NO_MOCK;
  const rawFail = params.get("mockFail");
  return {
    isMocked: true,
    scenario: SCENARIOS.find((s) => s === raw) ?? "home",
    fail: FAILS.find((f) => f === rawFail) ?? null,
  };
}

/** Which flow /merchant/import shows. ?step= wins; mock scenarios imply one. */
export function resolveImportStep(params: ParamsReader): ImportStep {
  const step = params.get("step");
  if (step === "excel" || step === "video") return step;
  const { scenario, fail } = parseImportMockFlags(params);
  if (fail) return fail.startsWith("video") ? "video" : "excel";
  if (!scenario || scenario === "home") return "home";
  return scenario.startsWith("video") ? "video" : "excel";
}

/** Mock scenarios that belong to the status page, shown without an id in the URL. */
export function getMockStatusId(flags: ImportMockFlags): string | null {
  if (flags.fail === "cols") return "mock-cols";
  if (flags.fail === "fail") return "mock-fail";
  if (flags.fail === "videoFail") return "mock-videoFail";
  if (flags.fail) return null;
  if (flags.scenario === "map") return "mock-map";
  if (flags.scenario === "proc") return "mock-proc";
  if (flags.scenario === "videoProc") return "mock-videoProc";
  if (flags.scenario === "done") return "mock-done";
  return null;
}

const MOCK_PROCESSING_MS = 5_000;
/** When a mock import started processing, so polling can finish it. */
const processingSince = new Map<string, number>();

export function startMockProcessing(id: string) {
  processingSince.set(id, Date.now());
}

export function getMockImport(id: string): MerchantImportDto & { fileName: string } {
  const isVideo = id.includes("video");
  const base: MerchantImportDto & { fileName: string } = {
    id,
    store_id: "mock-store-id",
    type: isVideo ? "video" : "excel",
    file_url: "mock://import",
    status: "needs_mapping",
    column_mapping: null,
    detected_headers: isVideo ? [] : ["اسم الصنف", "سعر البيع", "الشركة", "ملاحظات", "كود"],
    error_code: null,
    error_message: null,
    draft_counts: { total: 0, ready: 0, needs_fix: 0, low_confidence: 0, published: 0 },
    created_at: new Date(Date.now() - 86_400_000).toISOString(),
    updated_at: new Date().toISOString(),
    fileName: isVideo ? "رفوف-المتجر.mp4" : "منتجات-ديسمبر.xlsx",
  };
  const failed = (code: string, headers = base.detected_headers) => ({
    ...base,
    status: "failed" as const,
    error_code: code as unknown as Record<string, never>,
    detected_headers: headers,
  });

  if (id === "mock-fail" || id === "mock-videoFail") return failed("MOCK_FAILURE");
  const since = processingSince.get(id);
  if (id === "mock-cols" && !since) {
    return failed("MISSING_REQUIRED_COLUMNS", ["اسم الصنف", "القيمة", "الشركة", "كود"]);
  }
  if (id === "mock-proc" || id === "mock-videoProc") return { ...base, status: "processing" };

  if (since && Date.now() - since < MOCK_PROCESSING_MS) {
    return { ...base, status: "processing" };
  }
  if (since || isVideo || id === "mock-done") {
    return {
      ...base,
      status: "ready",
      draft_counts: { total: 48, ready: 42, needs_fix: 4, low_confidence: 2, published: 0 },
    };
  }
  return base;
}
