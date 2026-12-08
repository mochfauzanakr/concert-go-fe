import { TicketDetailView } from "@/components/tickets/TicketsWalletView";

export default async function TicketDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ orderId?: string }>;
}) {
  const { id } = await params;
  const { orderId } = await searchParams;
  return <TicketDetailView id={id} orderId={orderId} />;
}
