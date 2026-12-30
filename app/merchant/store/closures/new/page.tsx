import { Suspense } from "react";
import { StoreClosureNewView } from "@/components/merchant/store/StoreClosureNewView";
import { Skeleton } from "@/components/ui/Skeleton";

function StoreClosureFallback() {
  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-4">
      <Skeleton className="h-6 w-32" />
      <Skeleton className="h-80 w-full rounded-md" />
    </div>
  );
}

export default function NewStoreClosurePage() {
  return (
    <Suspense fallback={<StoreClosureFallback />}>
      <StoreClosureNewView />
    </Suspense>
  );
}
