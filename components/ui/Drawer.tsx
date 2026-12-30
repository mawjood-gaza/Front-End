"use client";

import { useId, useRef, type ReactNode } from "react";
import { XIcon } from "@/components/icons/MawjoodIcons";
import { useOverlayDialog } from "@/lib/hooks/useOverlayDialog";

export type DrawerProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  widthClassName?: string;
  className?: string;
};

export function Drawer({
  open,
  onClose,
  title,
  children,
  footer,
  widthClassName = "md:w-[400px] lg:w-[420px]",
  className = "",
}: DrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useOverlayDialog({
    isOpen: open,
    onClose,
    containerRef: drawerRef,
  });

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:block">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-background-overlay"
      />

      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`relative z-10 flex max-h-[90vh] w-full flex-col bg-surface-default shadow-xl outline-none max-md:rounded-t-xl md:fixed md:inset-y-0 md:end-0 md:max-h-none md:h-full md:border-s md:border-border-default ${widthClassName} ${className}`}
      >
        <div className="flex h-[18px] w-full shrink-0 items-center justify-center md:hidden">
          <span className="h-1 w-10 rounded-full bg-border-strong" />
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border-subtle px-5 py-3.5">
          <h2 id={titleId} className="min-w-0 flex-1 truncate text-h3 text-text-primary">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            title="إغلاق"
            className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border-default text-text-secondary transition-colors hover:bg-surface-elevated hover:text-text-primary"
          >
            <XIcon className="size-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {children}
        </div>

        {footer && (
          <div className="shrink-0 border-t border-border-subtle bg-surface-default px-5 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            {footer}
          </div>
        )}
      </aside>
    </div>
  );
}
