import Link from "next/link";
import type { ReactNode } from "react";
import {
  AlertIcon,
  SearchIcon,
  ShieldIcon,
  WifiOffIcon,
} from "@/components/icons/MawjoodIcons";
import { Button } from "@/components/ui/Button";

export type ErrorStatePreset =
  | "offline"
  | "404"
  | "403"
  | "500"
  | "session-expired";

export type ErrorStateProps = {
  preset?: ErrorStatePreset;
  icon?: ReactNode;
  title?: string;
  description?: ReactNode;
  actionLabel?: string;
  onRetry?: () => void;
  actionHref?: string;
  className?: string;
};

const ERROR_PRESETS: Record<
  ErrorStatePreset,
  {
    icon: ReactNode;
    title: string;
    description: string;
    actionLabel: string;
    defaultHref?: string;
  }
> = {
  offline: {
    icon: <WifiOffIcon className="size-6" />,
    title: "ما في اتصال بالإنترنت",
    description: "تأكد من الشبكة وحاول مرة ثانية.",
    actionLabel: "إعادة المحاولة",
  },
  "404": {
    icon: <SearchIcon className="size-6" />,
    title: "الصفحة غير موجودة",
    description: "الرابط الذي فتحته غير متاح أو تم نقله.",
    actionLabel: "العودة للرئيسية",
    defaultHref: "/",
  },
  "403": {
    icon: <ShieldIcon className="size-6" />,
    title: "لا تملك صلاحية الوصول",
    description: "هذا القسم غير متاح لحسابك الحالي.",
    actionLabel: "العودة للرئيسية",
    defaultHref: "/",
  },
  "500": {
    icon: <AlertIcon className="size-6" />,
    title: "صار خلل من عنّا",
    description: "جرّب بعد شوي.",
    actionLabel: "إعادة المحاولة",
  },
  "session-expired": {
    icon: <ShieldIcon className="size-6" />,
    title: "انتهت الجلسة",
    description: "يرجى تسجيل الدخول مرة أخرى للمتابعة.",
    actionLabel: "تسجيل الدخول",
    defaultHref: "/login",
  },
};

export function ErrorState({
  preset = "500",
  icon,
  title,
  description,
  actionLabel,
  onRetry,
  actionHref,
  className = "",
}: ErrorStateProps) {
  const defaults = ERROR_PRESETS[preset];
  const resolvedTitle = title ?? defaults.title;
  const resolvedDesc = description ?? defaults.description;
  const resolvedLabel = actionLabel ?? defaults.actionLabel;
  const resolvedHref = actionHref ?? (!onRetry ? defaults.defaultHref : undefined);

  return (
    <div
      role="alert"
      className={`flex w-full flex-col items-center justify-center gap-3 px-4 py-6 text-center ${className}`}
    >
      <div className="flex size-16 shrink-0 items-center justify-center rounded-lg bg-surface-product text-text-primary">
        {icon ?? defaults.icon}
      </div>

      <h2 className="text-section text-text-primary">{resolvedTitle}</h2>

      <p className="max-w-sm text-body text-text-secondary">{resolvedDesc}</p>

      {resolvedHref ? (
        <Link
          href={resolvedHref}
          className="inline-flex h-12 items-center justify-center rounded-md bg-action-primary px-4 text-button text-action-on-primary transition-colors hover:bg-action-primary-hover active:bg-action-primary-pressed"
        >
          {resolvedLabel}
        </Link>
      ) : (
        onRetry && (
          <Button variant="primary" onClick={onRetry}>
            {resolvedLabel}
          </Button>
        )
      )}
    </div>
  );
}
