import { useId, type SelectHTMLAttributes } from "react";
import { DownIcon } from "@/components/icons/MawjoodIcons";

export type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string;
  helperText?: string;
  error?: string;
  /** Yellow outline for a value that needs a second look. An error wins over it. */
  warning?: string;
  options: SelectOption[];
  placeholder?: string;
  containerClassName?: string;
};

export function Select({
  label,
  helperText,
  error,
  warning,
  required,
  disabled = false,
  options,
  placeholder,
  id,
  containerClassName = "",
  className = "",
  ...rest
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const feedbackId = `${selectId}-feedback`;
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
          htmlFor={selectId}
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
        className={`relative flex h-[56px] w-full items-center rounded-md transition-colors ${boxClasses}`}
      >
        <select
          id={selectId}
          required={required}
          disabled={disabled}
          aria-invalid={hasError || undefined}
          aria-describedby={showFeedback ? feedbackId : undefined}
          className={`h-full w-full appearance-none bg-transparent ps-4 pe-11 text-start text-input text-text-field focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 disabled:cursor-not-allowed disabled:text-text-disabled ${className}`}
          {...rest}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option
              key={opt.value}
              value={opt.value}
              disabled={opt.disabled}
              className="bg-surface-default text-text-primary"
            >
              {opt.label}
            </option>
          ))}
        </select>

        <span className="pointer-events-none absolute end-3.5 inline-flex items-center text-text-secondary">
          <DownIcon className="size-5" />
        </span>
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
