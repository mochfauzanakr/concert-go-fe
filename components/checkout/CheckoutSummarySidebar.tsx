"use client";

import { Calendar, MapPin, ShieldCheck } from "lucide-react";
import { fullDate, money } from "@/lib/domain/model";
import type { PlatformEvent } from "@/lib/domain/types";
import { Button, EventImage } from "@/components/ui/PlatformUI";

export function CheckoutSummarySidebar({
  event,
  tierLineLabel,
  effectiveQty,
  pricing,
  submitting,
  submitDisabled,
}: {
  event: PlatformEvent;
  tierLineLabel: string;
  effectiveQty: number;
  pricing: { subtotal: number; fee: number; discount: number; total: number };
  submitting: boolean;
  submitDisabled: boolean;
}) {
  return (
    <aside className="lg:col-span-5">
      <div className="sticky top-24 space-y-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-md">
        <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-secondary)]">
          <div className="relative h-36 overflow-hidden bg-[var(--brown-espresso)]">
            <EventImage
              src={event.image}
              alt={event.title}
              style={{ objectPosition: event.imagePos || "center center" }}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#2A1C14]/85 via-[#2A1C14]/20 to-transparent" />
            <div className="absolute bottom-3 left-3.5 right-3.5 text-[#FAF6F0]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#D4A977]">
                {event.genre}
              </span>
              <h2 className="font-serif text-lg font-bold leading-snug">
                {event.title}
              </h2>
            </div>
          </div>
          <div className="space-y-1 px-4 py-3 text-xs text-[var(--brown-cocoa)]">
            <p className="flex items-center gap-2">
              <Calendar size={13} className="text-[var(--accent-caramel)]" />
              {fullDate(event.eventDate)} · {event.time}
            </p>
            <p className="flex items-center gap-2">
              <MapPin size={13} className="text-[var(--accent-caramel)]" />
              {event.venue}, {event.city}
            </p>
          </div>
        </div>

        <div className="space-y-2.5 border-y border-dashed border-[var(--border-strong)] py-4 text-sm">
          <div className="flex justify-between text-[var(--brown-cocoa)]">
            <span>
              {tierLineLabel} ({effectiveQty}x)
            </span>
            <span className="font-mono font-semibold">
              {money(pricing.subtotal)}
            </span>
          </div>
          <div className="flex justify-between text-[var(--brown-cocoa)]">
            <span>Biaya Layanan (5%)</span>
            <span className="font-mono">{money(pricing.fee)}</span>
          </div>
          {pricing.discount > 0 && (
            <div className="flex justify-between font-semibold text-[var(--status-sage)]">
              <span>Diskon COKLAT10 (10%)</span>
              <span className="font-mono">-{money(pricing.discount)}</span>
            </div>
          )}
          <div className="flex justify-between pt-2 text-base font-bold text-[var(--brown-espresso)]">
            <span>Total Pembayaran</span>
            <span className="font-mono">{money(pricing.total)}</span>
          </div>
        </div>

        <Button type="submit" className="w-full" disabled={submitDisabled}>
          {submitting
            ? "Memproses Pesanan..."
            : "Buat Pesanan & Lanjut Bayar →"}
        </Button>

        <p className="flex items-center justify-center gap-1.5 text-center text-xs text-[var(--brown-mocha)]">
          <ShieldCheck size={14} className="text-[var(--status-sage)]" />
          Harga final transparan tanpa biaya tambahan tersembunyi.
        </p>
      </div>
    </aside>
  );
}
