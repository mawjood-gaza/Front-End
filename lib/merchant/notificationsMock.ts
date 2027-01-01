import { ApiError } from "@/lib/api/client";
import type {
  MerchantReportDto,
  NotificationDto,
} from "@/lib/merchant/notifications";

const LIST_MODES = [
  "list",
  "unread",
  "read",
  "empty",
  "load",
  "net",
  "clarifications",
] as const;
const DETAIL_MODES = ["detail", "val", "fill", "load", "fail", "sent", "done"] as const;

export type NotificationsMockMode = (typeof LIST_MODES)[number];
export type ClarificationMockMode = (typeof DETAIL_MODES)[number];

type ParamsReader = {
  get: (key: string) => string | null;
  has: (key: string) => boolean;
};

/** Any ?mock or ?mockState keeps the page off the real server. */
function isDevMocked(params: ParamsReader): boolean {
  return (
    process.env.NODE_ENV !== "production" &&
    (params.has("mock") || params.has("mockState"))
  );
}

/** Null in production. An unknown mode is "list", never the real server. */
export function parseNotificationsMock(
  params: ParamsReader,
): NotificationsMockMode | null {
  if (!isDevMocked(params)) return null;
  return LIST_MODES.find((m) => m === params.get("mock")) ?? "list";
}

export function parseClarificationMock(
  params: ParamsReader,
): ClarificationMockMode | null {
  if (!isDevMocked(params)) return null;
  return DETAIL_MODES.find((m) => m === params.get("mock")) ?? "detail";
}

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();

function createNotifications(): NotificationDto[] {
  const row = (
    id: number,
    type: NotificationDto["type"],
    title: string,
    body: string,
    target: NotificationDto["target"],
    age: number,
    extra: Partial<NotificationDto> = {},
  ): NotificationDto => ({
    id: `mock-n-${id}`,
    type,
    title,
    body,
    target,
    target_available: true,
    is_read: true,
    created_at: ago(age),
    ...extra,
  });

  return [
    row(1, "clarification_requested", "توضيح مطلوب لسعر السماعات", "الإدارة بدها تتأكد من السعر قبل ما يضل ظاهر", { type: "report", id: "mock" }, 0.2 * HOUR, { is_read: false }),
    row(2, "opportunity_new", "فرصة جديدة: شاحن سامسونج 45 واط", "12 شخص طلبوا المنتج بتل الهوى", { type: "sourcing_opportunity", id: "mock-o-1" }, 0.5 * HOUR, { is_read: false }),
    row(3, "response_approved", "اعتمدت الإدارة إثباتك", "شاحن Anker 20 واط صار ظاهر للناس", { type: "merchant_response", id: "mock-r-1" }, HOUR, { is_read: false }),
    row(4, "import_ready", "8 مسودات استيراد جاهزة", "راجعها قبل النشر", { type: "import", id: "mock-done" }, DAY),
    row(5, "major_change_reviewed", "تمت مراجعة طلب تعديل الواتساب", "افتح ملف المتجر وشوف القرار", { type: "store", id: "mock-store-id" }, DAY),
    row(6, "response_rejected", "ما انقبل إثباتك", "سماعات لاسلكية، شوف السبب وصحّح", { type: "merchant_response", id: "mock-r-2" }, 2 * DAY),
    row(7, "import_failed", "ما زبط استيراد الملف", "افتح الاستيراد وجرّب ملف ثاني", { type: "import", id: "mock-fail" }, 5 * DAY),
    row(8, "confirmation_reminder", "أكّد توفر السماعات", "صار وقت تأكيد التوفر", { type: "offer", id: "mock-p-2" }, 7 * DAY),
    row(9, "offer_hidden_by_admin", "الإدارة أخفت عرض قديم", "هالعرض انحذف من متجرك", { type: "offer", id: "mock-gone" }, 20 * DAY, { target_available: false }),
    row(10, "store_approved", "تم اعتماد متجرك بنجاح", "ضيف منتجاتك عشان تظهر للناس", { type: "store", id: "mock-store-id" }, 50 * DAY),
  ];
}

/** Kept in memory so reading a row in mock mode sticks until a full reload. */
const stores = new Map<NotificationsMockMode, NotificationDto[]>();
let netRecovered = false;

export function recoverMockNetwork() {
  netRecovered = true;
}

function getStore(mode: NotificationsMockMode): NotificationDto[] {
  let store = stores.get(mode);
  if (!store) {
    store = mode === "empty" ? [] : createNotifications();
    if (mode === "read") store = store.map((n) => ({ ...n, is_read: true }));
    stores.set(mode, store);
  }
  return store;
}

async function simulateNetwork(mode: NotificationsMockMode): Promise<void> {
  if (mode === "load") await new Promise<never>(() => {});
  if (mode === "net" && !netRecovered) {
    throw new ApiError({ status: 0, code: "NETWORK_ERROR", message: "" });
  }
}

export async function listMockNotifications(
  mode: NotificationsMockMode,
  unreadOnly: boolean,
): Promise<{ items: NotificationDto[]; total: number }> {
  await simulateNetwork(mode);
  const items = getStore(mode).filter((n) => !unreadOnly || !n.is_read);
  return { items, total: items.length };
}

export async function countMockUnread(mode: NotificationsMockMode): Promise<number> {
  await simulateNetwork(mode);
  return getStore(mode).filter((n) => !n.is_read).length;
}

/** Without an id, marks all as read. */
export function markMockRead(mode: NotificationsMockMode, id?: string) {
  stores.set(
    mode,
    getStore(mode).map((n) => (!id || n.id === id ? { ...n, is_read: true } : n)),
  );
}

// ---------------------------------------------------------------------------
// Clarifications
// ---------------------------------------------------------------------------

export const MOCK_REPLY = "السعر صحيح، والسماعات أصلية مع كفالة سنة.";

/** The generated types give nullable strings as Record<string, never>. */
const text = (value: string) => value as unknown as Record<string, never>;

export function getMockReport(mode: ClarificationMockMode): MerchantReportDto {
  const answered = mode === "sent" || mode === "done";
  const requestedAt = ago(0.2 * HOUR);
  const request = {
    status: "awaiting_merchant" as const,
    changed_at: requestedAt,
    note: "السعر أعلى من المعتاد لهالمنتج. أكّد السعر لو سمحت.",
  };
  return {
    id: "mock",
    offer_id: text("mock-p-2"),
    reason: "wrong_price",
    tracking_code: "MOCK-1",
    status: mode === "done" ? "resolved_no_change" : answered ? "open" : "awaiting_merchant",
    status_history: [{ status: "open", changed_at: ago(2 * HOUR) }, request],
    offer_summary: {
      name: text("سماعات لاسلكية"),
      price_nis: 165,
      image_url: text("/images/product-buds.png"),
    },
    merchant_clarification: answered ? text(MOCK_REPLY) : null,
    admin_resolution_note:
      mode === "done" ? text("تم قبول التوضيح، العرض ظاهر بدون تغيير") : null,
    created_at: ago(2 * HOUR),
    updated_at: requestedAt,
  };
}

export async function listMockReports(
  mode: NotificationsMockMode,
): Promise<{ items: MerchantReportDto[]; total: number }> {
  await simulateNetwork(mode);
  const items = mode === "empty" ? [] : [getMockReport("detail")];
  return { items, total: items.length };
}
