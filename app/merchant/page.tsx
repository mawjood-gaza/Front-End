import { Suspense } from "react";
import { MerchantOverview } from "@/components/merchant/overview/MerchantOverview";
import { Skeleton } from "@/components/ui/Skeleton";

function MerchantOverviewFallback() {
  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-9 w-56" />
          <Skeleton variant="text" className="w-72" />
        </div>
        <div className="flex gap-2.5">
          <Skeleton className="h-12 w-32" />
          <Skeleton className="h-12 w-36" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_328px]">
        <div className="flex flex-col gap-5">
          <Skeleton className="h-80 w-full rounded-md" />
          <Skeleton className="h-72 w-full rounded-md" />
        </div>
        <div className="flex flex-col gap-5">
          <Skeleton className="h-64 w-full rounded-md" />
          <Skeleton className="h-64 w-full rounded-md" />
        </div>
      </div>
    </div>
  );
}

export default function MerchantOverviewPage() {
  return (
    <Suspense fallback={<MerchantOverviewFallback />}>
      <MerchantOverview />
    </Suspense>
  );
}
