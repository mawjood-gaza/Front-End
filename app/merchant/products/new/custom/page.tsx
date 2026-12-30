import { Suspense } from "react";
import { CustomProductFlow } from "@/components/merchant/add-product/CustomProductFlow";
import { Skeleton } from "@/components/ui/Skeleton";

function CustomProductFallback() {
  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-5">
      <Skeleton className="h-5 w-32" />
      <div className="grid grid-cols-3 gap-3">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
      </div>
      <Skeleton className="h-96 w-full rounded-md" />
    </div>
  );
}

export default function CustomMerchantProductPage() {
  return (
    <Suspense fallback={<CustomProductFallback />}>
      <CustomProductFlow />
    </Suspense>
  );
}
