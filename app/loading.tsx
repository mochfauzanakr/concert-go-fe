import { Loader2 } from "lucide-react";

export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[60vh] flex-col items-center justify-center gap-3 bg-[var(--bg-cream-primary)] px-4 text-center"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] shadow-sm">
        <Loader2
          size={22}
          className="animate-spin text-[var(--accent-caramel)]"
          aria-hidden="true"
        />
      </div>
      <div className="space-y-0.5">
        <p className="font-serif text-base font-bold text-[var(--brown-espresso)]">
          Concert-Go
        </p>
        <p className="text-xs font-medium text-[var(--brown-mocha)]">
          Memuat halaman...
        </p>
      </div>
    </div>
  );
}
