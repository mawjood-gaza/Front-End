import { Suspense } from "react";
import { DraftsListSkeleton } from "@/components/merchant/import/review/DraftsList";
import { ImportReviewView } from "@/components/merchant/import/review/ImportReviewView";

async function ImportReview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ImportReviewView key={id} importId={id} />;
}

export default function MerchantImportReviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<DraftsListSkeleton />}>
      <ImportReview params={params} />
    </Suspense>
  );
}
