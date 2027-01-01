"use client";

import { useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { BellIcon, InfoIcon } from "@/components/icons/MawjoodIcons";
import { LinkButton } from "@/components/merchant/import/ImportParts";
import { NotificationRow } from "@/components/merchant/notifications/NotificationRow";
import { ProductThumb } from "@/components/merchant/overview/ProductThumb";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadErrorState } from "@/components/ui/LoadErrorState";
import { Pagination } from "@/components/ui/Pagination";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TabStrip, type TabStripItem } from "@/components/ui/TabStrip";
import { useToast } from "@/components/ui/Toast";
import { formatArabicNotificationTime } from "@/lib/format/date";
import {
  CLARIFICATION_BADGES,
  clarificationHref,
  resolveNotificationTarget,
  type Clarification,
  type NotificationDto,
} from "@/lib/merchant/notifications";
import {
  parseNotificationsMock,
  recoverMockNetwork,
} from "@/lib/merchant/notificationsMock";
import {
  NOTIFICATIONS_PAGE_SIZE,
  refetchNotifications,
  useClarificationsList,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationsList,
  useUnreadNotificationsCount,
} from "@/lib/merchant/useNotifications";

const subscribeNever = () => () => {};

const TABS = ["all", "unread", "clarifications"] as const;
type Tab = (typeof TABS)[number];

const EMPTY_COPY: Record<Tab, { title: string; description: string }> = {
  all: {
    title: "ما في إشعارات",
    description: "بنعلمك بقرارات الإدارة والفرص الجديدة ومسودات الاستيراد.",
  },
  unread: {
    title: "ما في إشعارات غير مقروءة",
    description: "قرأت كل إشعاراتك.",
  },
  clarifications: {
    title: "ما في طلبات توضيح",
    description: "إذا الإدارة احتاجت توضيح منك بيظهر هون.",
  },
};

function ClarificationRow({ item, href }: { item: Clarification; href: string }) {
  const badge = CLARIFICATION_BADGES[item.state];
  return (
    <div className="flex w-full flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        <ProductThumb src={item.imageUrl} alt={item.productName} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-start">
          <p className="text-label-lg text-text-primary">
            <bdi>{item.productName}</bdi>
          </p>
          <p className="text-body-sm text-text-secondary">
            {item.reasonText}، وصل {formatArabicNotificationTime(item.requestedAt)}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-between gap-3.5">
        {badge && <StatusBadge variant={badge.variant} label={badge.label} />}
        <LinkButton
          href={href}
          variant={item.state === "reply" ? "primary" : "outline"}
        >
          {item.state === "reply" ? "الرد على الطلب" : "عرض"}
        </LinkButton>
      </div>
    </div>
  );
}

