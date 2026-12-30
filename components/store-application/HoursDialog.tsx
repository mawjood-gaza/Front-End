"use client";

import { useMemo, useState } from "react";
import { AuthAlert } from "@/components/auth/AuthAlert";
import {
  buildTimeOptions,
  DAYS_ORDER,
  type DayKey,
  type WorkingHoursMap,
} from "@/components/store-application/types";
import { WorkingHoursRows } from "@/components/store-application/WorkingHoursRows";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";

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

      <WorkingHoursRows
        hours={draftHours}
        timeOptions={timeOptions}
        onToggleDay={toggleDay}
        onChangeTime={updateDayTime}
        scrollable
      />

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
