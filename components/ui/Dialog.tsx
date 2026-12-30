"use client";

import { useId, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { useOverlayDialog } from "@/lib/hooks/useOverlayDialog";

export type DialogProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  actions?: ReactNode;
  maxWidthClassName?: string;
  className?: string;
};

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  actions,
  maxWidthClassName = "md:max-w-[360px]",
  className = "",
}: DialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useOverlayDialog({
    isOpen: open,
    onClose,
    containerRef: dialogRef,
  });

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-4">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-background-overlay"
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={`relative z-10 flex w-full flex-col gap-4 bg-surface-default shadow-xl outline-none max-md:rounded-t-xl max-md:px-4 max-md:pt-[10px] max-md:pb-6 ${maxWidthClassName} md:rounded-lg md:p-6 ${className}`}
      >
        <div className="flex h-[6px] w-full shrink-0 items-center justify-center md:hidden">
          <span className="h-1 w-10 rounded-full bg-border-strong" />
        </div>

        <h2 id={titleId} className="w-full text-start text-h2 text-text-primary">
          {title}
        </h2>

        {description && (
          <p
            id={descriptionId}
            className="w-full text-start text-body text-text-secondary"
          >
            {description}
          </p>
        )}

        {children}

        {actions && (
          <div className="flex w-full flex-col gap-2 md:flex-row md:items-center">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}

export type ConfirmDialogProps = {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "default" | "destructive" | "alert";
  loading?: boolean;
};

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "تأكيد",
  cancelLabel = "رجوع",
  variant = "default",
  loading = false,
}: ConfirmDialogProps) {
  const isAlert = variant === "alert";
  const isDestructive = variant === "destructive";

  return (
    <Dialog
      open={open}
      onClose={loading ? () => {} : onClose}
      title={title}
      description={description}
      actions={
        isAlert ? (
          <Button variant="primary" fullWidth onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        ) : (
          <>
            <Button
              variant={isDestructive ? "destructive" : "primary"}
              className="flex-1"
              onClick={onConfirm}
              loading={loading}
            >
              {confirmLabel}
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              onClick={onClose}
              disabled={loading}
            >
              {cancelLabel}
            </Button>
          </>
        )
      }
    />
  );
}
