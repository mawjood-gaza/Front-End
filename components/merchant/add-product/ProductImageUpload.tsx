"use client";

import { useRef } from "react";
import { AuthAlert } from "@/components/auth/AuthAlert";
import {
  CheckCircleIcon,
  TrashIcon,
  UploadIcon,
} from "@/components/icons/MawjoodIcons";
import { ProductThumb } from "@/components/merchant/overview/ProductThumb";
import { Button } from "@/components/ui/Button";

export function ProductImageUpload({
  imageUrl,
  imageName,
  uploading,
  progress,
  uploadingFileName,
  error,
  fieldError,
  label = "صورة المنتج",
  dropzoneTitle = "اسحب صورة المنتج أو اختارها",
  dropzoneHint = "صورة واضحة بصيغة JPG أو PNG",
  onSelectFile,
  onRemove,
}: {
  imageUrl: string | null;
  imageName: string;
  uploading: boolean;
  progress: number;
  uploadingFileName: string;
  error: string;
  fieldError?: string;
  label?: string;
  dropzoneTitle?: string;
  dropzoneHint?: string;
  onSelectFile: (file: File) => void;
  onRemove: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const displayedError = error || fieldError || "";

  return (
    <div className="flex flex-col gap-2.5">
      <span className="text-start text-label text-text-primary">
        {label}
      </span>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,.jpg,.jpeg,.png"
        className="sr-only"
        disabled={uploading}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            onSelectFile(file);
          }
          e.target.value = "";
        }}
      />

      {displayedError && <AuthAlert variant="error" title={displayedError} />}

      {uploading ? (
        <div className="flex flex-col gap-2.5 rounded-md border border-border-default bg-surface-field p-4">
          <div className="flex items-center justify-between gap-2 text-body-sm">
            <span className="truncate text-text-primary">
              {uploadingFileName || "جاري رفع الصورة"}
            </span>
            <span className="shrink-0 text-text-secondary">
              جارٍ الرفع ({progress}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-elevated">
            <div
              className="h-full rounded-full bg-action-primary transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      ) : imageUrl ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border-default bg-surface-elevated/40 p-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <ProductThumb
              src={imageUrl}
              alt={imageName || "صورة المنتج"}
              size="sm"
            />
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate text-label text-text-primary">
                {imageName || "صورة المنتج"}
              </span>
              <span className="inline-flex items-center gap-1 text-caption text-status-available">
                <CheckCircleIcon className="size-3.5 shrink-0" />
                <span>اكتمل الرفع</span>
              </span>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={onRemove}
            className="h-10 gap-1.5 px-3 text-body-sm"
          >
            <TrashIcon className="size-4" />
            <span>إزالة</span>
          </Button>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
          }}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files?.[0];
            if (file) {
              onSelectFile(file);
            }
          }}
          className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed border-border-default bg-surface-field/40 px-4 py-7 text-center transition-colors hover:border-border-strong hover:bg-surface-elevated/30"
        >
          <span className="flex size-11 items-center justify-center rounded-md bg-surface-elevated text-text-primary">
            <UploadIcon className="size-5" />
          </span>
          <p className="text-label text-text-primary">{dropzoneTitle}</p>
          <p className="text-body-sm text-text-secondary">{dropzoneHint}</p>
        </div>
      )}
    </div>
  );
}
