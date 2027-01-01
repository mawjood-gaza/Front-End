/**
 * Formats an ISO timestamp in Arabic with Western digits (latn) and Asia/Gaza timezone,
 * e.g. "26 ديسمبر، 10:20 ص".
 */
export function formatArabicDateTime(iso: unknown): string {
  if (typeof iso !== "string" || !iso.trim()) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  try {
    const datePart = new Intl.DateTimeFormat("ar-u-nu-latn", {
      timeZone: "Asia/Gaza",
      day: "numeric",
      month: "long",
    }).format(date);
    const timePart = new Intl.DateTimeFormat("ar-u-nu-latn", {
      timeZone: "Asia/Gaza",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(date);
    return `${datePart}، ${timePart}`;
  } catch {
    return date.toLocaleString("en-US", { timeZone: "Asia/Gaza" });
  }
}

/**
 * Formats an ISO timestamp as a concise Arabic relative duration with Western digits,
 * e.g. "منذ يومين", "منذ 6 ساعات", "منذ ساعة".
 */
export function formatArabicRelativeTime(iso: unknown): string {
  if (typeof iso !== "string" || !iso.trim()) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  const diffMs = Math.max(0, Date.now() - date.getTime());
  const diffMins = Math.floor(diffMs / 60_000);
  const diffHours = Math.floor(diffMs / 3_600_000);
  const diffDays = Math.floor(diffMs / 86_400_000);

  if (diffMins < 5) return "الآن";
  if (diffMins < 60) return `منذ ${diffMins} دقيقة`;
  if (diffHours === 1) return "منذ ساعة";
  if (diffHours === 2) return "منذ ساعتين";
  if (diffHours <= 10) return `منذ ${diffHours} ساعات`;
  if (diffHours < 24) return `منذ ${diffHours} ساعة`;
  if (diffDays === 1) return "منذ يوم";
  if (diffDays === 2) return "منذ يومين";
  if (diffDays <= 10) return `منذ ${diffDays} أيام`;
  return `منذ ${diffDays} يوماً`;
}

function getGazaDateKey(date: Date): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Gaza",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

function formatGazaTime(date: Date): string {
  try {
    return new Intl.DateTimeFormat("ar-u-nu-latn", {
      timeZone: "Asia/Gaza",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(date);
  } catch {
    return date.toLocaleTimeString("en-US", {
      timeZone: "Asia/Gaza",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  }
}

/**
 * Formats an ISO timestamp using "قبل ..." phrasing for merchant dashboard timelines,
 * e.g. "قبل 15 دقيقة", "أمس", "قبل 5 أيام", "قبل أسبوع", "قبل 20 يوم".
 */
export function formatArabicAgo(iso: unknown): string {
  if (typeof iso !== "string" || !iso.trim()) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  const diffMs = Math.max(0, Date.now() - date.getTime());
  const diffMins = Math.floor(diffMs / 60_000);
  const diffHours = Math.floor(diffMs / 3_600_000);
  const diffDays = Math.floor(diffMs / 86_400_000);

  if (diffMins < 2) return "الآن";
  if (diffMins === 2) return "قبل دقيقتين";
  if (diffMins <= 10) return `قبل ${diffMins} دقائق`;
  if (diffMins < 60) return `قبل ${diffMins} دقيقة`;
  if (diffHours === 1) return "قبل ساعة";
  if (diffHours === 2) return "قبل ساعتين";
  if (diffHours <= 10) return `قبل ${diffHours} ساعات`;
  if (diffHours < 24) return `قبل ${diffHours} ساعة`;

  if (diffDays === 1) return "أمس";
  if (diffDays === 2) return "قبل يومين";
  if (diffDays === 7) return "قبل أسبوع";
  if (diffDays <= 10) return `قبل ${diffDays} أيام`;
  return `قبل ${diffDays} يوم`;
}

/**
 * Formats recent update timestamps:
 * same day in Gaza -> "اليوم 9:40 ص", yesterday -> "أمس", older -> "قبل يومين" / "قبل 5 أيام".
 */
export function formatArabicTodayYesterdayTime(iso: unknown): string {
  if (typeof iso !== "string" || !iso.trim()) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const todayKey = getGazaDateKey(now);
  const targetKey = getGazaDateKey(date);

  if (targetKey === todayKey) {
    return `اليوم ${formatGazaTime(date)}`;
  }

  const yesterday = new Date(now.getTime() - 86_400_000);
  if (targetKey === getGazaDateKey(yesterday)) {
    return "أمس";
  }

  return formatArabicAgo(iso);
}

/**
 * Notification rows, by Gaza calendar day: "اليوم 11:05" (24h), "أمس",
 * "قبل يومين", then the date: "25 ديسمبر".
 */
export function formatArabicNotificationTime(iso: unknown): string {
  if (typeof iso !== "string" || !iso.trim()) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  const dayOf = (d: Date) => Date.parse(`${getGazaDateKey(d)}T00:00:00Z`);
  const diffDays = Math.round((dayOf(new Date()) - dayOf(date)) / 86_400_000);

  if (diffDays <= 0) {
    const time = new Intl.DateTimeFormat("ar-u-nu-latn", {
      timeZone: "Asia/Gaza",
      hour: "numeric",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(date);
    return `اليوم ${time}`;
  }
  if (diffDays === 1) return "أمس";
  if (diffDays === 2) return "قبل يومين";
  return new Intl.DateTimeFormat("ar-u-nu-latn", {
    timeZone: "Asia/Gaza",
    day: "numeric",
    month: "long",
  }).format(date);
}

/**
 * Formats recent offer event timestamps:
 * < 60 mins -> "قبل 15 دقيقة", same day -> "اليوم", yesterday -> "أمس", older -> "قبل يومين".
 */
export function formatArabicRecentEventTime(iso: unknown): string {
  if (typeof iso !== "string" || !iso.trim()) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  const diffMs = Math.max(0, Date.now() - date.getTime());
  const diffMins = Math.floor(diffMs / 60_000);
  if (diffMins < 2) return "الآن";
  if (diffMins < 60) {
    if (diffMins === 2) return "قبل دقيقتين";
    if (diffMins <= 10) return `قبل ${diffMins} دقائق`;
    return `قبل ${diffMins} دقيقة`;
  }

  const now = new Date();
  if (getGazaDateKey(date) === getGazaDateKey(now)) {
    return "اليوم";
  }

  const yesterday = new Date(now.getTime() - 86_400_000);
  if (getGazaDateKey(date) === getGazaDateKey(yesterday)) {
    return "أمس";
  }

  return formatArabicAgo(iso);
}

/**
 * Formats a future ISO deadline relative to Asia/Gaza dates,
 * e.g. "اليوم", "غداً", "يومين", "8 أيام", "14 يوم".
 */
export function formatArabicDeadline(iso: unknown): string {
  if (typeof iso !== "string" || !iso.trim()) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const todayStr = getGazaDateKey(now);
  const targetStr = getGazaDateKey(date);

  const todayUtc = Date.parse(`${todayStr}T00:00:00Z`);
  const targetUtc = Date.parse(`${targetStr}T00:00:00Z`);
  const diffDays = Math.round((targetUtc - todayUtc) / 86_400_000);

  if (diffDays < 0) return "منتهية";
  if (diffDays === 0) return "اليوم";
  if (diffDays === 1) return "غداً";
  if (diffDays === 2) return "يومين";
  if (diffDays <= 10) return `${diffDays} أيام`;
  return `${diffDays} يوم`;
}

export function formatProductsNeedConfirmText(count: number): string {
  if (count === 1) return "منتج واحد بحاجة لتأكيد";
  if (count === 2) return "منتجين بحاجة لتأكيد";
  if (count >= 3 && count <= 10) return `${count} منتجات بحاجة لتأكيد`;
  return `${count} منتج بحاجة لتأكيد`;
}

export function formatOpportunitiesPhrase(count: number): string {
  if (count === 1) return "فرصة جديدة للتوفير";
  if (count === 2) return "فرصتين جديدتين للتوفير";
  if (count >= 3 && count <= 10) return `${count} فرص جديدة للتوفير`;
  return `${count} فرصة جديدة للتوفير`;
}

export function formatRequesterCountText(count: number): string {
  if (count === 1) return "شخص واحد طلب المنتج";
  if (count === 2) return "شخصين طلبوا المنتج";
  if (count >= 3 && count <= 10) return `${count} أشخاص طلبوا المنتج`;
  return `${count} شخص طلبوا المنتج`;
}

export function formatOfferDecisionTime(iso: unknown): string {
  if (typeof iso !== "string" || !iso.trim()) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  if (getGazaDateKey(date) === getGazaDateKey(now)) {
    return `اليوم، ${formatGazaTime(date)}`;
  }

  return formatArabicDateTime(iso);
}

export function formatSelectedProductsText(count: number): string {
  if (count === 1) return "منتج واحد محدد";
  if (count === 2) return "منتجين محددين";
  if (count >= 3 && count <= 10) return `${count} منتجات محددة`;
  return `${count} منتج محدد`;
}

export function formatBulkConfirmTitle(count: number): string {
  if (count === 1) return "تأكيد توفر منتج واحد؟";
  if (count === 2) return "تأكيد توفر منتجين؟";
  if (count >= 3 && count <= 10) return `تأكيد توفر ${count} منتجات؟`;
  return `تأكيد توفر ${count} منتج؟`;
}

export function formatBulkRunningTitle(count: number): string {
  if (count === 1) return "جارٍ تأكيد منتج واحد";
  if (count === 2) return "جارٍ تأكيد منتجين";
  if (count >= 3 && count <= 10) return `جارٍ تأكيد ${count} منتجات`;
  return `جارٍ تأكيد ${count} منتج`;
}

export function formatBulkConfirmedToast(count: number): string {
  if (count === 1) return "تأكد توفر منتج واحد";
  if (count === 2) return "تأكد توفر منتجين";
  if (count >= 3 && count <= 10) return `تأكد توفر ${count} منتجات`;
  return `تأكد توفر ${count} منتج`;
}

function formatArabicCountItem(count: number, one: string, two: string, few: string, many: string): string {
  if (count === 1) return one;
  if (count === 2) return two;
  if (count >= 3 && count <= 10) return `${count} ${few}`;
  return `${count} ${many}`;
}

export function formatBulkPartialTitle(
  succeededCount: number,
  failedCount: number,
): string {
  const succeededPart =
    succeededCount === 0
      ? "ما تأكّد ولا منتج"
      : `تأكد ${formatArabicCountItem(succeededCount, "منتج واحد", "منتجين", "منتجات", "منتج")}`;
  const failedPart =
    failedCount === 1
      ? "وواحد ما زبط"
      : failedCount === 2
        ? "واثنين ما زبطوا"
        : `و${formatArabicCountItem(failedCount, "واحد", "اثنين", "منتجات", "منتج")} ما زبطوا`;

  return `${succeededPart}، ${failedPart}`;
}

export function formatCatalogMatchCountText(count: number): string {
  if (count === 1) return "نتيجة مطابقة";
  if (count === 2) return "نتيجتين مطابقتين";
  if (count >= 3 && count <= 10) return `${count} نتائج مطابقة`;
  return `${count} نتيجة مطابقة`;
}
