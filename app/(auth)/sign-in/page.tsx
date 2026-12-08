"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function SignInRedirect() {
  const router = useRouter();
  const params = useSearchParams();
  const returnTo = params.get("returnTo");

  useEffect(() => {
    const query = new URLSearchParams({ auth: "login" });
    if (returnTo) query.set("returnTo", returnTo);
    router.replace(`/?${query.toString()}`);
  }, [router, returnTo]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg-cream-primary)] p-6 text-sm text-[var(--brown-mocha)]">
      Membuka jendela masuk Concert-Go...
    </main>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={null}>
      <SignInRedirect />
    </Suspense>
  );
}
