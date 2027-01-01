"use client";

import { useEffect, useRef } from "react";
import { CheckIcon } from "@/components/icons/MawjoodIcons";

/** Label-less checkbox for selecting table rows and cards. */
export function SelectionCheckbox({
  checked,
  indeterminate = false,
  disabled = false,
  ariaLabel,
  onChange,
}: {
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  ariaLabel: string;
  onChange: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  const boxClass = disabled
    ? "border-border-strong bg-action-disabled opacity-60"
    : checked || indeterminate
      ? "border-action-primary bg-action-primary text-action-on-primary"
      : "border-border-strong bg-surface-field text-action-on-primary";

  return (
    <label
      className={`inline-flex size-10 items-center justify-center rounded-sm ${
        disabled ? "cursor-not-allowed" : "cursor-pointer"
      }`}
    >
      <input
        ref={inputRef}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        aria-label={ariaLabel}
        onChange={onChange}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className={`flex size-5 items-center justify-center rounded-sm border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-border-focused peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background-primary ${boxClass}`}
      >
        {indeterminate ? (
          <span className="h-0.5 w-2.5 rounded-full bg-current" />
        ) : (
          checked && <CheckIcon className="size-3.5" />
        )}
      </span>
    </label>
  );
}
