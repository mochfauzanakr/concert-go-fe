"use client";

import {
  Clock3,
  CreditCard,
  Landmark,
  QrCode,
  Sparkles,
  Store,
  Tag,
  Wallet,
} from "lucide-react";
import { MIDTRANS_PAYMENT_METHOD_OPTIONS } from "@/lib/midtrans-channels";
import { Button, inputClass } from "@/components/ui/PlatformUI";

const PAYMENT_METHOD_ICONS: Record<string, typeof QrCode> = {
  QRIS: QrCode,
  "Virtual Account": Landmark,
  "E-Wallet": Wallet,
  "Kartu Kredit / Debit": CreditCard,
  "Gerai Retail": Store,
  PayLater: Clock3,
};

const PAYMENT_METHODS = MIDTRANS_PAYMENT_METHOD_OPTIONS.map((opt) => ({
  ...opt,
  icon: PAYMENT_METHOD_ICONS[opt.id] || QrCode,
}));

export function CheckoutPaymentSection({
  isBackendMode,
  method,
  onSelectMethod,
  promoInput,
  promoApplied,
  onPromoInputChange,
  onApplyPromo,
}: {
  isBackendMode: boolean;
  method: string;
  onSelectMethod: (nextMethod: string) => void;
  promoInput: string;
  promoApplied: boolean;
  onPromoInputChange: (val: string) => void;
  onApplyPromo: (overrideCode?: string) => void;
}) {
  return (
    <div className="space-y-4 border-t border-[var(--border-subtle)] pt-5">
      <h2 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
        3. Metode Pembayaran{isBackendMode ? "" : " & Kode Promo"}
      </h2>
      <div className="grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2 sm:gap-3 lg:grid-cols-3">
        {PAYMENT_METHODS.map((m) => {
          const Icon = m.icon;
          const active = method === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onSelectMethod(m.id)}
              className={`cursor-pointer rounded-2xl border p-3.5 text-left transition ${
                active
                  ? "border-[var(--brown-espresso)] bg-[var(--bg-cream-secondary)] text-[var(--brown-espresso)] shadow-xs"
                  : "border-[var(--border-subtle)] bg-[var(--bg-cream-primary)] text-[var(--brown-cocoa)] hover:border-[var(--accent-caramel)]"
              }`}
            >
              <Icon
                size={18}
                className={
                  active
                    ? "text-[var(--accent-terracotta)]"
                    : "text-[var(--brown-mocha)]"
                }
              />
              <strong className="mt-2 block text-xs font-bold">
                {m.label}
              </strong>
              <span className="mt-0.5 block text-[11px] leading-snug text-[var(--brown-mocha)]">
                {m.desc}
              </span>
            </button>
          );
        })}
      </div>
      <p className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-secondary)]/60 px-3.5 py-2.5 text-[11px] leading-relaxed text-[var(--brown-mocha)]">
        Halaman Midtrans akan langsung menampilkan metode pembayaran yang Anda
        pilih (<strong>{method}</strong>) agar transaksi lebih cepat.
      </p>

      {!isBackendMode && (
        <div className="space-y-2 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-cream-secondary)]/65 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[var(--brown-espresso)]">
              <Tag size={14} className="text-[var(--accent-caramel)]" />
              Kode Promo
            </span>
            {!promoApplied && (
              <button
                type="button"
                onClick={() => onApplyPromo("COKLAT10")}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--brown-espresso)] px-3 py-1 font-mono text-[11px] font-bold text-[var(--accent-gold)] transition hover:bg-[var(--brown-cocoa)]"
              >
                <Sparkles size={11} /> Pakai COKLAT10 (-10%)
              </button>
            )}
          </div>
          <div className="flex flex-col gap-2 min-[380px]:flex-row">
            <input
              value={promoInput}
              onChange={(e) => onPromoInputChange(e.target.value)}
              placeholder="Masukkan kode promo (COKLAT10)"
              className={`${inputClass} !bg-[var(--bg-cream-card)] font-mono uppercase`}
            />
            <Button tone="secondary" onClick={() => onApplyPromo()}>
              {promoApplied ? "Aktif ✓" : "Terapkan"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
