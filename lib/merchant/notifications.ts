import type { components } from "@/lib/api/schema";
import type { StatusBadgeVariant } from "@/components/ui/StatusBadge";
import { asNonEmptyString } from "@/lib/merchant/offers";

export type NotificationDto = components["schemas"]["NotificationResponseDto"];
export type MerchantReportDto = components["schemas"]["MerchantReportDto"];
type ReportReason = MerchantReportDto["reason"];

export const MERCHANT_NOTIFICATIONS_PATH = "/merchant/notifications";

/** Where a notification opens. Null: nothing to open for a merchant. */
export function resolveNotificationTarget(
  { type, target, target_available }: NotificationDto,
  isMocked: boolean,
): string | null {
  if (!target || !target_available) return null;
  const id = encodeURIComponent(target.id);
  // Mock mode must stay in mock mode on the page it opens.
  const withMock = (path: string, mock = "1") =>
    isMocked ? `${path}${path.includes("?") ? "&" : "?"}mock=${mock}` : path;

  switch (target.type) {
    case "import":
      return type === "import_ready"
        ? withMock(`/merchant/import/${id}/review`, "list")
        : withMock(`/merchant/import/${id}`, "home");
    case "offer":
      return withMock(`/merchant/products?offer=${id}`);
    case "store":
      return withMock("/merchant/store");
    case "sourcing_opportunity":
    case "merchant_response":
      return withMock("/merchant/opportunities");
    case "report":
      return clarificationHref(target.id, isMocked);
    default:
      return null;
  }
}

export function clarificationHref(reportId: string, isMocked: boolean): string {
  const base = `${MERCHANT_NOTIFICATIONS_PATH}/clarifications`;
  return isMocked
    ? `${base}/mock?mock=detail`
    : `${base}/${encodeURIComponent(reportId)}`;
}

export function clarificationsListHref(isMocked: boolean): string {
  return `${MERCHANT_NOTIFICATIONS_PATH}?${isMocked ? "mock" : "tab"}=clarifications`;
}

// ---------------------------------------------------------------------------
// Clarifications (merchant reports)
// ---------------------------------------------------------------------------

const REASON_TEXT: Record<ReportReason, { request: string; required: string }> = {
  wrong_product: {
    request: "الإدارة بدها تتأكد من المنتج",
    required: "تأكيد معلومات المنتج",
  },
  wrong_price: {
    request: "الإدارة بدها تتأكد من السعر",
    required: "تأكيد السعر",
  },
  wrong_availability: {
    request: "الإدارة بدها تتأكد من التوفر",
    required: "تأكيد توفر المنتج",
  },
  wrong_address: {
    request: "الإدارة بدها تتأكد من عنوان المتجر",
    required: "تأكيد العنوان",
  },
  wrong_store_info: {
    request: "الإدارة بدها تتأكد من معلومات المتجر",
    required: "تأكيد معلومات المتجر",
  },
  store_closed: {
    request: "الإدارة بدها تتأكد إنه المتجر فاتح",
    required: "تأكيد إنه المتجر شغّال",
  },
  other: {
    request: "الإدارة محتاجة توضيح منك",
    required: "توضيح قصير",
  },
};

/**
 * reply: the admin waits for an answer. sent: answered, under review.
 * done: closed by the admin. idle: open, and nothing was asked from the merchant.
 */
export type ClarificationState = "reply" | "sent" | "done" | "idle";

export type Clarification = {
  id: string;
  state: ClarificationState;
  productName: string;
  imageUrl: string | null;
  priceNis: number | null;
  /** From the reason. Used in lists, and when the admin wrote no note. */
  reasonText: string;
  requiredText: string;
  adminNote: string | null;
  requestedAt: string;
  reply: string | null;
  decision: string;
  /** Closed without hiding the offer or suspending the store. */
  isPositive: boolean;
};

const DECISION_TEXT: Record<MerchantReportDto["status"], string> = {
  open: "",
  awaiting_merchant: "",
  resolved_no_change: "العرض ظاهر بدون تغيير",
  resolved_offer_hidden: "انخفى العرض عن الناس",
  resolved_store_suspended: "توقّف المتجر مؤقتاً",
  dismissed: "انسكّر البلاغ بدون تغيير",
};

export function mapClarification(dto: MerchantReportDto): Clarification {
  const requests = (dto.status_history ?? [])
    .filter((entry) => entry.status === "awaiting_merchant")
    .sort((a, b) => Date.parse(b.changed_at) - Date.parse(a.changed_at));
  // `note` is not in the Swagger type of a history entry yet. dto.note is the
  // reporter's text, so it is never shown as the admin's request.
  const noteOf = (entry: unknown) =>
    asNonEmptyString((entry as { note?: unknown }).note);
  const requestWithNote = requests.find((entry) => noteOf(entry) !== null);

  const reply = asNonEmptyString(dto.merchant_clarification);
  const isDone = dto.status !== "open" && dto.status !== "awaiting_merchant";
  const isAwaiting = dto.status === "awaiting_merchant";
  // A second request after an answer needs a new reply.
  const needsReply = isAwaiting && (!reply || requests.length > 1);

  return {
    id: dto.id,
    state: isDone ? "done" : needsReply ? "reply" : reply ? "sent" : "idle",
    productName:
      asNonEmptyString(dto.offer_summary?.name) ??
      (dto.offer_id ? "منتج من متجرك" : "متجرك"),
    imageUrl: asNonEmptyString(dto.offer_summary?.image_url),
    priceNis: dto.offer_summary?.price_nis ?? null,
    reasonText: REASON_TEXT[dto.reason]?.request ?? REASON_TEXT.other.request,
    requiredText: REASON_TEXT[dto.reason]?.required ?? REASON_TEXT.other.required,
    adminNote: requestWithNote ? noteOf(requestWithNote) : null,
    requestedAt: requests[0]?.changed_at ?? dto.created_at,
    reply,
    decision:
      asNonEmptyString(dto.admin_resolution_note) ?? DECISION_TEXT[dto.status] ?? "",
    isPositive: dto.status === "resolved_no_change" || dto.status === "dismissed",
  };
}

export const CLARIFICATION_BADGES: Record<
  ClarificationState,
  { variant: StatusBadgeVariant; label: string } | null
> = {
  reply: { variant: "pending", label: "بانتظار ردّك" },
  sent: { variant: "pending", label: "بانتظار المراجعة" },
  done: { variant: "approved", label: "تم الحل" },
  idle: null,
};

const MIN_REPLY_LENGTH = 5;

export function validateClarificationReply(text: string): string {
  const length = text.trim().length;
  if (length === 0) return "اكتب ردّك قبل الإرسال";
  if (length < MIN_REPLY_LENGTH) return "الرد قصير كتير، وضّح أكتر";
  return "";
}
