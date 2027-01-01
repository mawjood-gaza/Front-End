import { ErrorState } from "@/components/ui/ErrorState";
import { ApiError } from "@/lib/api/client";

const CONNECTION_CODES = ["NETWORK_ERROR", "REQUEST_TIMEOUT", "UPSTREAM_TIMEOUT"];

type LoadErrorKind = "connection" | "request" | "service";

const MESSAGES: Record<LoadErrorKind, string> = {
  connection: "افحص اتصالك وحاول مرة ثانية.",
  request: "صار خطأ بالطلب.",
  service: "الخدمة غير متاحة حالياً.",
};

function classifyLoadError(error: unknown): LoadErrorKind {
  if (!(error instanceof ApiError)) return "service";
  if (
    CONNECTION_CODES.includes(error.code) ||
    error.status === 408 ||
    error.status === 504
  ) {
    return "connection";
  }
  return error.status >= 400 && error.status < 500 ? "request" : "service";
}

/** ErrorState for a list that failed to load, worded by what actually failed. */
export function LoadErrorState({
  title,
  error,
  onRetry,
}: {
  title: string;
  error: unknown;
  onRetry: () => void;
}) {
  const kind = classifyLoadError(error);
  const requestId =
    kind === "request" && error instanceof ApiError ? error.requestId : undefined;

  return (
    <ErrorState
      title={title}
      description={
        <>
          {MESSAGES[kind]}
          {requestId && (
            <span className="mt-1 block text-body-sm">
              رقم الطلب: <bdi className="break-all select-all">{requestId}</bdi>
            </span>
          )}
        </>
      }
      actionLabel="إعادة المحاولة"
      onRetry={onRetry}
    />
  );
}
