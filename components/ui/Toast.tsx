"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  AlertIcon,
  CheckCircleIcon,
  InfoIcon,
  XIcon,
} from "@/components/icons/MawjoodIcons";
import { Spinner } from "@/components/ui/Spinner";

export type ToastVariant = "success" | "error" | "info" | "loading";

export type ToastItem = {
  id: string;
  message: string;
  variant: ToastVariant;
  durationMs: number;
};

type ToastContextValue = {
  toasts: ToastItem[];
  show: (message: string, variant?: ToastVariant, durationMs?: number) => string;
  success: (message: string, durationMs?: number) => string;
  error: (message: string, durationMs?: number) => string;
  info: (message: string, durationMs?: number) => string;
  loading: (message: string) => string;
  dismiss: (id: string) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

const VARIANT_ICONS: Record<ToastVariant, ReactNode> = {
  success: <CheckCircleIcon className="size-5 text-status-available" />,
  error: <AlertIcon className="size-5 text-status-unavailable" />,
  info: <InfoIcon className="size-5 text-status-info" />,
  loading: <Spinner size="md" className="text-text-primary" />,
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());
  const counterRef = useRef(0);

  const dismiss = useCallback((id: string) => {
    const existingTimer = timersRef.current.get(id);
    if (existingTimer) {
      window.clearTimeout(existingTimer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const show = useCallback(
    (
      message: string,
      variant: ToastVariant = "info",
      durationMs = variant === "loading" ? 0 : 4000,
    ) => {
      counterRef.current += 1;
      const id = `toast-${counterRef.current}`;

      setToasts((prev) => [...prev.slice(-3), { id, message, variant, durationMs }]);

      if (durationMs > 0) {
        const timer = window.setTimeout(() => {
          dismiss(id);
        }, durationMs);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    [dismiss],
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({
      toasts,
      show,
      success: (msg, ms) => show(msg, "success", ms),
      error: (msg, ms) => show(msg, "error", ms),
      info: (msg, ms) => show(msg, "info", ms),
      loading: (msg) => show(msg, "loading", 0),
      dismiss,
    }),
    [toasts, show, dismiss],
  );

  return (
    <ToastContext.Provider value={value}>{children}</ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}

export function Toaster({
  hasBottomNav = false,
}: {
  hasBottomNav?: boolean;
}) {
  const { toasts, dismiss } = useToast();

  if (toasts.length === 0) return null;

  const mobileBottomClass = hasBottomNav
    ? "bottom-[calc(84px+env(safe-area-inset-bottom))]"
    : "bottom-[calc(16px+env(safe-area-inset-bottom))]";

  return (
    <div
      aria-live="polite"
      aria-label="إشعارات النظام"
      className={`pointer-events-none fixed inset-x-4 z-40 flex flex-col gap-2 md:inset-x-auto md:bottom-6 md:end-6 md:w-full md:max-w-md ${mobileBottomClass}`}
    >
      {toasts.map((item) => (
        <div
          key={item.id}
          role={item.variant === "error" ? "alert" : "status"}
          className="pointer-events-auto flex min-h-[52px] w-full items-center gap-3 rounded-md border border-border-strong bg-surface-elevated px-4 py-3 shadow-lg"
        >
          <span className="inline-flex shrink-0">
            {VARIANT_ICONS[item.variant]}
          </span>
          <p className="min-w-0 flex-1 text-start text-label text-text-primary">
            {item.message}
          </p>
          <button
            type="button"
            onClick={() => dismiss(item.id)}
            aria-label="إغلاق التنبيه"
            className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-sm text-text-secondary transition-colors hover:bg-surface-default hover:text-text-primary"
          >
            <XIcon />
          </button>
        </div>
      ))}
    </div>
  );
}
