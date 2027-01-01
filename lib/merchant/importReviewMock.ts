import { ApiError } from "@/lib/api/client";
import type {
  ImportDraftDto,
  ImportDraftPatch,
  ImportDraftStatus,
} from "@/lib/merchant/importDrafts";
import type { MerchantImportDto } from "@/lib/merchant/importHelpers";
import type { PublishJob, PublishResponse } from "@/lib/merchant/importPublish";

const SCENARIOS = [
  "list",
  "all",
  "bad",
  "low",
  "edit",
  "fixed",
  "remove",
  "confirm",
  "pub",
  "done",
  "part",
  "conn",
  "allDone",
] as const;

export type ReviewMockScenario = (typeof SCENARIOS)[number];

/** ?mock=<mode> of /merchant/import/[id]/review. Always null in production. */
export function parseReviewMock(params: {
  get: (key: string) => string | null;
}): ReviewMockScenario | null {
  if (process.env.NODE_ENV === "production") return null;
  const raw = params.get("mock");
  if (raw === null) return null;
  return SCENARIOS.find((s) => s === raw) ?? "list";
}

export const MOCK_EDIT_DRAFT_ID = "mock-draft-4";
export const MOCK_REMOVE_DRAFT_ID = "mock-draft-6";

// The generated DTO types nullable values as objects.
const nullable = (value: string | number | null) =>
  value as unknown as Record<string, never> | null;
const record = (value: Record<string, unknown>) => value as Record<string, never>;

type Seed = {
  name: string;
  brand?: string;
  spec: Record<string, unknown>;
  price: number | null;
  category: string | null;
  match?: "exact" | "near" | "none";
  available?: boolean;
  confidence?: Record<string, number>;
  issues?: string[];
  status?: ImportDraftStatus;
  expiry?: string;
};

const cables = "mock-cat-cables";
const chargers = "mock-cat-chargers";

const FIRST_PAGE: Seed[] = [
  { name: "كابل شحن USB-C", spec: { length: "طول 1 متر" }, price: 25, category: cables },
  { name: "شاحن سامسونج 25 واط", spec: { port: "منفذ USB-C" }, price: 120, category: chargers },
  {
    name: "باور بانك Anker",
    spec: { capacity: "سعة 10000" },
    price: 90,
    category: "mock-cat-powerbanks",
    match: "near",
    available: false,
    confidence: { name: 0.93, catalog_match: 0.58 },
    status: "low_confidence",
  },
  {
    name: "سماعات لاسلكية",
    spec: { connectivity: "بلوتوث" },
    price: null,
    category: "mock-cat-headphones",
    available: false,
    issues: ["MISSING_PRICE"],
    status: "needs_fix",
  },
  { name: "شاحن Anker 20 واط", spec: { port: "منفذ USB-C" }, price: 85, category: chargers },
  {
    name: "كابل",
    spec: {},
    price: null,
    category: cables,
    match: "none",
    available: false,
    confidence: { name: 0.45 },
    issues: ["MISSING_PRICE", "MISSING_SPECS"],
    status: "needs_fix",
  },
  { name: "كابل شحن Lightning", spec: { length: "طول 1 متر" }, price: 30, category: cables },
  {
    name: "واقي شمس SPF 50",
    spec: { volume: "50 مل" },
    price: 62,
    category: "mock-cat-skincare",
    available: false,
    confidence: { price_nis: 0.62 },
    status: "low_confidence",
    expiry: "2028-06-30",
  },
  {
    name: "حامل موبايل للسيارة",
    spec: { color: "أسود" },
    price: 35,
    category: null,
    available: false,
    issues: ["CATEGORY_NOT_RECOGNIZED"],
    status: "needs_fix",
  },
  {
    name: "سماعة سلكية 3.5mm",
    spec: { color: "أبيض" },
    price: 20,
    category: "mock-cat-headphones",
    available: false,
    issues: ["ROW_UNREADABLE"],
    status: "needs_fix",
  },
];

const MORE: Seed[] = [
  { name: "كابل HDMI", spec: { length: "طول 2 متر" }, price: 40, category: cables },
  { name: "شاحن سيارة Baseus 30 واط", spec: { port: "USB-C + USB-A" }, price: 75, category: chargers },
  { name: "سماعة JBL", spec: { connectivity: "بلوتوث 5.3" }, price: 180, category: "mock-cat-headphones" },
  { name: "باور بانك Xiaomi", spec: { capacity: "سعة 20000" }, price: 140, category: "mock-cat-powerbanks" },
];

const TOTAL = 48;

function buildDrafts(): ImportDraftDto[] {
  const now = new Date().toISOString();
  return Array.from({ length: TOTAL }, (_, i) => {
    const seed: Seed = FIRST_PAGE[i] ?? MORE[i % MORE.length];
    return {
      id: `mock-draft-${i + 1}`,
      import_id: "mock-import",
      name_ar: nullable(seed.name),
      name_en: null,
      brand: nullable(seed.brand ?? null),
      category_id: nullable(seed.category),
      catalog_product_id: nullable(seed.match === "none" ? null : `mock-catalog-${i + 1}`),
      specs: record(seed.spec),
      price_nis: nullable(seed.price),
      // Some ready drafts are not marked yet, so publishing has something to PATCH.
      availability_status: (seed.available ?? i % 9 !== 8) ? "available" : "unavailable",
      expiry_date: nullable(seed.expiry ?? null),
      confidence: record(seed.confidence ?? { name: 0.95, price_nis: 0.98 }),
      issues: seed.issues ?? [],
      status: seed.status ?? "ready",
      published_offer_id: null,
      created_at: now,
      updated_at: now,
    };
  });
}

