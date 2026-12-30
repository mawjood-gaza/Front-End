"use client";

import { ClockSmallIcon } from "@/components/icons/MawjoodIcons";
import {
  DAYS_ORDER,
  type DayKey,
  type WorkingHoursMap,
} from "@/components/store-application/types";

export function WorkingHoursRows({
  hours,
  timeOptions,
  onToggleDay,
  onChangeTime,
  invalidDayKey = null,
  scrollable = false,
}: {
  hours: WorkingHoursMap;
  timeOptions: Array<{ value: string; label: string }>;
  onToggleDay: (dayKey: DayKey) => void;
  onChangeTime: (
    dayKey: DayKey,
    field: "open" | "close",
    value: string,
  ) => void;
  invalidDayKey?: DayKey | null;
  scrollable?: boolean;
}) {
  return (
    <div
      className={
        scrollable ? "max-h-[55vh] w-full overflow-y-auto" : "w-full"
      }
    >
      {DAYS_ORDER.map(({ key, label }) => {
        const day = hours[key];
        const isInvalid =
          invalidDayKey === key || (day.is_open && day.close <= day.open);

        return (
          <div
            key={key}
            className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle px-1 py-2.5 sm:px-3"
          >
            <div className="flex items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={day.is_open}
                aria-label={`حالة دوام يوم ${label}`}
                onClick={() => onToggleDay(key)}
                className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border px-1 transition-colors ${
                  day.is_open
                    ? "border-action-primary bg-action-primary"
                    : "border-border-default bg-surface-elevated"
                }`}
              >
                <span
                  className={`inline-block size-5 rounded-full transition-transform ${
                    day.is_open
                      ? "-translate-x-[18px] bg-action-on-primary"
                      : "translate-x-0 bg-text-secondary"
                  }`}
                />
              </button>
              <span className="text-label-lg text-text-primary">{label}</span>
            </div>

            {day.is_open ? (
              <div className="flex items-center gap-2">
                <div
                  className={`relative flex h-11 w-[112px] items-center rounded-sm bg-surface-field sm:w-[120px] ${
                    isInvalid
                      ? "border-2 border-status-unavailable"
                      : "border border-border-default"
                  }`}
                >
                  <select
                    aria-label={`وقت الفتح ليوم ${label}`}
                    value={day.open}
                    onChange={(e) => onChangeTime(key, "open", e.target.value)}
                    className="h-full w-full appearance-none bg-transparent ps-3 pe-8 text-start text-label text-text-field focus:outline-none"
                  >
                    {timeOptions.map((opt) => (
                      <option
                        key={opt.value}
                        value={opt.value}
                        className="bg-surface-default text-text-primary"
                      >
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <span className="pointer-events-none absolute end-2.5 inline-flex text-text-secondary">
                    <ClockSmallIcon className="size-4" />
                  </span>
                </div>

                <div
                  className={`relative flex h-11 w-[112px] items-center rounded-sm bg-surface-field sm:w-[120px] ${
                    isInvalid
                      ? "border-2 border-status-unavailable"
                      : "border border-border-default"
                  }`}
                >
                  <select
                    aria-label={`وقت الإغلاق ليوم ${label}`}
                    value={day.close}
                    onChange={(e) => onChangeTime(key, "close", e.target.value)}
                    className="h-full w-full appearance-none bg-transparent ps-3 pe-8 text-start text-label text-text-field focus:outline-none"
                  >
                    {timeOptions.map((opt) => (
                      <option
                        key={opt.value}
                        value={opt.value}
                        className="bg-surface-default text-text-primary"
                      >
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <span className="pointer-events-none absolute end-2.5 inline-flex text-text-secondary">
                    <ClockSmallIcon className="size-4" />
                  </span>
                </div>
              </div>
            ) : (
              <span className="text-label text-text-secondary">مغلق</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
