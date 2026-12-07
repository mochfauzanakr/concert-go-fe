import { Suspense } from "react";
import { EventCatalogView } from "@/components/events/EventCatalogView";

export default function PublicEventsPage() {
  return (
    <Suspense fallback={null}>
      <EventCatalogView publicView />
    </Suspense>
  );
}
