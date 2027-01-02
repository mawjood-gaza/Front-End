"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { AuthAlert } from "@/components/auth/AuthAlert";
import { LinkButton, UploadZone } from "@/components/merchant/import/ImportParts";
import { ProductThumb } from "@/components/merchant/overview/ProductThumb";
import { Button } from "@/components/ui/Button";
import { LoadErrorState } from "@/components/ui/LoadErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/Toast";
import { getSaveErrorMessage, matchFieldErrors } from "@/lib/api/errors";
import {
  CLARIFICATION_BADGES,
  clarificationsListHref,
  validateClarificationReply,
  type Clarification,
} from "@/lib/merchant/notifications";
import {
  MOCK_REPLY,
  parseClarificationMock,
  type ClarificationMockMode,
} from "@/lib/merchant/notificationsMock";
import { useClarification, useSendClarification } from "@/lib/merchant/useNotifications";

function AnswerRow({
  label,
  positive = false,
  children,
}: {
  label: string;
  positive?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:justify-between sm:gap-6">
      <dt className="shrink-0 text-body text-text-secondary">{label}</dt>
      <dd
        className={`min-w-0 text-label wrap-break-word whitespace-pre-line ${
          positive ? "text-status-available" : "text-text-primary"
        }`}
      >
        {children}
      </dd>
    </div>
  );
}

function StateBanner({
  item,
  state,
}: {
  item: Clarification;
  state: Clarification["state"];
}) {
  if (state === "sent") {
    return (
      <AuthAlert
        variant="info"
        title="وصل ردّك للإدارة"
        body="عرضك بيضل على حالته الحالية لحد ما يخلصوا المراجعة."
      />
    );
  }
  if (state === "done") {
    return (
      <AuthAlert
        variant={item.isPositive ? "success" : "info"}
        title="انحل طلب التوضيح"
        body="ما في شي مطلوب منك."
      />
    );
  }
  if (state === "idle") {
    return (
      <AuthAlert
        variant="info"
        title="البلاغ عند الإدارة"
        body="ما في شي مطلوب منك هلأ."
      />
    );
  }
  return null;
}

