import Link from "next/link";
import type { ComponentType, SVGProps } from "react";
import {
  BellIcon,
  CheckCircleIcon,
  ClockIcon,
  DownIcon,
  EyeOffIcon,
  InfoIcon,
  ReqIcon,
  StoreIcon,
  UploadIcon,
  XIcon,
} from "@/components/icons/MawjoodIcons";
import { formatArabicNotificationTime } from "@/lib/format/date";
import type { NotificationDto } from "@/lib/merchant/notifications";

const TYPE_ICONS: Partial<
  Record<NotificationDto["type"], ComponentType<SVGProps<SVGSVGElement>>>
> = {
  clarification_requested: InfoIcon,
  opportunity_new: ReqIcon,
  response_approved: CheckCircleIcon,
  response_rejected: XIcon,
  import_ready: UploadIcon,
  import_failed: UploadIcon,
  major_change_reviewed: ClockIcon,
  store_approved: StoreIcon,
  store_rejected: StoreIcon,
  store_suspended: StoreIcon,
  offer_hidden_by_admin: EyeOffIcon,
  confirmation_reminder: BellIcon,
};

export function NotificationRow({
  item,
  href,
  onOpen,
}: {
  item: NotificationDto;
  /** Null when the row opens no page: it is then a button. */
  href: string | null;
  onOpen: () => void;
}) {
  const Icon = TYPE_ICONS[item.type] ?? BellIcon;
  const className = `flex min-h-[75px] w-full cursor-pointer items-center gap-3 border-s-2 px-4 py-3 text-start transition-colors md:gap-4 md:px-5 ${
    item.is_read
      ? "border-s-transparent hover:bg-surface-elevated"
      : "border-s-action-primary bg-action-primary/15 hover:bg-action-primary/25"
  }`;

  const content = (
    <>
      {!item.is_read && (
        <span className="size-2 shrink-0 rounded-full bg-status-unavailable">
          <span className="sr-only">غير مقروء</span>
        </span>
      )}
      <span className="flex size-11 shrink-0 items-center justify-center rounded-sm bg-surface-product text-text-primary">
        <Icon className="size-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 md:flex-row md:items-center md:gap-4">
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-label-lg text-text-primary">
            <bdi>{item.title}</bdi>
          </span>
          <span className="text-body-sm text-text-secondary">
            <bdi>{item.body}</bdi>
          </span>
        </span>
        <span className="shrink-0 text-start text-body-sm text-text-secondary md:w-20">
          {formatArabicNotificationTime(item.created_at)}
        </span>
      </span>
      <DownIcon className="size-4 shrink-0 rotate-90 text-text-primary" />
    </>
  );

  return href ? (
    <Link href={href} onClick={onOpen} className={className}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={onOpen} className={className}>
      {content}
    </button>
  );
}
