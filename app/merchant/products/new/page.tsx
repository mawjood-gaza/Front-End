import { Suspense } from "react";
import { CatalogProductFlow } from "@/components/merchant/add-product/CatalogProductFlow";
import { Skeleton } from "@/components/ui/Skeleton";

function AddProductFallback() {
  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-5">
      <Skeleton className="h-5 w-32" />
      <div className="grid grid-cols-3 gap-3">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
      </div>
      <Skeleton className="h-44 w-full rounded-md" />
      <Skeleton className="h-56 w-full rounded-md" />
    </div>
  );
}

export default function NewMerchantProductPage() {
  return (
    <Suspense fallback={<AddProductFallback />}>
      <CatalogProductFlow />
    </Suspense>
  );
}