function setPublished(draft: ImportDraftDto) {
  draft.status = "published";
  draft.availability_status = "available";
  draft.published_offer_id = nullable(`mock-offer-${draft.id}`);
}

function seedStore(scenario: ReviewMockScenario): ImportDraftDto[] {
  const drafts = buildDrafts();
  const ready = drafts.filter((d) => d.status === "ready");
  if (scenario === "done") ready.forEach(setPublished);
  if (scenario === "part") ready.slice(0, 39).forEach(setPublished);
  if (scenario === "conn") ready.slice(0, 28).forEach(setPublished);
  if (scenario === "allDone") drafts.forEach(setPublished);
  if (scenario === "fixed") {
    const draft = drafts.find((d) => d.id === MOCK_EDIT_DRAFT_ID);
    if (draft) {
      draft.price_nis = nullable(165);
      draft.availability_status = "available";
      draft.issues = [];
      draft.status = "ready";
    }
  }
  return drafts;
}

/** In-memory drafts per scenario. A page reload starts over. */
const stores = new Map<ReviewMockScenario, ImportDraftDto[]>();

function getStore(scenario: ReviewMockScenario): ImportDraftDto[] {
  let store = stores.get(scenario);
  if (!store) {
    store = seedStore(scenario);
    stores.set(scenario, store);
  }
  return store;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function getMockReviewImport(
  scenario: ReviewMockScenario,
  importId: string,
): MerchantImportDto {
  const store = getStore(scenario);
  const count = (status: ImportDraftStatus) =>
    store.filter((d) => d.status === status).length;
  const now = new Date().toISOString();
  return {
    id: importId,
    store_id: "mock-store-id",
    type: "excel",
    file_url: "mock://import",
    status: "ready",
    column_mapping: null,
    detected_headers: [],
    error_code: null,
    error_message: null,
    draft_counts: {
      total: store.length,
      ready: count("ready"),
      needs_fix: count("needs_fix"),
      low_confidence: count("low_confidence"),
      published: count("published"),
    },
    created_at: now,
    updated_at: now,
  };
}

/** Same as listMockDrafts without the delay, for a screen's first render. */
export function peekMockDrafts(
  scenario: ReviewMockScenario,
  status?: ImportDraftStatus,
): ImportDraftDto[] {
  return getStore(scenario)
    .filter((d) => !status || d.status === status)
    .map((d) => ({ ...d }));
}

/** Drafts are copied so the query cache never shares objects with the store. */
export async function listMockDrafts(
  scenario: ReviewMockScenario,
  status?: ImportDraftStatus,
): Promise<ImportDraftDto[]> {
  await wait(250);
  return peekMockDrafts(scenario, status);
}

export async function patchMockDraft(
  scenario: ReviewMockScenario,
  draftId: string,
  patch: ImportDraftPatch,
): Promise<ImportDraftDto> {
  await wait(250);
  const draft = getStore(scenario).find((d) => d.id === draftId);
  if (!draft) {
    throw new ApiError({ status: 404, code: "NOT_FOUND", message: "العنصر المطلوب غير موجود." });
  }
  Object.assign(draft, patch);
  const onlyAvailability = Object.keys(patch).every((k) => k === "availability_status");
  if (!onlyAvailability) {
    const isComplete = Boolean(draft.name_ar && draft.price_nis && draft.category_id);
    draft.status = isComplete ? "ready" : "needs_fix";
    if (isComplete) {
      draft.issues = [];
      draft.confidence = record({});
    }
  }
  return { ...draft };
}

export async function deleteMockDraft(scenario: ReviewMockScenario, draftId: string) {
  await wait(250);
  stores.set(
    scenario,
    getStore(scenario).filter((d) => d.id !== draftId),
  );
}

export async function publishMockDrafts(
  scenario: ReviewMockScenario,
  draftIds: string[],
): Promise<PublishResponse> {
  await wait(600);
  const drafts = getStore(scenario).filter((d) => draftIds.includes(d.id));
  drafts.forEach(setPublished);
  return {
    succeeded: drafts.map((d) => d.id),
    failed: [],
    published_count: drafts.length,
  };
}

/** The publish job the part, conn and done screens start from. */
export function getMockPublishJob(scenario: ReviewMockScenario | null): PublishJob | null {
  if (scenario !== "part" && scenario !== "conn" && scenario !== "done") return null;
  const store = getStore(scenario);
  const succeeded = store.filter((d) => d.status === "published").map((d) => d.id);
  const left = store.filter((d) => d.status === "ready").map((d) => d.id);
  return {
    total: succeeded.length + left.length,
    toMark: [],
    pending: scenario === "conn" ? left : [],
    succeeded,
    failed:
      scenario === "part"
        ? left.map((id) => ({ draft_id: id, error_code: "DUPLICATE_OFFER" }))
        : [],
    inDoubt: scenario === "conn",
  };
}
