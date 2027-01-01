import { Suspense } from "react";
import { ImportStatusView } from "@/components/merchant/import/ImportStatusView";
import { Skeleton } from "@/components/ui/Skeleton";

async function ImportStatus({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ImportStatusView key={id} importId={id} />;
}

export default function MerchantImportStatusPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={<Skeleton className="mx-auto h-80 w-full max-w-[880px]" />}
    >
      <ImportStatus params={params} />
    </Suspense>
  );
}
