"use client";

import { getApiErrorMessage } from "@/lib/api/errors";
import type { paths } from "@/lib/api/schema";
import { beginWakeTrack, setServiceUnavailable } from "@/lib/api/wakeStore";

/**
 * Browser -> Next route timeout, per call. Longer than the server -> backend
 * timeout (50s, lib/api/server.ts) and shorter than the route's 60s maxDuration,
 * so the server always answers first with a structured error.
 * One call can take request + refresh + one retry, each bounded by this value.
 */
export const CLIENT_TIMEOUT_MS = 58_000;

const AUTH_ERROR_HEADER = "x-auth-error";
const REQUEST_ID_HEADER = "x-request-id";
const REFRESH_LOCK_NAME = "mawjood-auth-refresh";
/** Timestamp of the last successful refresh in any tab. Not a secret. */
const LAST_REFRESH_KEY = "mawjood_auth_refreshed_at";
const AUTH_PAGES = ["/login", "/register", "/forgot-password", "/reset-password"];

export type ApiSchemaPaths = paths;

export type ApiMeta = {
  page: number;
  limit: number;
  total: number;
  has_next: boolean;
};

export type ApiListResponse<T> = {
  data: T[];
  meta: ApiMeta;
};

type SuccessEnvelope<T> = {
  success: true;
  data: T;
  meta?: ApiMeta;
  request_id?: string;
  timestamp?: string;
};

type ErrorEnvelope = {
  success: false;
  error_code?: string;
  message?: string;
  details?: unknown;
  request_id?: string;
  timestamp?: string;
};

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;
  requestId?: string;

  constructor({
    status,
    code,
    message,
    details,
    requestId,
  }: {
    status: number;
    code: string;
    message: string;
    details?: unknown;
    requestId?: string;
  }) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }
}

// ---------------------------------------------------------------------------
// Single-flight session refresh
// ---------------------------------------------------------------------------

export type RefreshOutcome = "ok" | "rejected" | "unavailable";

let refreshInFlight: Promise<RefreshOutcome> | null = null;
let lastRefreshLocal = 0;
let redirectingToLogin = false;

function readLastRefresh(): number {
  let shared = 0;
  try {
    shared = Number(window.localStorage.getItem(LAST_REFRESH_KEY)) || 0;
  } catch {
    // Storage blocked: fall back to this tab's value.
  }
  return Math.max(lastRefreshLocal, shared);
}

function writeLastRefresh(at: number) {
  lastRefreshLocal = at;
  try {
    window.localStorage.setItem(LAST_REFRESH_KEY, String(at));
  } catch {
    // Ignore storage errors.
  }
}

async function withRefreshLock<T>(fn: () => Promise<T>): Promise<T> {
  // Web Locks serialise refreshes across tabs of this origin.
  if (typeof navigator !== "undefined" && navigator.locks?.request) {
    return navigator.locks.request(REFRESH_LOCK_NAME, { mode: "exclusive" }, fn);
  }
  return fn();
}

async function callRefreshRoute(): Promise<RefreshOutcome> {
  const stopWakeTrack = beginWakeTrack();
  try {
    const res = await fetch("/api/auth/refresh", {
      method: "POST",
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(CLIENT_TIMEOUT_MS),
    });
    if (res.ok) {
      writeLastRefresh(Date.now());
      return "ok";
    }
    if (res.status === 401) return "rejected";
    return "unavailable";
  } catch {
    return "unavailable";
  } finally {
    stopWakeTrack();
  }
}

/**
 * Refreshes the session at most once at a time, across all tabs.
 * Every caller waiting on a 401 shares the same promise.
 *
 * @param failedRequestSentAt when the request that got 401 was sent. If a
 * refresh finished after that (in this or another tab), the cookies are
 * already new and no second refresh is made.
 */
