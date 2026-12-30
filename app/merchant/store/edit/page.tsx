import { Suspense } from "react";
import { StoreEditView } from "@/components/merchant/store/StoreEditView";
import { Skeleton } from "@/components/ui/Skeleton";

function StoreEditFallback() {
  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-4">
      <Skeleton className="h-6 w-32" />
      <Skeleton className="h-96 w-full rounded-md" />
    </div>
  );
}

export default function MerchantStoreEditPage() {
  return (
    <Suspense fallback={<StoreEditFallback />}>
      <StoreEditView />
    </Suspense>
  );
}
