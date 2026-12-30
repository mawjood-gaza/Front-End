import { Suspense } from "react";
import { StoreChangesStatusView } from "@/components/merchant/store/StoreChangesStatusView";
import { Skeleton } from "@/components/ui/Skeleton";

function StoreChangesStatusFallback() {
  return (
    <div className="mx-auto flex w-full max-w-[880px] flex-col gap-4">
      <Skeleton className="h-6 w-32" />
      <Skeleton className="h-20 w-full rounded-md" />
      <Skeleton className="h-64 w-full rounded-md" />
    </div>
  );
}

export default function StoreMajorChangesStatusPage() {
  return (
    <Suspense fallback={<StoreChangesStatusFallback />}>
      <StoreChangesStatusView />
    </Suspense>
  );
}
