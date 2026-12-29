import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Spinner } from "@/components/ui/Spinner";

export type IconButtonVariant = "default" | "subtle" | "primary" | "destructive";

export type IconButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "aria-label"
> & {
  "aria-label": string;
  variant?: IconButtonVariant;
  loading?: boolean;
  icon: ReactNode;
};

const VARIANT_CLASSES: Record<IconButtonVariant, string> = {
  default:
    "border border-border-default bg-surface-default text-text-primary hover:bg-background-secondary disabled:border-border-subtle disabled:bg-action-disabled disabled:text-text-disabled",
  subtle:
    "bg-transparent text-text-secondary hover:bg-surface-elevated hover:text-text-primary disabled:text-text-disabled",
  primary:
    "bg-action-primary text-action-on-primary hover:bg-action-primary-hover active:bg-action-primary-pressed disabled:bg-action-disabled disabled:text-text-disabled",
  destructive:
    "bg-action-destructive text-action-on-destructive hover:opacity-90 disabled:bg-action-disabled disabled:text-text-disabled",
};

export function IconButton({
  variant = "default",
  loading = false,
  disabled = false,
  icon,
  type = "button",
  className = "",
  ...rest
}: IconButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={`inline-flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors disabled:pointer-events-none disabled:cursor-not-allowed md:size-[44px] ${VARIANT_CLASSES[variant]} ${className}`}
      {...rest}
    >
      {loading ? <Spinner size="md" /> : icon}
    </button>
  );
}
