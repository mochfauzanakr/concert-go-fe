"use client";

import { useState } from "react";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import { money, orderStatus } from "@/lib/domain/model";
import {
  Badge,
  Button,
  Heading,
  Loading,
  Message,
  StatCard,
  useFeedback,
} from "@/components/ui/PlatformUI";

export default function AdminPayoutsPage() {
  const ready = usePlatformReady();
  const store = usePlatformStore();
  const fb = useFeedback();
  const [disbursed, setDisbursed] = useState<string[]>([]);

  if (!ready) return <Loading />;

  const paidOrders = store.orders.filter((o) => orderStatus(o) === "paid");
  const byPromoter = new Map<string, { promoter: string; gross: number; fee: number; net: number; orders: number }>();

  for (const ord of paidOrders) {
    const ev = store.events.find((e) => e.id === ord.eventId);
    const promoter = ev?.promoter || "Concert-Go Partner";
    const prev = byPromoter.get(promoter) || {
      promoter,
      gross: 0,
      fee: 0,
      net: 0,
      orders: 0,
    };
    prev.gross += ord.total;
    prev.fee += ord.fee;
    prev.net += Math.max(0, ord.total - ord.fee);
    prev.orders += 1;
    byPromoter.set(promoter, prev);
  }

  const rows = Array.from(byPromoter.values());
  const totalNet = rows.reduce((s, r) => s + r.net, 0);
  const totalFee = rows.reduce((s, r) => s + r.fee, 0);

  return (
    <div className="space-y-6">
      <Heading
        eyebrow="Keuangan Promotor"
        title="Pencairan Dana (Payouts)"
        description="Rekapitulasi dana bersih hasil penjualan tiket yang siap dicairkan kepada masing-masing promotor."
      />

      <Message feedback={fb.feedback} onClose={fb.clear} />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Dana Promotor"
          value={money(totalNet)}
          accent
        />
        <StatCard label="Total Biaya Layanan" value={money(totalFee)} />
        <StatCard label="Mitra Aktif" value={rows.length} />
      </div>

      <div className="overflow-x-auto rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] shadow-xs">
        <table className="demo-table">
          <thead>
            <tr>
              <th>Promotor</th>
              <th>Pesanan Lunas</th>
              <th>Penjualan Kotor</th>
              <th>Biaya Platform</th>
              <th>Dana Bersih</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const isPaidOut = disbursed.includes(row.promoter);
              return (
                <tr key={row.promoter}>
                  <td className="font-serif font-bold text-[var(--brown-espresso)]">
                    {row.promoter}
                  </td>
                  <td className="font-mono text-xs">{row.orders}</td>
                  <td className="font-mono text-xs">{money(row.gross)}</td>
                  <td className="font-mono text-xs text-[var(--brown-mocha)]">
                    {money(row.fee)}
                  </td>
                  <td className="font-mono text-xs font-bold">
                    {money(row.net)}
                  </td>
                  <td>
                    <Badge tone={isPaidOut ? "success" : "warn"}>
                      {isPaidOut ? "Dicairkan" : "Siap Cair"}
                    </Badge>
                  </td>
                  <td>
                    {!isPaidOut && (
                      <Button
                        tone="secondary"
                        className="!min-h-8 !px-3 !text-xs"
                        onClick={() => {
                          setDisbursed((d) => [...d, row.promoter]);
                          fb.ok(
                            `Pencairan dana ${money(row.net)} untuk ${row.promoter} telah diproses.`,
                          );
                        }}
                      >
                        Proses Cairkan
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
