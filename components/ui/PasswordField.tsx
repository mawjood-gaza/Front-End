"use client";

import { useState } from "react";
import { EyeIcon, EyeOffIcon } from "@/components/icons/MawjoodIcons";
import { TextField, type TextFieldProps } from "@/components/ui/TextField";

export type PasswordFieldProps = Omit<TextFieldProps, "type" | "endIcon">;

export function PasswordField({ disabled, ...rest }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <TextField
      {...rest}
      disabled={disabled}
      type={visible ? "text" : "password"}
      endIcon={
        <button
          type="button"
          disabled={disabled}
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
          title={visible ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
          className="inline-flex size-10 cursor-pointer items-center justify-center rounded-sm text-text-secondary transition-colors hover:text-text-primary disabled:cursor-not-allowed disabled:text-text-disabled"
        >
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      }
    />
  );
}
