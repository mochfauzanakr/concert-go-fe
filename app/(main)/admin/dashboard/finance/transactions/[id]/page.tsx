import { AdminTransactionDetailView } from "@/components/admin/AdminTransactionsView";

export default async function AdminTransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AdminTransactionDetailView id={id} />;
}
