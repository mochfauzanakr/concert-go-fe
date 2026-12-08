"use client";

import { useState } from "react";
import {
  MIDTRANS_PAYMENT_METHOD_OPTIONS,
  normalizePaymentMethod,
} from "@/lib/midtrans-channels";
import { Button } from "@/components/ui/PlatformUI";

export function PaymentMethodSwitcher({
  currentMethod,
  busy,
  onApply,
  onClose,
}: {
  currentMethod: string;
  busy: boolean;
  onApply: (nextMethod: string) => void;
  onClose: () => void;
}) {
  const [selected, setSelected] = useState(() =>
    normalizePaymentMethod(currentMethod),
  );

  return (
    <div className="space-y-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-cream-card)] p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-[var(--brown-espresso)]">
          Pilih Metode Pembayaran Baru
        </span>
        <button
          type="button"
          onClick={onClose}
          className="cursor-pointer text-xs font-semibold text-[var(--brown-mocha)] hover:text-[var(--brown-espresso)]"
        >
          Tutup
        </button>
      </div>
      <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 lg:grid-cols-3">
        {MIDTRANS_PAYMENT_METHOD_OPTIONS.map((opt) => {
          const active = selected === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelected(opt.id)}
              className={`cursor-pointer rounded-xl border p-2.5 text-left transition ${
                active
                  ? "border-[var(--brown-espresso)] bg-[var(--bg-cream-secondary)] text-[var(--brown-espresso)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-cream-primary)] text-[var(--brown-cocoa)] hover:border-[var(--accent-caramel)]"
              }`}
            >
              <strong className="block text-xs font-bold">{opt.label}</strong>
              <span className="mt-0.5 block text-[10px] leading-snug text-[var(--brown-mocha)]">
                {opt.desc}
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" tone="secondary" onClick={onClose} disabled={busy}>
          Batal
        </Button>
        <Button type="button" disabled={busy} onClick={() => onApply(selected)}>
          {busy ? "Memperbarui Link..." : "Terapkan & Perbarui Link Midtrans"}
        </Button>
      </div>
    </div>
  );
}
