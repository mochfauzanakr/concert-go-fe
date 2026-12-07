import { EventDetailView } from "@/components/events/EventDetailView";

export default async function PublicEventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EventDetailView id={id} publicView />;
}
