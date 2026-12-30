import { Suspense } from "react";
import { ProductDetailView } from "@/components/merchant/products/ProductDetailView";
import { Skeleton } from "@/components/ui/Skeleton";

function ProductDetailFallback() {
  return (
    <div className="flex w-full flex-col gap-5">
      <Skeleton variant="text" className="w-28" />
      <Skeleton className="h-28 w-full rounded-md" />
      <Skeleton className="h-11 w-72" />
      <Skeleton className="h-56 w-full rounded-md" />
    </div>
  );
}

export default async function MerchantProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <Suspense fallback={<ProductDetailFallback />}>
      <ProductDetailView offerId={id} />
    </Suspense>
  );
}
