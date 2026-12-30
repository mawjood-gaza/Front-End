import { Suspense } from "react";
import { StoreHoursView } from "@/components/merchant/store/StoreHoursView";
import { Skeleton } from "@/components/ui/Skeleton";

function StoreHoursFallback() {
  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-4">
      <Skeleton className="h-6 w-32" />
      <Skeleton className="h-96 w-full rounded-md" />
    </div>
  );
}

export default function MerchantStoreHoursPage() {
  return (
    <Suspense fallback={<StoreHoursFallback />}>
      <StoreHoursView />
    </Suspense>
  );
}
