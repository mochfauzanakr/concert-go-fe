import { Suspense } from "react";
import { EventCatalogView } from "@/components/events/EventCatalogView";

export default function UserEventsPage() {
  return (
    <Suspense fallback={null}>
      <EventCatalogView />
    </Suspense>
  );
}
