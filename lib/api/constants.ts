import type { components } from "@/lib/api/schema";

export type UserProfile = components["schemas"]["UserProfileDto"];
export type AuthTokensResponse = components["schemas"]["AuthTokensResponseDto"];
export type PlatformRole = UserProfile["platform_role"];

export const ACCESS_COOKIE = "mawjood_access_token";
export const REFRESH_COOKIE = "mawjood_refresh_token";
export const ROLE_COOKIE = "mawjood_role";
export const SESSION_EXPIRED_COOKIE = "mawjood_session_expired";
