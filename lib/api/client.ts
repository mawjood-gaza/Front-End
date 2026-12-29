"use client";

import { getApiErrorMessage } from "@/lib/api/errors";
import type { paths } from "@/lib/api/schema";
import { beginWakeTrack } from "@/lib/api/wakeStore";

const CLIENT_TIMEOUT_MS = 60_000;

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
  details?: string[];
  request_id?: string;
  timestamp?: string;
};

export class ApiError extends Error {
  status: number;
  code: string;
  details?: string[];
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
    details?: string[];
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

async function requestEnvelope<T>(
  method: "GET" | "POST" | "PATCH" | "DELETE",
  path: string,
  options: RequestOptions = {},
): Promise<SuccessEnvelope<T>> {
  const { body, query, headers, ...rest } = options;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);
  const stopWakeTrack = beginWakeTrack();

  const requestHeaders = new Headers(headers);
  requestHeaders.set("Accept", "application/json");
  if (body !== undefined && !(body instanceof FormData)) {
    requestHeaders.set("Content-Type", "application/json");
  }

  try {
    const response = await fetch(buildProxyUrl(path, query), {
      ...rest,
      method,
      headers: requestHeaders,
      body:
        body === undefined
          ? undefined
          : body instanceof FormData
            ? body
            : JSON.stringify(body),
      signal: controller.signal,
    });

    const contentType = response.headers.get("content-type") ?? "";
    const parsed = contentType.includes("application/json")
      ? ((await response.json()) as SuccessEnvelope<T> | ErrorEnvelope)
      : null;

    if (!response.ok || !parsed || parsed.success === false) {
      const err = parsed && !parsed.success ? parsed : null;
      const code = err?.error_code ?? "UNKNOWN_ERROR";
      throw new ApiError({
        status: response.status,
        code,
        message: getApiErrorMessage(code, err?.message),
        details: err?.details,
        requestId: err?.request_id,
      });
    }

    return parsed;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError({
        status: 408,
        code: "REQUEST_TIMEOUT",
        message: "انتهت مهلة الاتصال بالخادم. يرجى المحاولة مرة أخرى.",
      });
    }
    throw new ApiError({
      status: 0,
      code: "NETWORK_ERROR",
      message: "تعذر الاتصال بالخادم. تأكد من اتصالك بالإنترنت.",
    });
  } finally {
    window.clearTimeout(timeout);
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
