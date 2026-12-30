import { Suspense } from "react";
import { EditProductView } from "@/components/merchant/products/EditProductView";
import { Skeleton } from "@/components/ui/Skeleton";

function EditProductFallback() {
  return (
    <div className="mx-auto flex w-full max-w-[880px] flex-col gap-4">
      <Skeleton className="h-6 w-32" />
      <Skeleton className="h-44 w-full rounded-md" />
      <Skeleton className="h-96 w-full rounded-md" />
    </div>
  );
}

export default async function EditMerchantProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <Suspense fallback={<EditProductFallback />}>
      <EditProductView offerId={id} />
    </Suspense>
  );
}
