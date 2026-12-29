"use client";

export async function logoutAndRedirect(
  navigate: (path: string) => void,
  clearCache?: () => void,
): Promise<void> {
  try {
    await fetch("/api/auth/logout", {
      method: "POST",
      headers: { Accept: "application/json" },
    });
  } catch {
    // Even if backend logout fails, local cookies are cleared or session ends
  } finally {
    clearCache?.();
    navigate("/login");
  }
}
