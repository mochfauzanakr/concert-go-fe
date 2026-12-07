import { Suspense } from "react";
import { ConcertGoEditorialLanding } from "@/components/home/ConcertGoEditorialLanding";

export default function ConcertGoHomePage() {
  return (
    <Suspense fallback={null}>
      <ConcertGoEditorialLanding />
    </Suspense>
  );
}
