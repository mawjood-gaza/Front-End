import type { PlatformRole } from "@/lib/api/constants";

/**
 * Accepts only a relative path starting with a single "/", containing no "\\",
 * no "//", no control characters, and no URL scheme.
 */
export function sanitizeNext(raw: string | null | undefined): string | null {
  if (!raw) return null;
  if (!raw.startsWith("/") || raw.includes("//") || raw.includes("\\")) {
    return null;
  }
  if (/[\u0000-\u001F\u007F]/.test(raw)) {
    return null;
  }
  if (/[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw)) {
    return null;
  }

  try {
    const parsed = new URL(raw, "https://example.invalid");
    if (parsed.origin !== "https://example.invalid") return null;
    if (
      !parsed.pathname.startsWith("/") ||
      parsed.pathname.includes("//") ||
      parsed.pathname.includes("\\")
    ) {
      return null;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return null;
  }
}

export function getRoleHome(role: PlatformRole): string {
  return role === "ADMIN" ? "/admin" : "/merchant";
}

export function resolveSafeNextForRole(
  raw: string | null | undefined,
  role: PlatformRole,
): string {
  const home = getRoleHome(role);
  const safe = sanitizeNext(raw);
  if (!safe) return home;
  return safe === home || safe.startsWith(`${home}/`) || safe.startsWith(`${home}?`)
    ? safe
    : home;
}
