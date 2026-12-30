import { CheckIcon, LoaderIcon } from "@/components/icons/MawjoodIcons";

export type TimelineStepItem = {
  title: string;
  note?: string;
  state: "done" | "current" | "upcoming";
};

export function StoreStatusTimeline({
  steps,
}: {
  steps: TimelineStepItem[];
}) {
  return (
    <div className="flex w-full flex-col">
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        const isDone = step.state === "done";
        const isCurrent = step.state === "current";

        return (
          <div
            key={`${step.title}-${index}`}
            className="flex min-h-[56px] w-full items-stretch gap-3"
          >
            <div className="flex flex-col items-center self-stretch">
              <div
                className={`flex size-6 shrink-0 items-center justify-center rounded-full ${
                  isDone
                    ? "bg-status-available text-action-on-primary"
                    : isCurrent
                      ? "bg-action-primary text-action-on-primary"
                      : "bg-surface-product"
                }`}
              >
                {isDone && <CheckIcon className="size-3.5" />}
                {isCurrent && (
                  <LoaderIcon className="size-3.5 animate-spin motion-reduce:animate-none" />
                )}
              </div>

              {!isLast && (
                <div
                  className={`min-h-[24px] w-0.5 flex-1 ${
                    isDone ? "bg-status-available" : "bg-border-default"
                  }`}
                />
              )}
            </div>

            <div className="flex min-w-0 flex-1 flex-col gap-0.5 pb-4 text-start">
              <p
                className={
                  isCurrent
                    ? "text-label-lg text-text-primary"
                    : isDone
                      ? "text-body text-text-primary"
                      : "text-body text-text-secondary"
                }
              >
                {step.title}
              </p>
              {step.note && (
                <p className="text-body-sm text-text-secondary">{step.note}</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
