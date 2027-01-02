export type ParamsReader = {
  get: (key: string) => string | null;
  has: (key: string) => boolean;
};

/**
 * Shared guard for dev-only mock modes. Always returns false in production.
 * Mock mode must never call the real backend or auth endpoints.
 */
export function isDevMockMode(params: ParamsReader): boolean {
  if (process.env.NODE_ENV === "production") return false;
  return params.has("mock") || params.has("mockState");
}

/**
 * Dev-only mock check when a screen requires an exact `?mock=<expected>` value.
 * Always returns false in production.
 */
export function isDevMockValue(raw: string | null, expected: string): boolean {
  if (process.env.NODE_ENV === "production") return false;
  return raw === expected;
}
