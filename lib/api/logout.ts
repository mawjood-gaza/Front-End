"use client";

import {
  CLIENT_TIMEOUT_MS,
  isTokenExpiredResponse,
  refreshSession,
} from "@/lib/api/client";

export type LogoutOptions = {
  /** Sign out every device. Only pass true when the user chose it explicitly. */
  allDevices?: boolean;
  /** Dev mock mode: never contact /api/auth/logout. */
  isMocked?: boolean;
};

export type LogoutResult = {
  /** False when the backend could not confirm the logout (cookies are still cleared). */
  backendConfirmed: boolean;
};

async function postLogout(body: {
  all_devices?: boolean;
  local_only?: boolean;
}): Promise<Response> {
  return fetch("/api/auth/logout", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(CLIENT_TIMEOUT_MS),
  });
}

async function readConfirmed(res: Response): Promise<boolean> {
  if (!res.ok) return false;
  const json = (await res.json().catch(() => null)) as {
    backend_confirmed?: boolean;
  } | null;
  return json?.backend_confirmed === true;
}

async function logoutLocally(): Promise<LogoutResult> {
  try {
    await postLogout({ local_only: true });
  } catch {
    // Nothing more we can do from the browser.
  }
  return { backendConfirmed: false };
}

/**
 * Logs out this device (or every device when asked).
 * With an expired access token it refreshes first through the shared
 * single-flight refresh, then calls the backend logout. Cookies are cleared
 * in every case.
 */
export async function logout(options: LogoutOptions = {}): Promise<LogoutResult> {
  if (options.isMocked) {
    return { backendConfirmed: true };
  }

  const body = { all_devices: options.allDevices === true };

  try {
    const sentAt = Date.now();
    let res = await postLogout(body);

    if (isTokenExpiredResponse(res)) {
      const outcome = await refreshSession(sentAt);
      if (outcome === "rejected") {
        // The refresh route cleared the cookies; the backend already refused
        // this session, so there is nothing left to revoke.
        return { backendConfirmed: true };
      }
      if (outcome === "unavailable") {
        return logoutLocally();
      }
      res = await postLogout(body);
      if (isTokenExpiredResponse(res)) {
        return logoutLocally();
      }
    }

    return { backendConfirmed: await readConfirmed(res) };
  } catch {
    return logoutLocally();
  }
}

export async function logoutAndRedirect(
  navigate: (path: string) => void,
  clearCache?: () => void,
  options: LogoutOptions = {},
): Promise<void> {
  let result: LogoutResult = { backendConfirmed: false };
  try {
    result = await logout(options);
  } finally {
    clearCache?.();
    navigate(
      result.backendConfirmed ? "/login" : "/login?reason=logout_unconfirmed",
    );
  }
}
