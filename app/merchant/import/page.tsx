import { Suspense } from "react";
import { ImportView } from "@/components/merchant/import/ImportView";
import { Skeleton } from "@/components/ui/Skeleton";

export default function MerchantImportPage() {
  return (
    <Suspense
      fallback={<Skeleton className="mx-auto h-80 w-full max-w-[880px]" />}
    >
      <ImportView />
    </Suspense>
  );
}