export function NotificationsView() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();

  const mock = parseNotificationsMock(searchParams);
  const isMocked = mock !== null;
  // ?mock=unread and ?mock=clarifications open their own tab.
  const requestedTab = searchParams.get("tab") ?? mock;
  const tab = TABS.find((t) => t === requestedTab) ?? "all";
  const rawPage = Number(searchParams.get("page"));
  const page = Number.isInteger(rawPage) && rawPage > 1 ? rawPage : 1;

  // The "all" list also gives its tab count while another tab is open.
  const allList = useNotificationsList({
    unreadOnly: false,
    page: tab === "all" ? page : 1,
    mock,
  });
  const unreadList = useNotificationsList({
    unreadOnly: true,
    page: tab === "unread" ? page : 1,
    mock,
    enabled: tab === "unread",
  });
  const clarifications = useClarificationsList(
    tab === "clarifications" ? page : 1,
    mock,
  );
  // The header may fill this shared count before this page hydrates, and the
  // first render must match the server's, which has no count.
  const isHydrated = useSyncExternalStore(subscribeNever, () => true, () => false);
  const cachedUnreadCount = useUnreadNotificationsCount();
  const unreadCount = isHydrated ? cachedUnreadCount : undefined;
  const markRead = useMarkNotificationRead(mock);
  const markAllRead = useMarkAllNotificationsRead(mock);

  const notifications = tab === "unread" ? unreadList : allList;
  const current = tab === "clarifications" ? clarifications : notifications;
  const itemsOnPage = current.data?.items.length ?? 0;
  const total = current.data?.total ?? 0;
  const hasUnread =
    (unreadCount ?? 0) > 0 ||
    Boolean(notifications.data?.items.some((item) => !item.is_read));

  function hrefFor(nextTab: Tab, nextPage: number): string {
    const params = new URLSearchParams(searchParams.toString());
    // Explicit in mock mode, where the mock may imply another tab.
    if (nextTab === "all" && !isMocked) params.delete("tab");
    else params.set("tab", nextTab);
    if (nextPage > 1) params.set("page", String(nextPage));
    else params.delete("page");
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  }

  // The last page can empty out, for example after its rows were read.
  const lastPage = Math.max(1, Math.ceil(total / NOTIFICATIONS_PAGE_SIZE));
  const isPastEnd =
    current.isSuccess && !current.isPlaceholderData && itemsOnPage === 0 && page > lastPage;
  const lastPageHref = hrefFor(tab, lastPage);
  useEffect(() => {
    if (isPastEnd) router.replace(lastPageHref, { scroll: false });
  }, [isPastEnd, lastPageHref, router]);

  function openNotification(item: NotificationDto) {
    if (!item.is_read) markRead.mutate(item.id);
    if (!item.target_available) toast.info("هاد العنصر ما عاد متاح");
  }

  function retry() {
    if (isMocked) recoverMockNetwork();
    void refetchNotifications(queryClient);
  }

  const tabs: TabStripItem<Tab>[] = [
    { key: "all", label: "الكل", count: allList.data?.total },
    { key: "unread", label: "غير مقروء", count: unreadCount },
    { key: "clarifications", label: "توضيحات", count: clarifications.data?.total },
  ];

  let content: ReactNode;
  if (!current.data) {
    content = current.error ? (
      <div className="py-10">
        <LoadErrorState
          title={
            tab === "clarifications"
              ? "ما تحمّلت طلبات التوضيح"
              : "ما تحمّلت الإشعارات"
          }
          error={current.error}
          onRetry={retry}
        />
      </div>
    ) : (
      <div role="status" aria-label="جارٍ التحميل" className="flex flex-col gap-4">
        {Array.from({ length: 7 }, (_, i) => (
          <Skeleton key={i} className="h-[75px] w-full" />
        ))}
      </div>
    );
  } else if (itemsOnPage === 0) {
    content = (
      <div className="py-10">
        <EmptyState
          icon={
            tab === "clarifications" ? (
              <InfoIcon className="size-6" />
            ) : (
              <BellIcon className="size-6" />
            )
          }
          {...EMPTY_COPY[tab]}
        />
      </div>
    );
  } else {
    content = (
      <>
        <div
          aria-busy={current.isPlaceholderData || undefined}
          className={`-mx-4 flex flex-col divide-y divide-border-subtle overflow-hidden border-y border-border-subtle bg-surface-default transition-opacity md:mx-0 md:rounded-md md:border-x ${
            current.isPlaceholderData ? "opacity-60" : ""
          }`}
        >
          {tab === "clarifications"
            ? clarifications.data?.items.map((item) => (
                <ClarificationRow
                  key={item.id}
                  item={item}
                  href={clarificationHref(item.id, isMocked)}
                />
              ))
            : notifications.data?.items.map((item) => (
                <NotificationRow
                  key={item.id}
                  item={item}
                  href={
                    item.target_available
                      ? resolveNotificationTarget(item, isMocked)
                      : null
                  }
                  onOpen={() => openNotification(item)}
                />
              ))}
        </div>
        <Pagination
          page={page}
          pageSize={NOTIFICATIONS_PAGE_SIZE}
          itemsOnPage={itemsOnPage}
          total={total}
          itemLabel={tab === "clarifications" ? "طلب" : "إشعار"}
          onChange={(next) => router.replace(hrefFor(tab, next))}
        />
      </>
    );
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        <div className="min-w-0 flex-1">
          <TabStrip
            tabs={tabs}
            active={tab}
            ariaLabel="تصنيف الإشعارات"
            onChange={(next) => router.replace(hrefFor(next, 1), { scroll: false })}
          />
        </div>
        <Button
          variant="text"
          size="sm"
          className="self-end sm:self-auto"
          disabled={!hasUnread || markAllRead.isPending}
          onClick={() =>
            markAllRead.mutate(undefined, {
              onError: () => toast.error("ما زبط التعليم كمقروء، جرّب مرة ثانية"),
            })
          }
        >
          تعليم الكل كمقروء
        </Button>
      </div>
      {content}
    </div>
  );
}
