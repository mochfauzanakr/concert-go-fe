"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { MessageSquare } from "lucide-react";

export default function FeedbackPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/user/help");
  }, [router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg-cream-primary)] p-6 text-[var(--brown-espresso)]">
      <div className="max-w-sm rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-8 text-center shadow-md">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brown-espresso)] text-[var(--accent-gold)]">
          <MessageSquare size={22} />
        </div>
        <p className="mt-4 font-serif text-lg font-bold text-[var(--brown-espresso)]">
          Membuka Pusat Bantuan &amp; Masukan
        </p>
        <p className="mt-1 text-xs text-[var(--brown-mocha)]">
          Mengalihkan Anda ke formulir masukan Concert-Go...
        </p>
      </div>
    </main>
  );
}
