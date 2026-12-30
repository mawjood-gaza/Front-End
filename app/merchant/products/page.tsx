import { Suspense } from "react";
import { MyProductsView } from "@/components/merchant/products/MyProductsView";
import { Skeleton } from "@/components/ui/Skeleton";

function MyProductsFallback() {
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-9 w-36" />
        <div className="flex gap-2">
          <Skeleton className="h-12 w-32" />
          <Skeleton className="h-12 w-36" />
        </div>
      </div>
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-80 w-full rounded-lg" />
    </div>
  );
}

export default function MerchantProductsPage() {
  return (
    <Suspense fallback={<MyProductsFallback />}>
      <MyProductsView />
    </Suspense>
  );
}
