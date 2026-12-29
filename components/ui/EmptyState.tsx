import Link from "next/link";
import type { ReactNode } from "react";
import { HeartIcon, SearchIcon } from "@/components/icons/MawjoodIcons";
import { Button } from "@/components/ui/Button";

export type EmptyStatePreset = "empty" | "no-results";

export type EmptyStateProps = {
  preset?: EmptyStatePreset;
  icon?: ReactNode;
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionHref?: string;
  className?: string;
};

const PRESETS: Record<
  EmptyStatePreset,
  { icon: ReactNode; title: string; description: string; actionLabel: string }
> = {
  empty: {
    icon: <HeartIcon className="size-6" />,
    title: "لسه ما في بيانات",
    description: "ستظهر العناصر هنا فور إضافتها أو تحديثها.",
    actionLabel: "استكشف المنتجات",
  },
  "no-results": {
    icon: <SearchIcon className="size-6" />,
    title: "ما لقينا تطابق",
    description: "جرّب كلمة أبسط، أو غيّر خيارات التصفية.",
    actionLabel: "مسح البحث",
  },
};

export function EmptyState({
  preset = "empty",
  icon,
  title,
  description,
  actionLabel,
  onAction,
  actionHref,
  className = "",
}: EmptyStateProps) {
  const defaults = PRESETS[preset];
  const resolvedTitle = title ?? defaults.title;
  const resolvedDesc = description ?? defaults.description;
  const resolvedAction = actionLabel ?? defaults.actionLabel;

  return (
    <div
      className={`flex w-full flex-col items-center justify-center gap-3 px-4 py-6 text-center ${className}`}
    >
      <div className="flex size-16 shrink-0 items-center justify-center rounded-lg bg-surface-product text-text-primary">
        {icon ?? defaults.icon}
      </div>

      <h3 className="text-section text-text-primary">{resolvedTitle}</h3>

      <p className="max-w-sm text-body text-text-secondary">{resolvedDesc}</p>

      {actionHref ? (
        <Link
          href={actionHref}
          className="inline-flex h-12 items-center justify-center rounded-md bg-action-primary px-4 text-button text-action-on-primary transition-colors hover:bg-action-primary-hover active:bg-action-primary-pressed"
        >
          {resolvedAction}
        </Link>
      ) : (
        onAction && (
          <Button variant="primary" onClick={onAction}>
            {resolvedAction}
          </Button>
        )
      )}
    </div>
  );
}
