"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import { dateTime, money, orderStatus } from "@/lib/domain/model";
import {
  ActionLink,
  Badge,
  Button,
  Heading,
  Loading,
  Message,
  StatCard,
  useFeedback,
} from "@/components/ui/PlatformUI";

export function AdminOverviewView() {
  const ready = usePlatformReady();
  const store = usePlatformStore();
  const fb = useFeedback();

  if (!ready) return <Loading />;

  const paidOrders = store.orders.filter((o) => orderStatus(o) === "paid");
  const totalRevenue = paidOrders.reduce((sum, o) => sum + o.total, 0);
  const ticketsIssued = store.tickets.length;
  const checkedIn = store.tickets.filter((t) => Boolean(t.usedAt)).length;
  const pendingEvents = store.events.filter((e) => e.status === "pending");
  const openSupport = store.support.filter((s) => s.status !== "resolved").length;

  return (
    <div className="space-y-8">
      <Heading
        eyebrow="Ringkasan Platform"
        title="Operasional Concert-Go"
        description="Pantau pendapatan tiket, konser aktif, antrean persetujuan promotor, dan log aktivitas sistem secara langsung."
        action={
          <div className="flex flex-wrap gap-2">
            <ActionLink href="/admin/dashboard/concerts">
              Kelola Konser
            </ActionLink>
            <Button
              tone="secondary"
              onClick={() => {
                store.resetData();
                fb.ok("Data katalog dan transaksi dikembalikan ke kondisi awal.");
              }}
            >
              <RotateCcw size={14} /> Reset Data Awal
            </Button>
          </div>
        }
      />

      <Message feedback={fb.feedback} onClose={fb.clear} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Pendapatan Terverifikasi"
          value={money(totalRevenue)}
          note={`${paidOrders.length} pesanan lunas`}
          accent
        />
        <StatCard
          label="E-Ticket Terbit"
          value={ticketsIssued}
          note={`${checkedIn} tiket sudah check-in`}
        />
        <StatCard
          label="Menunggu Persetujuan"
          value={pendingEvents.length}
          note="Pengajuan konser promotor"
        />
        <StatCard
          label="Bantuan Terbuka"
          value={openSupport}
          note="Percakapan layanan pelanggan"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-xs lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
              Antrean Persetujuan Konser
            </h2>
            <Link
              href="/admin/dashboard/events/approval"
              className="text-xs font-bold text-[var(--accent-terracotta)] hover:underline"
            >
              Lihat semua →
            </Link>
          </div>

          {pendingEvents.length === 0 ? (
            <p className="rounded-2xl bg-[var(--bg-cream-secondary)] p-5 text-sm text-[var(--brown-mocha)]">
              Tidak ada pengajuan konser yang menunggu tinjauan saat ini.
            </p>
          ) : (
            <div className="space-y-3">
              {pendingEvents.slice(0, 4).map((ev) => (
                <div
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-primary)] p-4"
                >
                  <div>
                    <p className="font-serif text-base font-bold text-[var(--brown-espresso)]">
                      {ev.title}
                    </p>
                    <p className="text-xs text-[var(--brown-mocha)]">
                      {ev.promoter} · {ev.venue}, {ev.city}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone="warn">Menunggu</Badge>
                    <ActionLink
                      href="/admin/dashboard/events/approval"
                      secondary
                    >
                      Tinjau
                    </ActionLink>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-xs lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
              Log Aktivitas Terbaru
            </h2>
            <Link
              href="/admin/dashboard/activity"
              className="text-xs font-bold text-[var(--accent-terracotta)] hover:underline"
            >
              Semua log →
            </Link>
          </div>
          <div className="space-y-3">
            {store.logs.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="border-b border-dashed border-[var(--border-subtle)] pb-3 last:border-none last:pb-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-xs text-[var(--brown-espresso)]">
                    {item.action}
                  </strong>
                  <span className="font-mono text-[10px] text-[var(--brown-mocha)]">
                    {dateTime(item.createdAt)}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[var(--brown-cocoa)]">
                  {item.target} — {item.detail}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
