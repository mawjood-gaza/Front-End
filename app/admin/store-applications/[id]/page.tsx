import { AdminStoreCaseView } from "@/components/admin/store-applications/AdminStoreCaseView";

export default async function AdminStoreApplicationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AdminStoreCaseView storeId={id} />;
}
