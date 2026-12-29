import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Spinner } from "@/components/ui/Spinner";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "text"
  | "destructive";

export type ButtonSize = "md" | "sm";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  iconStart?: ReactNode;
  iconEnd?: ReactNode;
  fullWidth?: boolean;
};

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-action-primary text-action-on-primary hover:bg-action-primary-hover active:bg-action-primary-pressed disabled:bg-action-disabled disabled:text-text-disabled",
  secondary:
    "bg-action-secondary text-text-primary hover:bg-border-default active:bg-border-default disabled:bg-action-disabled disabled:text-text-disabled",
  outline:
    "border border-border-strong bg-transparent text-text-primary hover:bg-surface-elevated active:bg-action-secondary disabled:border-border-subtle disabled:text-text-disabled disabled:bg-transparent",
  text: "bg-transparent text-text-link hover:bg-surface-elevated active:bg-action-secondary disabled:text-text-disabled disabled:bg-transparent",
  destructive:
    "bg-action-destructive text-action-on-destructive hover:opacity-90 active:opacity-85 disabled:bg-action-disabled disabled:text-text-disabled",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: "h-12 px-4",
  sm: "min-h-12 md:min-h-[44px] md:h-[44px] px-3.5",
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  iconStart,
  iconEnd,
  fullWidth = false,
  type = "button",
  className = "",
  children,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={`inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md text-button whitespace-nowrap transition-colors disabled:pointer-events-none disabled:cursor-not-allowed ${SIZE_CLASSES[size]} ${VARIANT_CLASSES[variant]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...rest}
    >
      {loading ? (
        <Spinner size="md" />
      ) : (
        iconStart && <span className="inline-flex shrink-0">{iconStart}</span>
      )}
      <span>{children}</span>
      {!loading && iconEnd && (
        <span className="inline-flex shrink-0">{iconEnd}</span>
      )}
    </button>
  );
}
