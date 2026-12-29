"use client";

import { useEffect, useRef, type ClipboardEvent, type KeyboardEvent } from "react";

export type OtpInputProps = {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  length?: number;
  disabled?: boolean;
  error?: string;
  autoFocus?: boolean;
};

export function OtpInput({
  value,
  onChange,
  onComplete,
  length = 6,
  disabled = false,
  error,
  autoFocus = false,
}: OtpInputProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const hasError = Boolean(error && error.trim().length > 0);

  useEffect(() => {
    if (hasError && value === "" && !disabled) {
      inputRefs.current[0]?.focus();
    }
  }, [hasError, value, disabled]);

  const digits = Array.from({ length }, (_, idx) => value[idx] ?? "");

  function focusBox(index: number) {
    const clamped = Math.max(0, Math.min(length - 1, index));
    inputRefs.current[clamped]?.focus();
  }

  function updateValue(nextDigits: string[]) {
    const joined = nextDigits.join("").slice(0, length);
    onChange(joined);
    if (joined.length === length) {
      onComplete?.(joined);
    }
  }

  function handleChange(index: number, raw: string) {
    if (disabled) return;
    const cleaned = raw.replace(/\D/g, "");

    if (!cleaned) {
      const next = [...digits];
      next[index] = "";
      updateValue(next);
      return;
    }

    if (cleaned.length > 1) {
      const next = [...digits];
      for (let i = 0; i < cleaned.length && index + i < length; i++) {
        next[index + i] = cleaned[i];
      }
      updateValue(next);
      const targetIndex = Math.min(length - 1, index + cleaned.length);
      focusBox(targetIndex);
      return;
    }

    const next = [...digits];
    next[index] = cleaned;
    updateValue(next);
    if (index < length - 1) {
      focusBox(index + 1);
    }
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (disabled) return;

    if (event.key === "Backspace") {
      event.preventDefault();
      const next = [...digits];
      if (next[index]) {
        next[index] = "";
        updateValue(next);
      } else if (index > 0) {
        next[index - 1] = "";
        updateValue(next);
        focusBox(index - 1);
      }
      return;
    }

    if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      focusBox(index - 1);
    } else if (event.key === "ArrowRight" && index < length - 1) {
      event.preventDefault();
      focusBox(index + 1);
    }
  }

  function handlePaste(index: number, event: ClipboardEvent<HTMLInputElement>) {
    if (disabled) return;
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "");
    if (!pasted) return;
    event.preventDefault();

    const next = [...digits];
    const start = pasted.length >= length ? 0 : index;
    for (let i = 0; i < pasted.length && start + i < length; i++) {
      next[start + i] = pasted[i];
    }
    updateValue(next);
    const nextFocus = Math.min(length - 1, start + pasted.length);
    focusBox(nextFocus);
  }

  const boxClasses = disabled
    ? "bg-action-disabled border border-border-default text-text-disabled cursor-not-allowed"
    : hasError
      ? "bg-surface-field border-2 border-status-unavailable text-text-field"
      : "bg-surface-field border border-border-default text-text-field focus:border-2 focus:border-border-focused";

  return (
    <div className="flex w-full flex-col gap-2">
      <div
        dir="ltr"
        role="group"
        aria-label="رمز التحقق المكون من 6 أرقام"
        className="flex w-full items-center justify-center gap-1.5 sm:gap-2"
      >
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => {
              inputRefs.current[index] = el;
            }}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            autoFocus={autoFocus && index === 0}
            aria-label={`الرقم ${index + 1}`}
            aria-invalid={hasError || undefined}
            disabled={disabled}
            value={digit}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={(e) => handlePaste(index, e)}
            onFocus={(e) => e.currentTarget.select()}
            className={`h-[56px] w-11 rounded-md text-center text-h2 transition-colors focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 sm:w-12 ${boxClasses}`}
          />
        ))}
      </div>

      {hasError && (
        <p role="alert" className="text-start text-body-sm text-status-unavailable">
          {error}
        </p>
      )}
    </div>
  );
}
