"use client";

import { CheckIcon } from "@/components/icons/MawjoodIcons";

export type ProductWizardStepNumber = 1 | 2 | 3;

const PRODUCT_WIZARD_STEPS: readonly {
  id: ProductWizardStepNumber;
  label: string;
}[] = [
  { id: 1, label: "المنتج" },
  { id: 2, label: "السعر والتوفر" },
  { id: 3, label: "المراجعة" },
];

export function ProductWizardStepper({
  currentStep,
  maxReachableStep,
  onStepClick,
}: {
  currentStep: ProductWizardStepNumber;
  maxReachableStep: ProductWizardStepNumber;
  onStepClick?: (step: ProductWizardStepNumber) => void;
}) {
  const currentMeta =
    PRODUCT_WIZARD_STEPS.find((s) => s.id === currentStep) ??
    PRODUCT_WIZARD_STEPS[0];
  const progressPercent = (currentStep / PRODUCT_WIZARD_STEPS.length) * 100;

  return (
    <nav aria-label="خطوات إضافة المنتج" className="w-full">
      {/* Mobile (<768px): compact progress bar */}
      <div className="flex flex-col gap-2 md:hidden">
        <div className="flex items-center justify-between gap-2">
          <span className="text-caption text-text-secondary">
            الخطوة {currentStep} من 3
          </span>
          <span className="text-label text-text-primary">
            {currentMeta.label}
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-border-default">
          <div
            className="h-full rounded-full bg-action-primary transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Desktop / Tablet (>=768px): 3-step segmented bar */}
      <ol className="hidden grid-cols-3 gap-3 md:grid">
        {PRODUCT_WIZARD_STEPS.map((step) => {
          const isCurrent = step.id === currentStep;
          const isDone =
            step.id < currentStep ||
            (step.id <= maxReachableStep && !isCurrent && step.id < currentStep);
          const isClickable = Boolean(onStepClick) && isDone;

          return (
            <li key={step.id} className="min-w-0">
              <button
                type="button"
                disabled={!isClickable}
                onClick={() => {
                  if (isClickable) onStepClick?.(step.id);
                }}
                aria-current={isCurrent ? "step" : undefined}
                className={`group flex w-full flex-col gap-2 text-start transition-opacity ${
                  isClickable ? "cursor-pointer hover:opacity-90" : "cursor-default"
                }`}
              >
                <span
                  className={`h-1 w-full rounded-full transition-colors ${
                    isCurrent
                      ? "bg-action-primary"
                      : isDone
                        ? "bg-status-available"
                        : "bg-border-default"
                  }`}
                />
                <span className="flex items-center gap-1.5 text-label">
                  {isDone ? (
                    <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-status-available-surface text-status-available">
                      <CheckIcon className="size-3.5" />
                    </span>
                  ) : (
                    <span
                      className={`inline-flex size-5 shrink-0 items-center justify-center rounded-full text-caption ${
                        isCurrent
                          ? "bg-action-primary text-action-on-primary"
                          : "bg-surface-elevated text-text-secondary"
                      }`}
                    >
                      {step.id}
                    </span>
                  )}
                  <span
                    className={`truncate ${
                      isCurrent || isDone
                        ? "text-text-primary"
                        : "text-text-secondary"
                    }`}
                  >
                    {step.label}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
