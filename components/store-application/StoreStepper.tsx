import { CheckIcon } from "@/components/icons/MawjoodIcons";
import { WIZARD_STEPS, type WizardStep } from "@/components/store-application/types";

export function StoreStepper({
  currentStep,
  onSelectStep,
  disabled = false,
}: {
  currentStep: WizardStep;
  onSelectStep: (step: WizardStep) => void;
  disabled?: boolean;
}) {
  const currentItem =
    WIZARD_STEPS.find((s) => s.step === currentStep) ?? WIZARD_STEPS[0];
  const progressPercent = (currentStep / WIZARD_STEPS.length) * 100;

  return (
    <nav aria-label="خطوات طلب المتجر" className="w-full">
      {/* Mobile compact stepper */}
      <div className="flex flex-col gap-2 md:hidden">
        <div className="flex items-center justify-between gap-2">
          <span className="text-label text-text-primary">
            {currentItem.label}
          </span>
          <span className="text-caption text-text-secondary">
            الخطوة {currentStep} من {WIZARD_STEPS.length}
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-border-default">
          <div
            className="h-full rounded-full bg-action-primary transition-all duration-200"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Desktop 4-step bar */}
      <div className="hidden grid-cols-4 gap-2 md:grid">
        {WIZARD_STEPS.map(({ step, label }) => {
          const isDone = step < currentStep;
          const isCurrent = step === currentStep;

          const barClass = isDone
            ? "bg-status-available"
            : isCurrent
              ? "bg-action-primary"
              : "bg-border-default";

          const content = (
            <>
              <span className={`h-1 w-full rounded-full ${barClass}`} />
              <span className="flex items-center gap-2 text-start text-label whitespace-nowrap">
                {isDone ? (
                  <>
                    <span className="inline-flex size-4 shrink-0 items-center justify-center text-status-available">
                      <CheckIcon className="size-4" />
                    </span>
                    <span className="text-text-primary">{label}</span>
                  </>
                ) : isCurrent ? (
                  <>
                    <span className="text-text-link">{step}</span>
                    <span className="text-text-primary">{label}</span>
                  </>
                ) : (
                  <>
                    <span className="text-text-secondary">{step}</span>
                    <span className="text-text-secondary">{label}</span>
                  </>
                )}
              </span>
            </>
          );

          if (isDone && !disabled) {
            return (
              <button
                key={step}
                type="button"
                onClick={() => onSelectStep(step)}
                className="flex cursor-pointer flex-col items-start gap-2 rounded-sm text-start transition-opacity hover:opacity-85"
              >
                {content}
              </button>
            );
          }

          return (
            <div
              key={step}
              aria-current={isCurrent ? "step" : undefined}
              className="flex flex-col items-start gap-2 text-start"
            >
              {content}
            </div>
          );
        })}
      </div>
    </nav>
  );
}
