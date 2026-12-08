"use client";

import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import { money, orderStatus } from "@/lib/domain/model";
import { Heading, Loading, StatCard } from "@/components/ui/PlatformUI";

export default function AdminFinanceReportsPage() {
  const ready = usePlatformReady();
  const store = usePlatformStore();

  if (!ready) return <Loading />;

  const paid = store.orders.filter((o) => orderStatus(o) === "paid");
  const gross = paid.reduce((s, o) => s + o.total, 0);
  const feeTotal = paid.reduce((s, o) => s + o.fee, 0);
  const discountTotal = paid.reduce((s, o) => s + o.discount, 0);
  const totalTickets = paid.reduce((s, o) => s + o.qty, 0);

  return (
    <div className="space-y-6">
      <Heading
        eyebrow="Ringkasan Finansial"
        title="Laporan Pendapatan"
        description="Ikhtisar performa penjualan tiket, kontribusi kode promo COKLAT10, serta biaya layanan platform."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Omzet Lunas" value={money(gross)} accent />
        <StatCard label="Pendapatan Layanan (5%)" value={money(feeTotal)} />
        <StatCard label="Total Diskon Promo" value={money(discountTotal)} />
        <StatCard label="Total Tiket Terjual" value={totalTickets} />
      </div>

      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-xs space-y-4">
        <h2 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
          Ringkasan per Metode Pembayaran
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {["QRIS", "BCA Virtual Account", "Kartu Kredit"].map((method) => {
            const matched = paid.filter((o) =>
              o.method.toLowerCase().includes(method.split(" ")[0].toLowerCase()),
            );
            const sum = matched.reduce((acc, o) => acc + o.total, 0);
            return (
              <div
                key={method}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-secondary)]/60 p-4"
              >
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--brown-mocha)]">
                  {method}
                </p>
                <p className="mt-1.5 font-mono text-xl font-bold text-[var(--brown-espresso)]">
                  {money(sum)}
                </p>
                <p className="mt-0.5 text-xs text-[var(--brown-mocha)]">
                  {matched.length} transaksi lunas
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