function ClarificationContent({
  item,
  mock,
  listHref,
}: {
  item: Clarification;
  mock: ClarificationMockMode | null;
  listHref: string;
}) {
  const toast = useToast();
  const send = useSendClarification(item.id, mock);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [reply, setReply] = useState(
    mock === "fill" || mock === "load" || mock === "fail" ? MOCK_REPLY : "",
  );
  const [error, setError] = useState(
    mock === "val" ? validateClarificationReply("") : "",
  );
  const [failed, setFailed] = useState(mock === "fail");
  // Shown at once, and kept even if the server's status changes later.
  const [sentReply, setSentReply] = useState<string | null>(null);

  const isSending = send.isPending || mock === "load";
  const state = sentReply !== null && item.state !== "done" ? "sent" : item.state;
  const badge = CLARIFICATION_BADGES[state];
  const shownReply = sentReply ?? item.reply;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (isSending) return;
    const invalid = validateClarificationReply(reply);
    setError(invalid);
    if (invalid) {
      textareaRef.current?.focus();
      return;
    }
    const text = reply.trim();
    setFailed(false);
    send.mutate(text, {
      onSuccess: () => {
        setSentReply(text);
        toast.success("وصل ردّك للإدارة");
      },
      onError: (err) => {
        const { fields, hasUnmatched } = matchFieldErrors(err, ["clarification"]);
        if (fields.clarification) setError(fields.clarification);
        if (hasUnmatched) setFailed(true);
      },
    });
  }

  return (
    <>
      {state === "reply" && failed ? (
        <AuthAlert
          variant="error"
          title="ما انبعت ردّك"
          body={getSaveErrorMessage(send.error, "ردّك محفوظ، جرّب مرة ثانية.")}
          requestId={send.error?.requestId}
        />
      ) : (
        <StateBanner item={item} state={state} />
      )}

      <section className="flex w-full flex-col gap-4 rounded-md border border-border-subtle bg-surface-default p-4 md:p-6">
        <div className="flex flex-wrap items-center gap-3.5">
          <ProductThumb src={item.imageUrl} alt={item.productName} />
          <div className="flex min-w-0 flex-1 flex-col gap-1 text-start">
            <h2 className="text-h2 text-text-primary">
              <bdi>{item.productName}</bdi>
            </h2>
            {item.priceNis !== null && (
              <p className="text-body-sm text-text-secondary">
                عرضك الحالي: {item.priceNis} شيكل
              </p>
            )}
          </div>
          {badge && <StatusBadge variant={badge.variant} label={badge.label} />}
        </div>

        {state !== "idle" && (
          <div className="flex flex-col gap-1 rounded-sm bg-surface-field px-4 py-3.5 text-start">
            <p className="text-label text-text-secondary">طلب الإدارة</p>
            <p className="text-body wrap-break-word whitespace-pre-line text-text-primary">
              {item.adminNote ?? `${item.reasonText}.`}
            </p>
            <p className="text-body-sm text-text-secondary">
              المطلوب: {item.requiredText}
            </p>
          </div>
        )}

        {state === "reply" ? (
          <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <label
                htmlFor="clarification-reply"
                className="text-start text-label text-text-primary"
              >
                ردّك
              </label>
              <textarea
                ref={textareaRef}
                id="clarification-reply"
                rows={4}
                value={reply}
                readOnly={isSending}
                placeholder="اكتب رد قصير وواضح"
                aria-invalid={Boolean(error) || undefined}
                aria-describedby={error ? "clarification-reply-error" : undefined}
                onChange={(e) => {
                  setReply(e.target.value);
                  if (error) setError("");
                }}
                className={`w-full rounded-md bg-surface-field px-4 py-3 text-start text-input text-text-field placeholder:text-text-field-placeholder focus:outline-none ${
                  error
                    ? "border-2 border-status-unavailable"
                    : "border border-border-default focus:border-2 focus:border-border-focused"
                }`}
              />
              {error && (
                <p
                  id="clarification-reply-error"
                  role="alert"
                  className="text-start text-body-sm text-status-unavailable"
                >
                  {error}
                </p>
              )}
            </div>

            {/* The backend has no image field on a clarification yet. */}
            <div className="flex flex-col gap-2">
              <div className="opacity-60">
                <UploadZone
                  title="أرفق صورة إذا مطلوبة"
                  hint="صورة JPG أو PNG"
                  accept="image/jpeg,image/png"
                  disabled
                  onSelect={() => {}}
                />
              </div>
              <p className="text-start text-body-sm text-text-secondary">
                إرفاق الصور قريباً
              </p>
            </div>

            <Button type="submit" loading={isSending} className="self-end">
              {isSending ? "جارٍ الإرسال" : failed ? "إعادة الإرسال" : "إرسال الرد"}
            </Button>
          </form>
        ) : (
          <>
            {(shownReply || state === "done") && (
              <dl className="flex flex-col gap-3 text-start">
                {shownReply && <AnswerRow label="ردّك">{shownReply}</AnswerRow>}
                {state === "done" && item.decision && (
                  <AnswerRow label="قرار الإدارة" positive={item.isPositive}>
                    {item.decision}
                  </AnswerRow>
                )}
              </dl>
            )}
            <LinkButton href={listHref} variant="outline" className="self-end">
              رجوع للتوضيحات
            </LinkButton>
          </>
        )}
      </section>
    </>
  );
}

export function ClarificationView({ reportId }: { reportId: string }) {
  const mock = parseClarificationMock(useSearchParams());
  const { data, error, refetch } = useClarification(reportId, mock);
  const listHref = clarificationsListHref(mock !== null);

  return (
    <div className="flex w-full flex-col gap-4">
      <Link
        href={listHref}
        className="inline-flex min-h-11 items-center self-start text-button text-text-link hover:underline"
      >
        رجوع للتوضيحات
      </Link>
      <div className="mx-auto flex w-full max-w-[880px] flex-col gap-4">
        {data ? (
          <ClarificationContent
            key={mock ?? "live"}
            item={data}
            mock={mock}
            listHref={listHref}
          />
        ) : error ? (
          <LoadErrorState
            title="ما تحمّل طلب التوضيح"
            error={error}
            onRetry={() => void refetch()}
          />
        ) : (
          <Skeleton className="h-96 w-full" />
        )}
      </div>
    </div>
  );
}
