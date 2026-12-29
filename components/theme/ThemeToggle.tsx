"use client";

import { MoonIcon, SunIcon } from "@/components/icons/MawjoodIcons";
import { useTheme } from "@/components/theme/ThemeProvider";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === "light";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isLight ? "التبديل إلى الوضع الداكن" : "التبديل إلى الوضع الفاتح"}
      title={isLight ? "الوضع الداكن" : "الوضع الفاتح"}
      className="inline-flex size-[44px] shrink-0 cursor-pointer items-center justify-center rounded-md border border-border-default bg-surface-default text-text-primary transition-colors hover:bg-background-secondary"
    >
      {isLight ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}
