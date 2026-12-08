import { OrderDetailView } from "@/components/tickets/OrderDetailView";

export default async function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    transaction_status?: string;
    status_code?: string;
    order_id?: string;
  }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  return (
    <OrderDetailView
      id={id}
      midtransStatus={query.transaction_status}
      midtransStatusCode={query.status_code}
    />
  );
}
