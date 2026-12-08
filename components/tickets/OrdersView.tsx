"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Calendar,
  Clock,
  MapPin,
  RefreshCw,
  Search,
  ShoppingBag,
} from "lucide-react";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import {
  dateTime,
  eventById,
  fullDate,
  money,
  orderStatus,
} from "@/lib/domain/model";
import {
  hasBackendSession,
  mapBackendEventListItem,
} from "@/lib/backend-events";
import { eventService } from "@/services/event.service";
import { orderService } from "@/services/order.service";
import {
  parseDecimal,
  type OrderSummaryResponse,
} from "@/types/order.types";
import type { OrderStatus, PlatformEvent } from "@/lib/domain/types";
import {
  ActionLink,
  Badge,
  Empty,
  EventImage,
  Loading,
  UserShell,
  inputClass,
  useClock,
} from "@/components/ui/PlatformUI";
import { EditorialPageHero } from "@/components/ui/EditorialPageHero";

const STATUS_META = {
  paid: { label: "Lunas", tone: "success" as const },
  pending: { label: "Menunggu Bayar", tone: "warn" as const },
  cancelled: { label: "Dibatalkan", tone: "neutral" as const },
  expired: { label: "Kedaluwarsa", tone: "danger" as const },
};

function mapBackendOrderStatus(order: OrderSummaryResponse): OrderStatus {
  const upper = (order.status || "").toUpperCase();
  if (upper === "PAID") return "paid";
  if (upper === "CANCELLED") return "cancelled";
  if (upper === "EXPIRED") return "expired";
  if (Date.parse(order.expiresAt) <= Date.now()) return "expired";
  return "pending";
}

interface UnifiedOrderCard {
  id: string;
  displayCode: string;
  eventId: string;
  status: OrderStatus;
  total: number;
  expiresAt: string;
  createdAt: string;
  subtitle: string;
  qtyLabel?: string;
  promoCode?: string;
  isBackend: boolean;
}

