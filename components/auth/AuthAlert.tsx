import {
  AlertIcon,
  CheckCircleIcon,
  InfoIcon,
} from "@/components/icons/MawjoodIcons";

export type AuthAlertVariant = "error" | "info" | "success" | "warning";

export function AuthAlert({
  variant = "error",
  title,
  body,
  requestId,
}: {
  variant?: AuthAlertVariant;
  title: string;
  body?: string;
  /** Shown so support can find the failure in the server logs. */
  requestId?: string;
}) {
  const containerClass =
    variant === "info"
      ? "border-status-info/30 bg-status-info-surface"
      : variant === "success"
        ? "border-status-available/30 bg-status-available-surface"
        : variant === "warning"
          ? "border-status-outdated/30 bg-status-outdated-surface"
          : "border-status-unavailable/30 bg-status-unavailable-surface";

  const accentClass =
    variant === "info"
      ? "text-status-info"
      : variant === "success"
        ? "text-status-available"
        : variant === "warning"
          ? "text-status-outdated"
          : "text-status-unavailable";

  const icon =
    variant === "info" ? (
      <InfoIcon className="size-5" />
    ) : variant === "success" ? (
      <CheckCircleIcon className="size-5" />
    ) : (
      <AlertIcon className="size-5" />
    );

  return (
    <div
      role="alert"
      className={`flex w-full items-start gap-3 rounded-md border p-3.5 text-start ${containerClass}`}
    >
      <span className={`mt-0.5 inline-flex shrink-0 ${accentClass}`}>
        {icon}
      </span>

      <div className="min-w-0 flex-1">
        <p className={`text-label ${accentClass}`}>{title}</p>
        {body && (
          <p className="mt-0.5 text-body-sm text-text-primary">{body}</p>
        )}
        {requestId && (
          <p className="mt-1 text-caption text-text-secondary">
            رقم الطلب: <bdi>{requestId}</bdi>
          </p>
        )}
      </div>
    </div>
  );
}
