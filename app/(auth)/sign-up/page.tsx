"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function SignUpPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/?auth=register");
  }, [router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg-cream-primary)] p-6 text-sm text-[var(--brown-mocha)]">
      Membuka jendela pendaftaran Concert-Go...
    </main>
  );
}
