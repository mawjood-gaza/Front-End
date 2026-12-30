/**
 * Normalizes Palestinian mobile numbers (059/056 + 7 digits) to +9705XXXXXXXX
 * as expected by the backend DTOs.
 */
export function normalizePalestinianMobile(raw: string): string | null {
  const cleaned = raw.replace(/[\s()-]/g, "");
  if (/^05[69]\d{7}$/.test(cleaned)) {
    return `+970${cleaned.slice(1)}`;
  }
  if (/^\+?9705[69]\d{7}$/.test(cleaned)) {
    return cleaned.startsWith("+") ? cleaned : `+${cleaned}`;
  }
  if (/^\+?9725[69]\d{7}$/.test(cleaned)) {
    const local = cleaned.replace(/^\+?972/, "");
    return `+970${local}`;
  }
  return null;
}

/**
 * Formats a stored Palestinian phone number for display as "05X XXX XXXX",
 * e.g. "+970590000000" -> "059 000 0000".
 */
export function formatLocalPhoneDisplay(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";

  const cleaned = trimmed.replace(/[\s()-]/g, "");
  let localTen: string | null = null;

  if (/^05[69]\d{7}$/.test(cleaned)) {
    localTen = cleaned;
  } else if (/^\+?9705[69]\d{7}$/.test(cleaned)) {
    localTen = `0${cleaned.replace(/^\+?970/, "")}`;
  } else if (/^\+?9725[69]\d{7}$/.test(cleaned)) {
    localTen = `0${cleaned.replace(/^\+?972/, "")}`;
  }

  if (!localTen) {
    return trimmed;
  }

  return `${localTen.slice(0, 3)} ${localTen.slice(3, 6)} ${localTen.slice(6)}`;
}
