"use client";

import { useMemo, useState } from "react";
import { AuthAlert } from "@/components/auth/AuthAlert";
import { ClockSmallIcon } from "@/components/icons/MawjoodIcons";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import {
  buildTimeOptions,
  DAYS_ORDER,
  type DayKey,
  type WorkingHoursMap,
} from "@/components/store-application/types";

function HoursDialogContent({
  initialHours,
  onClose,
  onSave,
}: {
  initialHours: WorkingHoursMap;
  onClose: () => void;
  onSave: (hours: WorkingHoursMap) => void;
}) {
  const [draftHours, setDraftHours] = useState<WorkingHoursMap>(() =>
    structuredClone(initialHours),
  );
  const [validationError, setValidationError] = useState("");
  const timeOptions = useMemo(() => buildTimeOptions(), []);

  function toggleDay(dayKey: DayKey) {
    setValidationError("");
    setDraftHours((prev) => ({
      ...prev,
      [dayKey]: {
        ...prev[dayKey],
        is_open: !prev[dayKey].is_open,
      },
    }));
  }

  function updateDayTime(
    dayKey: DayKey,
    field: "open" | "close",
    value: string,
  ) {
    setValidationError("");
    setDraftHours((prev) => ({
      ...prev,
      [dayKey]: {
        ...prev[dayKey],
        [field]: value,
      },
    }));
  }

  function handleSave() {
    const hasOpenDay = DAYS_ORDER.some((d) => draftHours[d.key].is_open);
    if (!hasOpenDay) {
      setValidationError("اختار يوم واحد على الأقل يكون فيه المتجر مفتوح.");
      return;
    }

    const invalidDay = DAYS_ORDER.find(
      (d) =>
        draftHours[d.key].is_open &&
        draftHours[d.key].close <= draftHours[d.key].open,
    );
    if (invalidDay) {
      setValidationError(
        `في يوم ${invalidDay.label}، وقت الإغلاق لازم يكون بعد وقت الفتح.`,
      );
      return;
    }

    onSave(draftHours);
  }

  return (
    <>
      {validationError && (
        <AuthAlert variant="error" title={validationError} />
      )}

      <div className="max-h-[55vh] w-full overflow-y-auto">
        {DAYS_ORDER.map(({ key, label }) => {
          const day = draftHours[key];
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
                  onClick={() => toggleDay(key)}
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
                  <div className="relative flex h-11 w-[112px] items-center rounded-sm border border-border-default bg-surface-field sm:w-[120px]">
                    <select
                      aria-label={`وقت الفتح ليوم ${label}`}
                      value={day.open}
                      onChange={(e) =>
                        updateDayTime(key, "open", e.target.value)
                      }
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

                  <div className="relative flex h-11 w-[112px] items-center rounded-sm border border-border-default bg-surface-field sm:w-[120px]">
                    <select
                      aria-label={`وقت الإغلاق ليوم ${label}`}
                      value={day.close}
                      onChange={(e) =>
                        updateDayTime(key, "close", e.target.value)
                      }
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

      <div className="flex w-full items-center gap-2 pt-1">
        <Button variant="primary" className="flex-1" onClick={handleSave}>
          حفظ الدوام
        </Button>
        <Button variant="outline" className="flex-1" onClick={onClose}>
          إلغاء
        </Button>
      </div>
    </>
  );
}

export function HoursDialog({
  open,
  initialHours,
  onClose,
  onSave,
}: {
  open: boolean;
  initialHours: WorkingHoursMap;
  onClose: () => void;
  onSave: (hours: WorkingHoursMap) => void;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="أيام وساعات الدوام"
      description="بتوقيت غزة."
      maxWidthClassName="md:max-w-[640px]"
    >
      {open && (
        <HoursDialogContent
          initialHours={initialHours}
          onClose={onClose}
          onSave={onSave}
        />
      )}
    </Dialog>
  );
}
