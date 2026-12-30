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
