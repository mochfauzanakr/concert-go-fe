import { Suspense } from "react";
import { CheckoutView } from "@/components/checkout/CheckoutView";
import { Loading } from "@/components/ui/PlatformUI";

export default function CheckoutPage() {
  return (
    <Suspense fallback={<Loading />}>
      <CheckoutView />
    </Suspense>
  );
}
