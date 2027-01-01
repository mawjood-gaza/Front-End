"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import { importStatusHref } from "@/components/merchant/import/ImportParts";
import { ApiError } from "@/lib/api/client";
import {
  classifyApiError,
  type ImportFailure,
  type ImportType,
} from "@/lib/merchant/importHelpers";
import { uploadImportFile, type UploadResult } from "@/lib/merchant/importUpload";
import { createClientIdempotencyKey } from "@/lib/merchant/useAddProduct";
import { useCreateImport } from "@/lib/merchant/useImports";

/** file is null only for the fixed dev mock screens. */
export type PickedFile = { name: string; size: number; file: File | null };

/** A replacement file picked on an import's error page, for the Excel flow. */
let handedOffFile: File | null = null;

export function handOffFile(file: File) {
  handedOffFile = file;
}

export function takeHandedOffFile(): File | null {
  const file = handedOffFile;
  handedOffFile = null;
  return file;
}

/**
 * Upload + create, shared by the Excel and video flows.
 * Leaving the page aborts the upload and calls onReset: Next keeps hidden
 * pages mounted (Activity), so the finished flow must not reappear on return.
 */
export function useImportSubmit(
  type: ImportType,
  isMocked: boolean,
  onReset: () => void,
) {
  const router = useRouter();
  const createImport = useCreateImport(isMocked);
  const controllerRef = useRef<AbortController | null>(null);
  const idempotencyKeyRef = useRef("");
  const onResetRef = useRef(onReset);

  useEffect(() => {
    onResetRef.current = onReset;
  }, [onReset]);

  const abort = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
  }, []);

  useEffect(
    () => () => {
      if (!controllerRef.current) return;
      abort();
      onResetRef.current();
    },
    [abort],
  );

  async function upload(
    picked: PickedFile,
    onProgress: (percent: number) => void,
  ): Promise<UploadResult> {
    abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    idempotencyKeyRef.current = createClientIdempotencyKey();
    return uploadImportFile({
      file: picked.file,
      type,
      signal: controller.signal,
      onProgress,
      isMocked,
    });
  }

  /** Creates the import and opens its page. Returns the failure, if any. */
  async function create(
    fileName: string,
    fileUrl: string,
    durationSeconds?: number,
  ): Promise<ImportFailure | null> {
    const controller = controllerRef.current ?? new AbortController();
    controllerRef.current = controller;
    idempotencyKeyRef.current ||= createClientIdempotencyKey();
    try {
      const { id } = await createImport.mutateAsync({
        type,
        fileUrl,
        fileName,
        durationSeconds,
        idempotencyKey: idempotencyKeyRef.current,
      });
      // The user left or cancelled while waiting: do not pull them back.
      if (!controller.signal.aborted) router.push(importStatusHref(isMocked, id));
      return null;
    } catch (error) {
      if (controller.signal.aborted) return null;
      return error instanceof ApiError ? classifyApiError(error) : { reason: "fail" };
    }
  }

  return { upload, create, abort, isCreating: createImport.isPending };
}
