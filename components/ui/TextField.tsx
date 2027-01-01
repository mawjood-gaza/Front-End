import { useId, type ComponentPropsWithRef, type ReactNode } from "react";

export type TextFieldProps = Omit<
  ComponentPropsWithRef<"input">,
  "size"
> & {
  label?: string;
  helperText?: string;
  error?: string;
  /** Yellow outline for a value that needs a second look. An error wins over it. */
  warning?: string;
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  containerClassName?: string;
};

export function TextField({
  label,
  helperText,
  error,
  warning,
  required,
  disabled = false,
  startIcon,
  endIcon,
  id,
  containerClassName = "",
  className = "",
  ...rest
}: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const feedbackId = `${inputId}-feedback`;
  const hasError = Boolean(error && error.trim().length > 0);
  const hasWarning = !hasError && Boolean(warning);
  const showFeedback = hasError || hasWarning || Boolean(helperText);

  const boxClasses = disabled
    ? "bg-action-disabled border border-border-default text-text-disabled cursor-not-allowed"
    : hasError
      ? "bg-surface-field border-2 border-status-unavailable"
      : hasWarning
        ? "bg-surface-field border-2 border-status-outdated"
        : "bg-surface-field border border-border-default focus-within:border-2 focus-within:border-border-focused";

  return (
    <div className={`flex w-full flex-col gap-2 ${containerClassName}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="text-start text-label text-text-primary"
        >
          {label}
          {required && (
            <span aria-hidden="true" className="ms-1 text-status-unavailable">
              *
            </span>
          )}
        </label>
      )}

      <div
        className={`flex h-[56px] w-full items-center gap-3 rounded-md px-4 transition-colors ${boxClasses}`}
      >
        {startIcon && (
          <span
            className={`inline-flex shrink-0 ${
              disabled ? "text-text-disabled" : "text-text-secondary"
            }`}
          >
            {startIcon}
          </span>
        )}

        <input
          id={inputId}
          required={required}
          disabled={disabled}
          aria-invalid={hasError || undefined}
          aria-describedby={showFeedback ? feedbackId : undefined}
          className={`min-w-0 flex-1 bg-transparent text-start text-input text-text-field placeholder:text-text-field-placeholder focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 disabled:cursor-not-allowed disabled:text-text-disabled ${className}`}
          {...rest}
        />

        {endIcon && (
          <span
            className={`inline-flex shrink-0 ${
              disabled ? "text-text-disabled" : "text-text-secondary"
            }`}
          >
            {endIcon}
          </span>
        )}
      </div>

      {showFeedback && (
        <p
          id={feedbackId}
          className={`text-start text-body-sm ${
            hasError
              ? "text-status-unavailable"
              : hasWarning
                ? "text-status-outdated"
                : "text-text-secondary"
          }`}
        >
          {hasError ? error : hasWarning ? warning : helperText}
        </p>
      )}
    </div>
  );
}
