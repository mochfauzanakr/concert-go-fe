"use client";

import { useState } from "react";
import Link from "next/link";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import {
  dateTime,
  eventById,
  money,
  orderStatus,
} from "@/lib/domain/model";
import {
  ActionLink,
  Badge,
  Button,
  Empty,
  Heading,
  Loading,
  Message,
  StatCard,
  useClock,
  useFeedback,
} from "@/components/ui/PlatformUI";

export function AdminTransactionsView() {
  const ready = usePlatformReady();
  const store = usePlatformStore();
  const [filter, setFilter] = useState("all");
  useClock();

  if (!ready) return <Loading />;

  const rows = store.orders.filter(
    (o) => filter === "all" || orderStatus(o) === filter,
  );
  const paidTotal = store.orders
    .filter((o) => orderStatus(o) === "paid")
    .reduce((sum, o) => sum + o.total, 0);

  return (
    <div className="space-y-6">
      <Heading
        eyebrow="Keuangan & Pembayaran"
        title="Daftar Transaksi"
        description="Pantau seluruh pesanan tiket masuk, status pembayaran, metode transfer, dan rincian biaya layanan."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Pemasukan Lunas"
          value={money(paidTotal)}
          accent
        />
        <StatCard label="Total Transaksi" value={store.orders.length} />
        <StatCard label="Tiket Diterbitkan" value={store.tickets.length} />
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          ["all", "Semua"],
          ["paid", "Lunas"],
          ["pending", "Menunggu Bayar"],
          ["cancelled", "Dibatalkan"],
          ["expired", "Kedaluwarsa"],
        ].map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setFilter(k)}
            className={`cg-pill-btn ${filter === k ? "active" : ""}`}
          >
            {label}
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <Empty
          title="Belum ada transaksi di kategori ini"
          description="Transaksi pembeli akan tampil secara otomatis begitu pesanan dibuat."
        />
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] shadow-xs">
          <table className="demo-table">
            <thead>
              <tr>
                <th>Kode Pesanan</th>
                <th>Pembeli</th>
                <th>Konser &amp; Tier</th>
                <th>Metode</th>
                <th>Total</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((order) => {
                const ev = eventById(store.events, order.eventId);
                const st = orderStatus(order);
                return (
                  <tr key={order.id}>
                    <td className="font-mono text-xs font-bold text-[var(--accent-terracotta)]">
                      {order.id}
                    </td>
                    <td>
                      <strong className="block text-xs">{order.name}</strong>
                      <span className="text-[11px] text-[var(--brown-mocha)]">
                        {order.email}
                      </span>
                    </td>
                    <td>
                      <strong className="block font-serif text-xs">
                        {ev?.title || order.eventId}
                      </strong>
                      <span className="text-[11px] text-[var(--brown-mocha)]">
                        {order.qty}x {order.tier}
                      </span>
                    </td>
                    <td className="text-xs">{order.method}</td>
                    <td className="font-mono text-xs font-bold">
                      {money(order.total)}
                    </td>
                    <td>
                      <Badge
                        tone={
                          st === "paid"
                            ? "success"
                            : st === "pending"
                              ? "warn"
                              : "danger"
                        }
                      >
                        {st}
                      </Badge>
                    </td>
                    <td>
                      <Link
                        href={`/admin/dashboard/finance/transactions/${order.id}`}
                        className="text-xs font-bold text-[var(--accent-terracotta)] hover:underline"
                      >
                        Detail →
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function AdminTransactionDetailView({ id }: { id: string }) {
  const ready = usePlatformReady();
  const store = usePlatformStore();
  const fb = useFeedback();

  if (!ready) return <Loading />;

  const order = store.orders.find((o) => o.id === id);
  if (!order) {
    return (
      <Empty
        title="Transaksi tidak ditemukan"
        description="Nomor transaksi ini tidak ada di sistem."
        action={
          <ActionLink href="/admin/dashboard/finance/transactions">
            Kembali ke Transaksi
          </ActionLink>
        }
      />
    );
  }

  const ev = eventById(store.events, order.eventId);
  const st = orderStatus(order);
  const tickets = store.tickets.filter((t) => t.orderId === order.id);

  return (
    <div className="space-y-6">
      <Heading
        eyebrow={`Invoice ${order.id}`}
        title={ev?.title || "Detail Transaksi"}
        description={`${order.name} (${order.email}) · Dibuat ${dateTime(order.createdAt)}`}
        back={{
          href: "/admin/dashboard/finance/transactions",
          label: "Kembali ke Daftar Transaksi",
        }}
        action={
          <Badge
            tone={
              st === "paid" ? "success" : st === "pending" ? "warn" : "danger"
            }
          >
            {st}
          </Badge>
        }
      />

      <Message feedback={fb.feedback} onClose={fb.clear} />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6">
          <h2 className="font-serif text-xl font-bold">Rincian Nominal</h2>
          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-[var(--brown-mocha)]">Tier &amp; Jumlah</dt>
              <dd className="font-semibold">
                {order.qty}x {order.tier}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--brown-mocha)]">Metode Pembayaran</dt>
              <dd>{order.method}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--brown-mocha)]">Subtotal</dt>
              <dd className="font-mono">
                {money(order.unitPrice * order.qty)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--brown-mocha)]">Biaya Layanan</dt>
              <dd className="font-mono">{money(order.fee)}</dd>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-[var(--status-sage)] font-semibold">
                <dt>Diskon Promo ({order.promoCode})</dt>
                <dd className="font-mono">-{money(order.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-dashed border-[var(--border-strong)] pt-3 font-bold">
              <dt>Total</dt>
              <dd className="font-mono">{money(order.total)}</dd>
            </div>
          </dl>

          {st === "pending" && (
            <div className="flex flex-wrap gap-2 pt-2">
              <Button
                onClick={() => {
                  try {
                    store.payOrder(order.id);
                    fb.ok("Pembayaran diverifikasi dan E-Ticket diterbitkan.");
                  } catch (err) {
                    fb.fail(err);
                  }
                }}
              >
                Verifikasi Pembayaran
              </Button>
              <Button
                tone="danger"
                onClick={() => {
                  try {
                    store.cancelOrder(order.id);
                    fb.ok("Pesanan dibatalkan.");
                  } catch (err) {
                    fb.fail(err);
                  }
                }}
              >
                Batalkan Pesanan
              </Button>
            </div>
          )}
        </section>

        <section className="space-y-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6">
          <h2 className="font-serif text-xl font-bold">
            E-Ticket Diterbitkan ({tickets.length})
          </h2>
          {tickets.length === 0 ? (
            <p className="text-sm text-[var(--brown-mocha)]">
              Belum ada tiket terbit untuk pesanan ini.
            </p>
          ) : (
            <div className="space-y-2.5">
              {tickets.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-primary)] p-3.5"
                >
                  <div>
                    <p className="font-mono text-xs font-bold text-[var(--accent-terracotta)]">
                      {t.code}
                    </p>
                    <p className="text-xs text-[var(--brown-cocoa)]">
                      {t.holder} · {t.tier}
                    </p>
                  </div>
                  <Badge tone={t.usedAt ? "warn" : "success"}>
                    {t.usedAt ? "Sudah Masuk" : "Aktif"}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