export function refreshSession(failedRequestSentAt: number): Promise<RefreshOutcome> {
  if (readLastRefresh() > failedRequestSentAt) {
    return Promise.resolve("ok");
  }
  if (!refreshInFlight) {
    refreshInFlight = withRefreshLock(async () => {
      // Another tab may have refreshed while this one waited for the lock.
      if (readLastRefresh() > failedRequestSentAt) return "ok" as const;
      return callRefreshRoute();
    }).finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

export function isTokenExpiredResponse(res: Response): boolean {
  return (
    res.status === 401 && res.headers.get(AUTH_ERROR_HEADER) === "TOKEN_EXPIRED"
  );
}

function redirectToLogin() {
  if (redirectingToLogin) return;
  const { pathname, search } = window.location;
  if (AUTH_PAGES.includes(pathname)) return;
  redirectingToLogin = true;
  const url = new URL("/login", window.location.origin);
  url.searchParams.set("reason", "session_expired");
  url.searchParams.set("next", `${pathname}${search}`);
  // A full load is intended: it drops all cached queries and re-runs the
  // route guard with the cleared cookies. No router exists outside React here.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(`${url.pathname}${url.search}`);
}

function serviceUnavailableResponse(): Response {
  return new Response(
    JSON.stringify({
      success: false,
      error_code: "SERVICE_UNAVAILABLE",
      message: "الخدمة غير متاحة حالياً، حاول مرة أخرى",
    }),
    { status: 503, headers: { "Content-Type": "application/json" } },
  );
}

async function timedFetch(input: string, init: RequestInit): Promise<Response> {
  return fetch(input, {
    ...init,
    signal: AbortSignal.timeout(CLIENT_TIMEOUT_MS),
  });
}

/**
 * fetch() for our own /api routes. On 401 TOKEN_EXPIRED it waits for the
 * single-flight refresh, then retries the request once.
 * - refresh rejected: the server cleared the cookies; go to /login.
 * - refresh unavailable: cookies kept; banner asks the user to retry.
 * Request bodies must be reusable (string or FormData).
 * Timeouts and network errors are thrown as DOMException / TypeError.
 */
export async function authFetch(
  input: string,
  init: RequestInit = {},
  options: { redirectOnSessionEnd?: boolean } = {},
): Promise<Response> {
  const sentAt = Date.now();
  const first = await timedFetch(input, init);
  if (!isTokenExpiredResponse(first)) {
    if (first.ok) setServiceUnavailable(false);
    return first;
  }

  const outcome = await refreshSession(sentAt);

  if (outcome === "ok") {
    setServiceUnavailable(false);
    return timedFetch(input, init);
  }

  if (outcome === "rejected") {
    if (options.redirectOnSessionEnd !== false) redirectToLogin();
    return first;
  }

  setServiceUnavailable(true);
  return serviceUnavailableResponse();
}

// ---------------------------------------------------------------------------
// JSON API helpers (through /api/proxy)
// ---------------------------------------------------------------------------

type RequestOptions = Omit<RequestInit, "method" | "body"> & {
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
};

function buildProxyUrl(
  path: string,
  query?: RequestOptions["query"],
): string {
  const cleanPath = path.replace(/^\/+/, "");
  const url = new URL(`/api/proxy/${cleanPath}`, window.location.origin);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null) {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return `${url.pathname}${url.search}`;
}

export function toClientTransportError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (
    error instanceof DOMException &&
    (error.name === "TimeoutError" || error.name === "AbortError")
  ) {
    return new ApiError({
      status: 408,
      code: "REQUEST_TIMEOUT",
      message: getApiErrorMessage("REQUEST_TIMEOUT"),
    });
  }
  return new ApiError({
    status: 0,
    code: "NETWORK_ERROR",
    message: getApiErrorMessage("NETWORK_ERROR"),
  });
}

async function requestEnvelope<T>(
  method: "GET" | "POST" | "PATCH" | "DELETE",
  path: string,
  options: RequestOptions = {},
): Promise<SuccessEnvelope<T>> {
  // The caller's signal is replaced by the per-attempt timeout, as before.
  const { body, query, headers, signal: _signal, ...rest } = options;
  void _signal;
  const stopWakeTrack = beginWakeTrack();

  const requestHeaders = new Headers(headers);
  requestHeaders.set("Accept", "application/json");
  if (body !== undefined && !(body instanceof FormData)) {
    requestHeaders.set("Content-Type", "application/json");
  }

  try {
    const response = await authFetch(buildProxyUrl(path, query), {
      ...rest,
      method,
      headers: requestHeaders,
      body:
        body === undefined
          ? undefined
          : body instanceof FormData
            ? body
            : JSON.stringify(body),
    });

    const contentType = response.headers.get("content-type") ?? "";
    const parsed = contentType.includes("application/json")
      ? ((await response.json().catch(() => null)) as
          | SuccessEnvelope<T>
          | ErrorEnvelope
          | null)
      : null;

    if (!response.ok || !parsed || parsed.success === false) {
      const err = parsed && !parsed.success ? parsed : null;
      const code =
        err?.error_code ??
        (response.ok ? "BAD_UPSTREAM_RESPONSE" : "UNKNOWN_ERROR");
      throw new ApiError({
        status: response.status,
        code,
        message: getApiErrorMessage(code, err?.message),
        details: err?.details,
        requestId:
          err?.request_id ?? response.headers.get(REQUEST_ID_HEADER) ?? undefined,
      });
    }

    return parsed;
  } catch (error) {
    throw toClientTransportError(error);
  } finally {
    stopWakeTrack();
  }
}

export async function apiGet<T>(
  path: string,
  options?: RequestOptions,
): Promise<T> {
  const res = await requestEnvelope<T>("GET", path, options);
  return res.data;
}

export async function apiGetList<T>(
  path: string,
  options?: RequestOptions,
): Promise<ApiListResponse<T>> {
  const res = await requestEnvelope<T[]>("GET", path, options);
  return {
    data: res.data,
    meta: res.meta ?? {
      page: 1,
      limit: res.data.length,
      total: res.data.length,
      has_next: false,
    },
  };
}

/** The backend rejects a larger limit with 400 VALIDATION_ERROR. */
export const MAX_PAGE_LIMIT = 50;
const MAX_PAGES = 10;

/**
 * Fetches pages one after another until has_next is false, then merges them.
 * Stops at maxPages; meta.has_next stays true when more was left unread.
 * Rows with an id repeated because the list shifted meanwhile are dropped.
 */
export async function apiGetAllPages<T>(
  path: string,
  {
    query,
    limit = MAX_PAGE_LIMIT,
    maxPages = MAX_PAGES,
    signal,
  }: {
    query?: RequestOptions["query"];
    limit?: number;
    maxPages?: number;
    /** Checked between pages, so a list nobody is waiting for stops early. */
    signal?: AbortSignal;
  } = {},
): Promise<ApiListResponse<T>> {
  const pageLimit = Math.min(limit, MAX_PAGE_LIMIT);
  const items: T[] = [];
  const seenIds = new Set<unknown>();
  for (let page = 1; ; page += 1) {
    signal?.throwIfAborted();
    const res = await apiGetList<T>(path, {
      query: { ...query, page, limit: pageLimit },
    });
    for (const item of res.data) {
      const id = (item as { id?: unknown }).id;
      if (id !== undefined && seenIds.has(id)) continue;
      seenIds.add(id);
      items.push(item);
    }
    if (!res.meta.has_next || page >= maxPages) {
      return { data: items, meta: res.meta };
    }
  }
}

export async function apiPost<T>(
  path: string,
  body?: unknown,
  options?: Omit<RequestOptions, "body">,
): Promise<T> {
  const res = await requestEnvelope<T>("POST", path, { ...options, body });
  return res.data;
}

export async function apiPatch<T>(
  path: string,
  body?: unknown,
  options?: Omit<RequestOptions, "body">,
): Promise<T> {
  const res = await requestEnvelope<T>("PATCH", path, { ...options, body });
  return res.data;
}

export async function apiDelete<T = void>(
  path: string,
  options?: RequestOptions,
): Promise<T> {
  const res = await requestEnvelope<T>("DELETE", path, options);
  return res.data;
}
