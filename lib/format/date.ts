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
