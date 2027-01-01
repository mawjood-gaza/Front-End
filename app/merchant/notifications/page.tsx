import { Suspense } from "react";
import { NotificationsView } from "@/components/merchant/notifications/NotificationsView";
import { Skeleton } from "@/components/ui/Skeleton";

export default function MerchantNotificationsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-80 w-full" />}>
      <NotificationsView />
    </Suspense>
  );
}
