import { Suspense } from "react";
import { ClarificationView } from "@/components/merchant/notifications/ClarificationView";
import { Skeleton } from "@/components/ui/Skeleton";

async function Clarification({
  params,
}: {
  params: Promise<{ reportId: string }>;
}) {
  const { reportId } = await params;
  return <ClarificationView key={reportId} reportId={reportId} />;
}

export default function MerchantClarificationPage({
  params,
}: {
  params: Promise<{ reportId: string }>;
}) {
  return (
    <Suspense
      fallback={<Skeleton className="mx-auto h-80 w-full max-w-[880px]" />}
    >
      <Clarification params={params} />
    </Suspense>
  );
}
