"use client";

import { useMemo } from "react";
import { Select } from "@/components/ui/Select";

const MONTH_OPTIONS = [
  { value: "01", label: "01" },
  { value: "02", label: "02" },
  { value: "03", label: "03" },
  { value: "04", label: "04" },
  { value: "05", label: "05" },
  { value: "06", label: "06" },
  { value: "07", label: "07" },
  { value: "08", label: "08" },
  { value: "09", label: "09" },
  { value: "10", label: "10" },
  { value: "11", label: "11" },
  { value: "12", label: "12" },
];

export function getCurrentGazaYearMonth(): { year: number; month: number } {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Gaza",
      year: "numeric",
      month: "numeric",
    }).formatToParts(new Date());
    const yearPart = Number(parts.find((p) => p.type === "year")?.value);
    const monthPart = Number(parts.find((p) => p.type === "month")?.value);
    if (Number.isFinite(yearPart) && Number.isFinite(monthPart)) {
      return { year: yearPart, month: monthPart };
    }
  } catch {
    // Fallback below
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

export function isExpiryBeforeCurrentMonth(
  monthStr: string,
  yearStr: string,
  current: { year: number; month: number },
): boolean {
  if (!monthStr || !yearStr) return false;
  const month = Number(monthStr);
  const year = Number(yearStr);
  if (!Number.isFinite(month) || !Number.isFinite(year)) return false;
  return year < current.year || (year === current.year && month < current.month);
}

export function buildIsoExpiryDate(
  month: string,
  year: string,
): string | undefined {
  if (!month || !year) return undefined;
  const m = Number(month);
  const y = Number(year);
  if (!Number.isFinite(m) || !Number.isFinite(y)) return undefined;
  const lastDay = new Date(y, m, 0).getDate();
  return `${year}-${month}-${String(lastDay).padStart(2, "0")}`;
}

export function parseIsoExpiryToMonthYear(iso: string | null | undefined): {
  month: string;
  year: string;
} {
  if (!iso || typeof iso !== "string") return { month: "", year: "" };
  const match = /^(\d{4})-(\d{2})/.exec(iso.trim());
  if (!match) return { month: "", year: "" };
  return { year: match[1], month: match[2] };
}

export function ExpiryMonthYearField({
  month,
  year,
  onChange,
  error,
  helperText = "بيساعد الزبون، ومش شرط للنشر",
  containerClassName = "",
}: {
  month: string;
  year: string;
  onChange: (next: { month: string; year: string; error: string }) => void;
  error?: string;
  helperText?: string;
  containerClassName?: string;
}) {
  const gazaNow = useMemo(() => getCurrentGazaYearMonth(), []);

  const yearOptions = useMemo(() => {
    const years: string[] = [];
    for (let idx = 0; idx < 8; idx += 1) {
      years.push(String(gazaNow.year + idx));
    }
    if (year && !years.includes(year)) {
      years.unshift(year);
    }
    return years.map((yr) => ({ value: yr, label: yr }));
  }, [gazaNow.year, year]);

  const monthOptions = useMemo(() => {
    const selectedYear = Number(year);
    return MONTH_OPTIONS.map((opt) => ({
      ...opt,
      disabled:
        Boolean(year) &&
        selectedYear === gazaNow.year &&
        Number(opt.value) < gazaNow.month,
    }));
  }, [year, gazaNow.year, gazaNow.month]);

  const livePastError = isExpiryBeforeCurrentMonth(month, year, gazaNow)
    ? "التاريخ لازم يكون بالمستقبل"
    : "";
  const resolvedError = error || livePastError;

  return (
    <div className={`flex flex-col gap-2 ${containerClassName}`}>
      <span className="text-start text-label text-text-primary">
        تاريخ الانتهاء (اختياري)
      </span>
      <div className="grid grid-cols-2 gap-3">
        <Select
          aria-label="شهر الانتهاء"
          placeholder="الشهر"
          value={month}
          options={monthOptions}
          onChange={(e) => {
            const nextMonth = e.target.value;
            const nextErr = isExpiryBeforeCurrentMonth(
              nextMonth,
              year,
              gazaNow,
            )
              ? "التاريخ لازم يكون بالمستقبل"
              : "";
            onChange({ month: nextMonth, year, error: nextErr });
          }}
        />
        <Select
          aria-label="سنة الانتهاء"
          placeholder="السنة"
          value={year}
          options={yearOptions}
          onChange={(e) => {
            const nextYear = e.target.value;
            const nextErr = isExpiryBeforeCurrentMonth(
              month,
              nextYear,
              gazaNow,
            )
              ? "التاريخ لازم يكون بالمستقبل"
              : "";
            onChange({ month, year: nextYear, error: nextErr });
          }}
        />
      </div>
      {resolvedError || helperText ? (
        <p
          className={`text-start text-body-sm ${
            resolvedError ? "text-status-unavailable" : "text-text-secondary"
          }`}
        >
          {resolvedError || helperText}
        </p>
      ) : null}
    </div>
  );
}
