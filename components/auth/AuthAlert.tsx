import { AlertIcon, InfoIcon } from "@/components/icons/MawjoodIcons";

export type AuthAlertVariant = "error" | "info";

export function AuthAlert({
  variant = "error",
  title,
  body,
}: {
  variant?: AuthAlertVariant;
  title: string;
  body?: string;
}) {
  const isInfo = variant === "info";

  return (
    <div
      role="alert"
      className={`flex w-full items-start gap-3 rounded-md border p-3.5 text-start ${
        isInfo
          ? "border-status-info/30 bg-status-info-surface"
          : "border-status-unavailable/30 bg-status-unavailable-surface"
      }`}
    >
      <span
        className={`mt-0.5 inline-flex shrink-0 ${
          isInfo ? "text-status-info" : "text-status-unavailable"
        }`}
      >
        {isInfo ? <InfoIcon className="size-5" /> : <AlertIcon className="size-5" />}
      </span>

      <div className="min-w-0 flex-1">
        <p
          className={`text-label ${
            isInfo ? "text-status-info" : "text-status-unavailable"
          }`}
        >
          {title}
        </p>
        {body && (
          <p className="mt-0.5 text-body-sm text-text-primary">{body}</p>
        )}
      </div>
    </div>
  );
}
