import { Suspense } from "react";
import { StoreProfileView } from "@/components/merchant/store/StoreProfileView";
import { Skeleton } from "@/components/ui/Skeleton";

function StoreProfileFallback() {
  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex flex-col gap-5">
        <Skeleton className="h-48 w-full rounded-md" />
        <Skeleton className="h-72 w-full rounded-md" />
      </div>
      <div className="flex flex-col gap-5">
        <Skeleton className="h-72 w-full rounded-md" />
        <Skeleton className="h-36 w-full rounded-md" />
      </div>
    </div>
  );
}

export default function MerchantStorePage() {
  return (
    <Suspense fallback={<StoreProfileFallback />}>
      <StoreProfileView />
    </Suspense>
  );
}
