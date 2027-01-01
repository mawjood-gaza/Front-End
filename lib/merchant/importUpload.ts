import { ApiError, apiPost } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";
import {
  classifyApiError,
  IMPORT_FILE_RULES,
  validateImportFile,
  type ImportFailure,
  type ImportType,
} from "@/lib/merchant/importHelpers";
import { createClientIdempotencyKey } from "@/lib/merchant/useAddProduct";

type SignedUploadDto = components["schemas"]["SignedUploadResponseDto"];

/** No bytes moved for this long: treat the connection as lost. */
const UPLOAD_STALL_MS = 60_000;

export type UploadResult =
  | { kind: "ok"; url: string }
  | { kind: "aborted" }
  | { kind: "failed"; failure: ImportFailure };

function sendFile(
  signed: SignedUploadDto,
  file: File,
  signal: AbortSignal,
  onProgress: (percent: number) => void,
): Promise<UploadResult> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    let stallTimer = 0;

    const finish = (result: UploadResult) => {
      window.clearTimeout(stallTimer);
      window.removeEventListener("offline", onLost);
      signal.removeEventListener("abort", onAbort);
      resolve(result);
    };
    // finish() runs before xhr.abort(), so the first outcome is the one kept.
    const onLost = () => {
      finish({ kind: "failed", failure: { reason: "net" } });
      xhr.abort();
    };
    const onAbort = () => {
      finish({ kind: "aborted" });
      xhr.abort();
    };
    const restartStallTimer = () => {
      window.clearTimeout(stallTimer);
      stallTimer = window.setTimeout(onLost, UPLOAD_STALL_MS);
    };

    xhr.upload.onprogress = (event) => {
      restartStallTimer();
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      }
    };
    xhr.onerror = onLost;
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const body = JSON.parse(xhr.responseText) as { secure_url?: string };
          if (body.secure_url) {
            onProgress(100);
            finish({ kind: "ok", url: body.secure_url });
            return;
          }
        } catch {
          // Not JSON: reported as a failure below.
        }
      }
      finish({ kind: "failed", failure: { reason: "fail" } });
    };

    window.addEventListener("offline", onLost);
    signal.addEventListener("abort", onAbort);

    const form = new FormData();
    form.append("file", file);
    form.append("api_key", signed.api_key);
    form.append("timestamp", String(signed.timestamp));
    form.append("signature", signed.signature);
    form.append("folder", signed.folder);
    xhr.open("POST", signed.upload_url, true);
    restartStallTimer();
    xhr.send(form);
  });
}

async function simulateUpload(
  signal: AbortSignal,
  onProgress: (percent: number) => void,
): Promise<UploadResult> {
  for (let percent = 10; percent <= 100; percent += 10) {
    await new Promise((resolve) => window.setTimeout(resolve, 200));
    if (signal.aborted) return { kind: "aborted" };
    onProgress(percent);
  }
  return { kind: "ok", url: "mock://import" };
}

/** Signs, validates against the signed limits, then uploads. Never throws. */
export async function uploadImportFile({
  file,
  type,
  signal,
  onProgress,
  isMocked,
}: {
  file: File | null;
  type: ImportType;
  signal: AbortSignal;
  onProgress: (percent: number) => void;
  isMocked: boolean;
}): Promise<UploadResult> {
  if (isMocked) return simulateUpload(signal, onProgress);
  if (!file) return { kind: "failed", failure: { reason: "fail" } };

  try {
    const signed = await apiPost<SignedUploadDto>(
      "/media/sign-upload",
      {
        purpose: IMPORT_FILE_RULES[type].purpose,
      } satisfies components["schemas"]["SignUploadDto"],
      { headers: { "Idempotency-Key": createClientIdempotencyKey() } },
    );
    if (signal.aborted) return { kind: "aborted" };

    const invalid = validateImportFile(file, {
      formats: signed.allowed_formats ?? [],
      maxBytes: signed.max_bytes ?? 0,
    });
    if (invalid) return { kind: "failed", failure: invalid };

    // Backend without Cloudinary keys: nothing accepts the bytes, and
    // upload_url stands in for the file URL (same as the image uploads).
    if (signed.provider === "mock") {
      onProgress(100);
      return { kind: "ok", url: signed.upload_url };
    }

    return await sendFile(signed, file, signal, onProgress);
  } catch (error) {
    if (signal.aborted) return { kind: "aborted" };
    return {
      kind: "failed",
      failure: error instanceof ApiError ? classifyApiError(error) : { reason: "fail" },
    };
  }
}
