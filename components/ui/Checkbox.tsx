"use client";

import { useId, type InputHTMLAttributes } from "react";
import { CheckIcon } from "@/components/icons/MawjoodIcons";

export type CheckboxProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "size"
> & {
  label: string;
  description?: string;
};

export function Checkbox({
  label,
  description,
  checked,
  disabled = false,
  id,
  className = "",
  ...rest
}: CheckboxProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <label
      htmlFor={inputId}
      className={`inline-flex min-h-12 items-start gap-3 py-2 ${
        disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
      } ${className}`}
    >
      <span className="relative mt-0.5 inline-flex size-5 shrink-0 items-center justify-center">
        <input
          id={inputId}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          className="peer sr-only"
          {...rest}
        />
        <span
          aria-hidden="true"
          className="flex size-5 items-center justify-center rounded-sm border border-border-strong bg-surface-field text-action-on-primary transition-colors peer-checked:border-action-primary peer-checked:bg-action-primary peer-focus-visible:ring-2 peer-focus-visible:ring-border-focused peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background-primary [&>svg]:opacity-0 peer-checked:[&>svg]:opacity-100"
        >
          <CheckIcon className="size-3.5 transition-opacity" />
        </span>
      </span>

      <span className="flex flex-col text-start">
        <span className="text-label text-text-primary">{label}</span>
        {description && (
          <span className="text-body-sm text-text-secondary">{description}</span>
        )}
      </span>
    </label>
  );
}
