"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { AuthAlert } from "@/components/auth/AuthAlert";
import {
  DownIcon,
  FileIcon,
  TrashIcon,
  UploadIcon,
  XIcon,
} from "@/components/icons/MawjoodIcons";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import type { ImportStep } from "@/lib/merchant/importMock";

/** Mock mode continues as mock=home so each link shows its own screen. */
export function importHref(isMocked: boolean, step: ImportStep = "home"): string {
  const params = new URLSearchParams();
  if (step !== "home") params.set("step", step);
  if (isMocked) params.set("mock", "home");
  const query = params.toString();
  return `/merchant/import${query ? `?${query}` : ""}`;
}

export function importStatusHref(isMocked: boolean, id: string, review = false): string {
  return `/merchant/import/${encodeURIComponent(id)}${review ? "/review" : ""}${
    isMocked ? "?mock=home" : ""
  }`;
}

const LINK_BUTTON_BASE =
  "inline-flex h-12 shrink-0 items-center justify-center rounded-md px-4 text-button whitespace-nowrap transition-colors";

export function LinkButton({
  href,
  variant = "primary",
  className = "",
  children,
}: {
  href: string;
  variant?: "primary" | "outline";
  className?: string;
  children: ReactNode;
}) {
  const variantClass =
    variant === "primary"
      ? "bg-action-primary text-action-on-primary hover:bg-action-primary-hover active:bg-action-primary-pressed"
      : "border border-border-strong text-text-primary hover:bg-surface-elevated active:bg-action-secondary";
  return (
    <Link href={href} className={`${LINK_BUTTON_BASE} ${variantClass} ${className}`}>
      {children}
    </Link>
  );
}

export function ImportPage({
  backLabel,
  onBack,
  children,
}: {
  backLabel?: string;
  onBack?: () => void;
  children: ReactNode;
}) {
  return (
    <div className="flex w-full flex-col gap-4">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 self-start text-button text-text-link hover:underline"
        >
          <DownIcon className="size-4 -rotate-90" />
          <span>{backLabel}</span>
        </button>
      )}
      <div className="mx-auto flex w-full max-w-[880px] flex-col gap-4">{children}</div>
    </div>
  );
}

export function ImportCard({
  title,
  description,
  children,
}: {
  title?: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex w-full flex-col gap-4 rounded-md border border-border-subtle bg-surface-default p-4 md:p-6">
      {title && (
        <div className="flex flex-col gap-1 text-start">
          <h2 className="text-h2 text-text-primary">{title}</h2>
          {description && (
            <p className="text-body text-text-secondary">{description}</p>
          )}
        </div>
      )}
      {children}
    </section>
  );
}

/** Centered icon + title + actions: processing, ready and failed screens. */
export function ImportResultCard({
  icon,
  title,
  description,
  children,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <section className="flex min-h-[325px] w-full flex-col items-center justify-center gap-3 rounded-md border border-border-subtle bg-surface-default p-4 text-center md:p-6">
      <span className="flex size-14 shrink-0 items-center justify-center rounded-md bg-surface-product text-text-primary">
        {icon}
      </span>
      <h2 className="text-h2 text-text-primary">{title}</h2>
      {description && <p className="text-body text-text-secondary">{description}</p>}
      {children}
    </section>
  );
}

export function UploadZone({
  title,
  hint,
  accept,
  disabled = false,
  onSelect,
}: {
  title: string;
  hint: string;
  accept: string;
  disabled?: boolean;
  onSelect: (file: File) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onSelect(file);
        }}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setDragging(false);
          }
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files[0];
          if (file) onSelect(file);
        }}
        className={`flex w-full cursor-pointer flex-col items-center gap-2 rounded-md border border-dashed bg-surface-field px-6 py-8 text-center transition-colors disabled:cursor-not-allowed ${
          dragging
            ? "border-action-primary"
            : "border-border-strong hover:border-text-primary"
        }`}
      >
        <UploadIcon className="size-7 text-text-primary" />
        <span className="text-label-lg text-text-primary">{title}</span>
        <span className="text-body-sm text-text-secondary">{hint}</span>
      </button>
    </>
  );
}

export function FileChip({
  name,
  note,
  progress,
  isError = false,
  actionLabel,
  actionDisabled = false,
  onAction,
}: {
  name: string;
  note?: string;
  /** Shows the progress bar and an X instead of the trash icon. */
  progress?: number;
  isError?: boolean;
  actionLabel?: string;
  actionDisabled?: boolean;
  onAction?: () => void;
}) {
  const hasProgress = progress !== undefined;
  return (
    <div
      className={`flex w-full items-center gap-3 rounded-md border bg-surface-elevated py-3 ps-4 pe-3 ${
        isError ? "border-status-unavailable" : "border-border-default"
      }`}
    >
      <FileIcon className="size-6 shrink-0 text-text-primary" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 text-start">
        <p className="truncate text-label text-text-primary">
          <bdi>{name}</bdi>
        </p>
        {hasProgress && (
          <div
            role="progressbar"
            aria-label="تقدّم الرفع"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            className="h-1.5 w-full overflow-hidden rounded-full bg-surface-product"
          >
            <div
              className="h-full rounded-full bg-action-primary transition-[width] duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
        {note && (
          <p
            className={`text-body-sm ${
              isError ? "text-status-unavailable" : "text-text-secondary"
            }`}
          >
            {note}
          </p>
        )}
      </div>
      {onAction && actionLabel && (
        <IconButton
          variant="subtle"
          aria-label={actionLabel}
          disabled={actionDisabled}
          onClick={onAction}
          icon={
            hasProgress ? (
              <XIcon className="size-5 text-text-primary" />
            ) : (
              <TrashIcon className="size-5 text-text-primary" />
            )
          }
        />
      )}
    </div>
  );
}

/** exNet / viNet: the connection dropped during the upload. */
export function UploadInterruptedCard({
  fileName,
  progress,
  onResume,
  onCancel,
}: {
  fileName: string;
  progress: number;
  onResume: () => void;
  onCancel: () => void;
}) {
  // At 100% the file is already stored and only the last request failed.
  const isUploaded = progress >= 100;
  return (
    <ImportCard title="الرفع متوقف">
      <AuthAlert
        variant="warning"
        title={isUploaded ? "انقطع الاتصال بعد الرفع" : "انقطع الاتصال أثناء الرفع"}
        body={
          isUploaded
            ? "ملفك انرفع. كمّل لما يرجع الإنترنت."
            : "لما يرجع الإنترنت بنعيد رفع الملف من أوله. ما انضاف ولا منتج."
        }
      />
      <FileChip
        name={fileName}
        progress={progress}
        note={`وقف عند ${progress}%`}
        actionLabel="إلغاء الرفع"
        onAction={onCancel}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="outline" onClick={onCancel}>
          إلغاء الرفع
        </Button>
        <Button onClick={onResume}>متابعة الرفع</Button>
      </div>
    </ImportCard>
  );
}
