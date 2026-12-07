import { TicketDetailView } from "@/components/tickets/TicketsWalletView";

export default async function TicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <TicketDetailView id={id} />;
}
