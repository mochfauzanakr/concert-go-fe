import { MidtransReturnView } from "@/components/tickets/MidtransReturnView";

export default async function PaymentFinishPage({
  searchParams,
}: {
  searchParams: Promise<{
    order_id?: string;
    transaction_status?: string;
    status_code?: string;
  }>;
}) {
  const query = await searchParams;
  return (
    <MidtransReturnView
      orderCode={query.order_id}
      transactionStatus={query.transaction_status}
      statusCode={query.status_code}
    />
  );
}