export function OrdersView() {
  const ready = usePlatformReady();
  const store = usePlatformStore();
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [backendOrders, setBackendOrders] = useState<OrderSummaryResponse[] | null>(
    null,
  );
  const [backendEventMap, setBackendEventMap] = useState<
    Record<string, PlatformEvent>
  >({});
  const [loadingBackend, setLoadingBackend] = useState(false);
  useClock();

  const loadBackendOrders = useCallback(async () => {
    if (!hasBackendSession()) {
      setBackendOrders(null);
      return;
    }
    setLoadingBackend(true);
    try {
      const [ordersRes, eventsRes] = await Promise.all([
        orderService.getMyOrders({ limit: 50 }),
        eventService.getEvents({ limit: 50 }).catch(() => ({ data: [] })),
      ]);
      const items = Array.isArray(ordersRes.data) ? ordersRes.data : [];
      setBackendOrders(items);
      const map: Record<string, PlatformEvent> = {};
      if (Array.isArray(eventsRes.data)) {
        for (const ev of eventsRes.data) {
          map[ev.id] = mapBackendEventListItem(ev);
        }
      }
      setBackendEventMap(map);
    } catch {
      setBackendOrders(null);
    } finally {
      setLoadingBackend(false);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    void loadBackendOrders();
  }, [ready, loadBackendOrders]);

  if (!ready || (loadingBackend && backendOrders === null)) {
    return (
      <UserShell>
        <Loading />
      </UserShell>
    );
  }

  const usingBackend = backendOrders !== null;
  const backendUnified: UnifiedOrderCard[] = (backendOrders || []).map((o) => ({
    id: o.id,
    displayCode: o.orderCode,
    eventId: o.eventId,
    status: mapBackendOrderStatus(o),
    total: parseDecimal(o.totalAmount),
    expiresAt: o.expiresAt,
    createdAt: o.createdAt,
    subtitle: `Dibuat ${dateTime(o.createdAt)} · Midtrans / Resmi`,
    isBackend: true,
  }));
  const backendIdSet = new Set(backendUnified.map((o) => o.id));
  const localUnified: UnifiedOrderCard[] = store.orders
    .filter((o) => !backendIdSet.has(o.id))
    .map((o) => ({
      id: o.id,
      displayCode: o.id,
      eventId: o.eventId,
      status: orderStatus(o),
      total: o.total,
      expiresAt: o.expiresAt,
      createdAt: o.createdAt,
      subtitle: `${o.tier} · ${o.method}`,
      qtyLabel: `${o.qty} Tiket`,
      promoCode: o.promoCode,
      isBackend: false,
    }));
  const unifiedOrders: UnifiedOrderCard[] = [
    ...backendUnified,
    ...localUnified,
  ].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  const paidOrders = unifiedOrders.filter((o) => o.status === "paid");
  const pendingCount = unifiedOrders.filter(
    (o) => o.status === "pending",
  ).length;
  const totalSpent = paidOrders.reduce((sum, o) => sum + o.total, 0);

  const q = query.trim().toLowerCase();
  const orders = unifiedOrders.filter((order) => {
    const ev =
      backendEventMap[order.eventId] || eventById(store.events, order.eventId);
    const matchStatus = filter === "all" || order.status === filter;
    const matchQuery =
      !q ||
      `${order.displayCode} ${order.id} ${order.subtitle} ${ev?.title || ""} ${ev?.city || ""}`
        .toLowerCase()
        .includes(q);
    return matchStatus && matchQuery;
  });

  return (
    <UserShell>
      <EditorialPageHero
        eyebrow={
          usingBackend
            ? "Riwayat Transaksi · Terhubung Backend"
            : "Riwayat Transaksi"
        }
        title="Pesanan Saya"
        description="Pantau status pembayaran, batas waktu reservasi kursi, rincian invoice, dan akses E-Ticket QR untuk setiap konser yang Anda pesan."
        action={
          <div className="flex flex-wrap gap-2">
            {usingBackend && (
              <button
                type="button"
                onClick={() => void loadBackendOrders()}
                disabled={loadingBackend}
                className="cg-btn cg-btn-sm border border-[#D4A977]/35 bg-[#FAF6F0]/10 text-[#FAF6F0] hover:bg-[#FAF6F0]/20"
              >
                <RefreshCw
                  size={13}
                  className={loadingBackend ? "animate-spin" : ""}
                />
                Muat Ulang
              </button>
            )}
            <Link
              href="/user/tickets"
              className="cg-btn cg-btn-sm border border-[#D4A977]/35 bg-[#FAF6F0]/10 text-[#FAF6F0] hover:bg-[#FAF6F0]/20"
            >
              Dompet E-Ticket
            </Link>
            <Link
              href="/user/events"
              className="cg-btn cg-btn-caramel cg-btn-sm"
            >
              Jelajahi Konser
            </Link>
          </div>
        }
        stats={[
          {
            label: "Total Pesanan",
            value: `${unifiedOrders.length} Transaksi`,
            hint: `${paidOrders.length} lunas · ${pendingCount} menunggu`,
          },
          {
            label: "Menunggu Pembayaran",
            value: `${pendingCount} Pesanan`,
            hint: usingBackend
              ? "Kursi ditahan selama 15 menit"
              : "Kursi ditahan selama 30 menit",
          },
          {
            label: "Total Transaksi Lunas",
            value: money(totalSpent),
            hint: "Termasuk biaya layanan",
          },
        ]}
      />

      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <label className="relative flex-1">
            <span className="sr-only">Cari pesanan</span>
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--brown-mocha)]"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari kode pesanan, judul konser, atau metode bayar..."
              className={`${inputClass} !pl-10`}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            {[
              ["all", "Semua"],
              ["paid", "Lunas"],
              ["pending", "Menunggu Bayar"],
              ["cancelled", "Dibatalkan"],
              ["expired", "Kedaluwarsa"],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`cg-pill-btn ${filter === key ? "active" : ""}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {orders.length === 0 ? (
        <Empty
          title="Belum ada pesanan di kategori ini"
          description="Pesan tiket konser pilihan Anda untuk melihat invoice, status pembayaran, dan E-Ticket QR di sini."
          action={<ActionLink href="/user/events">Cari Konser</ActionLink>}
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const event =
              backendEventMap[order.eventId] ||
              eventById(store.events, order.eventId);
            const meta = STATUS_META[order.status];
            return (
              <article
                key={order.id}
                className="overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] shadow-xs transition hover:border-[var(--accent-caramel)] hover:shadow-md"
              >
                <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center">
                  <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-2xl bg-[var(--brown-espresso)] sm:h-28 sm:w-40">
                    <EventImage
                      src={event?.image || "/assets/hero-concert.jpg"}
                      alt={event?.title || "Konser Concert-Go"}
                      className="h-full w-full object-cover"
                    />
                    {order.qtyLabel && (
                      <span className="absolute left-2.5 top-2.5 rounded-full bg-[#2A1C14]/80 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#D4A977]">
                        {order.qtyLabel}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[var(--accent-terracotta)]">
                        <ShoppingBag size={12} /> {order.displayCode}
                      </span>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                      <Badge tone={order.isBackend ? "info" : "neutral"}>
                        {order.isBackend ? "Midtrans / Resmi" : "Katalog Lokal"}
                      </Badge>
                      {order.promoCode && (
                        <Badge tone="info">Promo {order.promoCode}</Badge>
                      )}
                    </div>
                    <h2 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
                      <Link
                        href={`/user/orders/${order.id}`}
                        className="hover:text-[var(--accent-terracotta)]"
                      >
                        {event?.title || "Pertunjukan Concert-Go"}
                      </Link>
                    </h2>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--brown-mocha)]">
                      {event && (
                        <>
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar
                              size={13}
                              className="text-[var(--accent-caramel)]"
                            />
                            {fullDate(event.eventDate)}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin
                              size={13}
                              className="text-[var(--accent-caramel)]"
                            />
                            {event.venue}, {event.city}
                          </span>
                        </>
                      )}
                      <span className="inline-flex items-center gap-1.5">
                        <Clock
                          size={13}
                          className="text-[var(--accent-caramel)]"
                        />
                        {order.subtitle}
                      </span>
                    </div>
                    {order.status === "pending" && (
                      <p className="text-xs font-semibold text-[var(--accent-terracotta)]">
                        Batas bayar: {dateTime(order.expiresAt)}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-row items-center justify-between gap-4 border-t border-dashed border-[var(--border-subtle)] pt-3 sm:flex-col sm:items-end sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                    <div className="sm:text-right">
                      <p className="text-[11px] text-[var(--brown-mocha)]">
                        Total Pembayaran
                      </p>
                      <p className="font-mono text-lg font-bold text-[var(--brown-espresso)]">
                        {money(order.total)}
                      </p>
                    </div>
                    <ActionLink
                      href={`/user/orders/${order.id}`}
                      secondary={order.status !== "pending"}
                    >
                      {order.status === "pending"
                        ? "Bayar Sekarang →"
                        : "Detail →"}
                    </ActionLink>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </UserShell>
  );
}
