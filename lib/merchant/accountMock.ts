import type { UserProfile } from "@/lib/api/constants";
import type { components } from "@/lib/api/schema";
import { isDevMockMode, type ParamsReader } from "@/lib/mock/guard";

export type AccountTabKey =
  | "info"
  | "password"
  | "google"
  | "notifications"
  | "language"
  | "appearance"
  | "delete";

export const VALID_ACCOUNT_TABS: readonly AccountTabKey[] = [
  "info",
  "password",
  "google",
  "notifications",
  "language",
  "appearance",
  "delete",
];

export type AccountMockMode =
  | "home"
  | "email"
  | "code"
  | "emailOk"
  | "pass"
  | "passVal"
  | "passOk"
  | "google"
  | "googleOff"
  | "notif"
  | "lang"
  | "look"
  | "del"
  | "delAsk"
  | "delSent";

export type AccountMockFailMode = "save" | "code" | "pass";

const VALID_MOCK_MODES: readonly AccountMockMode[] = [
  "home",
  "email",
  "code",
  "emailOk",
  "pass",
  "passVal",
  "passOk",
  "google",
  "googleOff",
  "notif",
  "lang",
  "look",
  "del",
  "delAsk",
  "delSent",
];

export function parseAccountTab(raw: string | null): AccountTabKey | null {
  if (!raw) return null;
  return (VALID_ACCOUNT_TABS as readonly string[]).includes(raw)
    ? (raw as AccountTabKey)
    : null;
}

export function parseAccountMockMode(
  params: ParamsReader,
): AccountMockMode | null {
  if (!isDevMockMode(params)) return null;
  const raw = params.get("mock");
  if (raw && (VALID_MOCK_MODES as readonly string[]).includes(raw)) {
    return raw as AccountMockMode;
  }
  return "home";
}

export function parseAccountMockFail(
  params: ParamsReader,
): AccountMockFailMode | null {
  if (!isDevMockMode(params)) return null;
  const raw = params.get("mockFail");
  if (raw === "save" || raw === "code" || raw === "pass") {
    return raw;
  }
  return null;
}

export function tabForAccountMock(mode: AccountMockMode): AccountTabKey {
  switch (mode) {
    case "home":
    case "email":
    case "code":
    case "emailOk":
      return "info";
    case "pass":
    case "passVal":
    case "passOk":
      return "password";
    case "google":
    case "googleOff":
      return "google";
    case "notif":
      return "notifications";
    case "lang":
      return "language";
    case "look":
      return "appearance";
    case "del":
    case "delAsk":
    case "delSent":
      return "delete";
  }
}

export type NotificationPreferencesDto =
  components["schemas"]["NotificationPreferencesDto"];

export function buildMockUserProfile(mode: AccountMockMode): UserProfile {
  const isGoogleLinked = mode === "google";
  return {
    id: "mock-merchant-user-id",
    full_name: "تاجر تجريبي",
    email: (mode === "emailOk"
      ? "new@example.com"
      : "merchant@example.com") as unknown as Record<string, never>,
    phone: "+970590000000" as unknown as Record<string, never>,
    avatar_url: null,
    platform_role: "MERCHANT",
    status: "ACTIVE",
    has_password: true,
    auth_providers: isGoogleLinked ? ["password", "google"] : ["password"],
    preferred_language: "ar",
    email_verified: true,
    created_at: new Date().toISOString(),
  };
}

export function buildMockNotificationPreferences(): NotificationPreferencesDto {
  return {
    push_enabled: true,
    email_enabled: false,
    types: {
      requests: true,
      alerts: true,
      reports: true,
      admin_decisions: true,
      opportunities: true,
      confirmation_reminders: true,
    },
    updated_at: new Date().toISOString(),
  };
}
