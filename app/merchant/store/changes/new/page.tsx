import { Suspense } from "react";
import { StoreChangesFormView } from "@/components/merchant/store/StoreChangesFormView";
import { Skeleton } from "@/components/ui/Skeleton";

function StoreChangesFormFallback() {
  return (
    <div className="mx-auto flex w-full max-w-[880px] flex-col gap-4">
      <Skeleton className="h-6 w-32" />
      <Skeleton className="h-96 w-full rounded-md" />
    </div>
  );
}

export default function NewStoreMajorChangesPage() {
  return (
    <Suspense fallback={<StoreChangesFormFallback />}>
      <StoreChangesFormView />
    </Suspense>
  );
}
