"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  Calendar,
  Check,
  Copy,
  MapPin,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import { dateTime, eventById, fullDate } from "@/lib/domain/model";
import {
  hasBackendSession,
  mapBackendEventDetail,
  mapBackendEventListItem,
} from "@/lib/backend-events";
import { eventService } from "@/services/event.service";
import { orderService } from "@/services/order.service";
import {
  isUuid,
  type OrderDetailResponse,
} from "@/types/order.types";
import type { PlatformEvent } from "@/lib/domain/types";
import {
  ActionLink,
  Badge,
  Button,
  Empty,
  Loading,
  UserShell,
  inputClass,
} from "@/components/ui/PlatformUI";
import { EditorialPageHero } from "@/components/ui/EditorialPageHero";

interface UnifiedWalletTicket {
  id: string;
  orderId: string;
  orderCode: string;
  eventId: string;
  code: string;
  qrValue: string;
  holder: string;
  tier: string;
  usedAt: string | null;
  revoked?: boolean;
  isBackend: boolean;
}

function flattenBackendOrderTickets(
  orders: OrderDetailResponse[],
): UnifiedWalletTicket[] {
  const result: UnifiedWalletTicket[] = [];
  for (const order of orders) {
    const itemNameById = new Map(
      order.items.map((i) => [
        i.id,
        `${i.ticketTypeName} · ${i.pricingPhaseName}`,
      ]),
    );
    for (const tk of order.tickets || []) {
      result.push({
        id: tk.id,
        orderId: order.id,
        orderCode: order.orderCode,
        eventId: order.eventId,
        code: tk.ticketCode,
        qrValue: tk.qrToken || tk.ticketCode,
        holder: order.buyerEmail,
        tier: itemNameById.get(tk.orderItemId) || "E-Ticket Resmi",
        usedAt:
          tk.checkedInAt ||
          (tk.status === "USED" ? order.updatedAt : null),
        revoked: tk.status === "REVOKED",
        isBackend: true,
      });
    }
  }
  return result;
}

export function TicketsWalletView() {
  const ready = usePlatformReady();
  const store = usePlatformStore();
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "used">(
    "all",
  );
  const [query, setQuery] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [backendTickets, setBackendTickets] = useState<
    UnifiedWalletTicket[] | null
  >(null);
  const [backendEventMap, setBackendEventMap] = useState<
    Record<string, PlatformEvent>
  >({});
  const [loadingBackend, setLoadingBackend] = useState(false);

  const loadBackendTickets = useCallback(async () => {
    if (!hasBackendSession()) {
      setBackendTickets(null);
      return;
    }
    setLoadingBackend(true);
    try {
      const [ordersRes, eventsRes] = await Promise.all([
        orderService.getMyOrders({ status: "PAID", limit: 50 }),
        eventService.getEvents({ limit: 50 }).catch(() => ({ data: [] })),
      ]);
      const paidSummaries = Array.isArray(ordersRes.data) ? ordersRes.data : [];
      const details = await Promise.all(
        paidSummaries.map((o) =>
          orderService
            .getOrderDetail(o.id)
            .then((r) => r.data)
            .catch(() => null),
        ),
      );
      const validDetails = details.filter(
        (d): d is OrderDetailResponse => Boolean(d),
      );
      setBackendTickets(flattenBackendOrderTickets(validDetails));

      const evMap: Record<string, PlatformEvent> = {};
      if (Array.isArray(eventsRes.data)) {
        for (const ev of eventsRes.data) {
          evMap[ev.id] = mapBackendEventListItem(ev);
        }
      }
      setBackendEventMap(evMap);
    } catch {
      setBackendTickets(null);
    } finally {
      setLoadingBackend(false);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    void loadBackendTickets();
  }, [ready, loadBackendTickets]);

  if (!ready || (loadingBackend && backendTickets === null)) {
    return (
      <UserShell>
        <Loading />
      </UserShell>
    );
  }

  const usingBackend = backendTickets !== null;
  const backendList = backendTickets || [];
  const backendIdSet = new Set(backendList.map((t) => t.id));
  const localList: UnifiedWalletTicket[] = store.tickets
    .filter((t) => !backendIdSet.has(t.id))
    .map((t) => ({
      id: t.id,
      orderId: t.orderId,
      orderCode: t.orderId,
      eventId: t.eventId,
      code: t.code,
      qrValue: t.code,
      holder: t.holder,
      tier: t.seatLabel ? `${t.tier} · Kursi ${t.seatLabel}` : t.tier,
      usedAt: t.usedAt,
      isBackend: false,
    }));
  const tickets: UnifiedWalletTicket[] = [...backendList, ...localList];

  const activeCount = tickets.filter((t) => !t.usedAt && !t.revoked).length;
  const usedCount = tickets.filter((t) => Boolean(t.usedAt)).length;
  const q = query.trim().toLowerCase();

  const filtered = tickets.filter((ticket) => {
    const ev =
      backendEventMap[ticket.eventId] ||
      eventById(store.events, ticket.eventId);
    const matchStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && !ticket.usedAt && !ticket.revoked) ||
      (statusFilter === "used" && Boolean(ticket.usedAt));
    const matchQuery =
      !q ||
      `${ticket.code} ${ticket.orderCode} ${ticket.holder} ${ticket.tier} ${ev?.title || ""} ${ev?.venue || ""}`
        .toLowerCase()
        .includes(q);
    return matchStatus && matchQuery;
  });

  function copyValue(key: string, value: string) {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 2200);
  }

  return (
    <UserShell>
      <EditorialPageHero
        eyebrow={
          usingBackend
            ? "Dompet Digital · Terhubung Backend"
            : "Dompet Digital Concert-Go"
        }
        title="E-Ticket Saya"
        description="Tunjukkan kode QR bergaya klasik ini di pintu masuk venue untuk validasi instan oleh petugas gerbang Concert-Go."
        action={
          <div className="flex flex-wrap gap-2">
            {usingBackend && (
              <button
                type="button"
                onClick={() => void loadBackendTickets()}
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
              href="/user/orders"
              className="cg-btn cg-btn-sm border border-[#D4A977]/35 bg-[#FAF6F0]/10 text-[#FAF6F0] hover:bg-[#FAF6F0]/20"
            >
              Riwayat Pesanan
            </Link>
            <Link
              href="/user/events"
              className="cg-btn cg-btn-caramel cg-btn-sm"
            >
              Pesan Konser Lainnya
            </Link>
          </div>
        }
        stats={[
          {
            label: "Total E-Ticket",
            value: `${tickets.length} Tiket`,
            hint: "Tersimpan aman di dompet akun",
          },
          {
            label: "Aktif • Siap Pindai",
            value: `${activeCount} Tiket`,
            hint: "Berlaku satu kali check-in gerbang",
          },
          {
            label: "Sudah Check-In",
            value: `${usedCount} Tiket`,
            hint: "Riwayat kehadiran konser Anda",
          },
        ]}
      />

      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <label className="relative flex-1">
            <span className="sr-only">Cari E-Ticket</span>
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--brown-mocha)]"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari kode tiket, judul konser, atau nama pemegang..."
              className={`${inputClass} !pl-10`}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            {[
              ["all", `Semua (${tickets.length})`],
              ["active", `Siap Pindai (${activeCount})`],
              ["used", `Sudah Check-In (${usedCount})`],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() =>
                  setStatusFilter(key as "all" | "active" | "used")
                }
                className={`cg-pill-btn ${statusFilter === key ? "active" : ""}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {filtered.length === 0 ? (
        <Empty
          title={
            tickets.length === 0
              ? "Belum ada E-Ticket aktif"
              : "Tidak ada E-Ticket yang cocok"
          }
          description={
            tickets.length === 0
              ? "Setelah pesanan tiket Anda dibayar, E-Ticket QR bergaya klasik akan langsung tersimpan di sini."
              : "Coba ubah filter status atau kata kunci pencarian tiket."
          }
          action={<ActionLink href="/user/events">Jelajahi Konser</ActionLink>}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {filtered.map((ticket) => {
            const event =
              backendEventMap[ticket.eventId] ||
              eventById(store.events, ticket.eventId);
            const codeKey = `code:${ticket.id}`;
            const qrKey = `qr:${ticket.id}`;
            const detailHref = ticket.isBackend
              ? `/user/tickets/${ticket.id}?orderId=${encodeURIComponent(ticket.orderId)}`
              : `/user/tickets/${ticket.id}`;
            return (
              <article key={ticket.id} className="cg-eticket-stub">
                <div className="cg-eticket-main flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge
                        tone={
                          ticket.revoked
                            ? "danger"
                            : ticket.usedAt
                              ? "warn"
                              : "success"
                        }
                      >
                        {ticket.revoked
                          ? "Dicabut"
                          : ticket.usedAt
                            ? "Sudah Check-In"
                            : "Aktif • Siap Pindai"}
                      </Badge>
                      <button
                        type="button"
                        onClick={() => copyValue(codeKey, ticket.code)}
                        title="Salin kode tiket"
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--bg-cream-secondary)] px-2.5 py-1 font-mono text-[11px] font-bold text-[var(--accent-terracotta)] transition hover:bg-[var(--bg-cream-muted)]"
                      >
                        {ticket.code}
                        {copiedKey === codeKey ? (
                          <Check size={12} />
                        ) : (
                          <Copy size={12} />
                        )}
                      </button>
                    </div>
                    <h2 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
                      {event?.title || "Pertunjukan Concert-Go"}
                    </h2>
                    <div className="space-y-1 text-xs text-[var(--brown-cocoa)]">
                      <p className="flex items-center gap-1.5">
                        <MapPin
                          size={13}
                          className="shrink-0 text-[var(--accent-caramel)]"
                        />
                        {event ? `${event.venue}, ${event.city}` : "Venue Resmi"}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Calendar
                          size={13}
                          className="shrink-0 text-[var(--accent-caramel)]"
                        />
                        {event
                          ? `${fullDate(event.eventDate)} · ${event.time}`
                          : "-"}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t border-dashed border-[var(--border-subtle)] pt-3 text-xs">
                    <div>
                      <span className="block text-[10px] uppercase text-[var(--brown-mocha)]">
                        Pemegang Tiket
                      </span>
                      <strong className="break-all text-[var(--brown-espresso)]">
                        {ticket.holder}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase text-[var(--brown-mocha)]">
                        Kategori Kursi
                      </span>
                      <strong className="text-[var(--brown-espresso)]">
                        {ticket.tier}
                      </strong>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="font-mono text-[11px] text-[var(--brown-mocha)]">
                      {ticket.usedAt
                        ? `Check-in: ${dateTime(ticket.usedAt)}`
                        : `Order ${ticket.orderCode}`}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {ticket.isBackend && (
                        <button
                          type="button"
                          onClick={() => copyValue(qrKey, ticket.qrValue)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-cream-secondary)] px-3 py-1.5 font-mono text-[11px] font-bold text-[var(--brown-espresso)] hover:bg-[var(--bg-cream-muted)]"
                        >
                          {copiedKey === qrKey ? (
                            <Check size={12} />
                          ) : (
                            <Copy size={12} />
                          )}
                          {copiedKey === qrKey ? "Tersalin" : "QR Token"}
                        </button>
                      )}
                      <ActionLink href={detailHref} secondary>
                        Lihat &amp; Cetak
                      </ActionLink>
                    </div>
                  </div>
                </div>

                <div className="cg-eticket-qr-pane">
                  <div className="mb-2 rounded-xl bg-[var(--bg-cream-primary)] p-2.5">
                    <QRCodeSVG
                      value={ticket.qrValue}
                      size={96}
                      bgColor="#FAF6F0"
                      fgColor="#2A1C14"
                    />
                  </div>
                  <small className="font-mono text-[10px] tracking-widest text-[var(--accent-gold)]">
                    SCAN AT GATE
                  </small>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-secondary)]/80 p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-terracotta)]">
          <ShieldCheck size={16} /> Panduan Check-In Gerbang Venue
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-4 text-xs text-[var(--brown-cocoa)]">
            <strong className="block font-serif text-base text-[var(--brown-espresso)]">
              1. Hadir 30 Menit Lebih Awal
            </strong>
            <p className="mt-1 leading-relaxed">
              Naikkan kecerahan layar ponsel Anda saat antre di gerbang agar
              pemindaian QR berlangsung dalam hitungan detik.
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-4 text-xs text-[var(--brown-cocoa)]">
            <strong className="block font-serif text-base text-[var(--brown-espresso)]">
              2. Bawa Identitas Resmi
            </strong>
            <p className="mt-1 leading-relaxed">
              Siapkan KTP/SIM/Paspor sesuai nama pemegang tiket yang tertera
              pada boarding pass E-Ticket Anda.
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-4 text-xs text-[var(--brown-cocoa)]">
            <strong className="block font-serif text-base text-[var(--brown-espresso)]">
              3. Jaga Kerahasiaan Kode QR
            </strong>
            <p className="mt-1 leading-relaxed">
              Jangan bagikan tangkapan layar kode QR ke media sosial karena
              sistem gerbang otomatis menolak pemindaian ganda.
            </p>
          </div>
        </div>
      </section>
    </UserShell>
  );
}

export function TicketDetailView({
  id,
  orderId,
}: {
  id: string;
  orderId?: string;
}) {
  const ready = usePlatformReady();
  const store = usePlatformStore();
  const isBackendTicket = isUuid(id);
  const [backendTicket, setBackendTicket] =
    useState<UnifiedWalletTicket | null>(null);
  const [backendEvent, setBackendEvent] = useState<PlatformEvent | null>(null);
  const [loadingBackend, setLoadingBackend] = useState(() => isBackendTicket);
  const [copiedToken, setCopiedToken] = useState(false);

  useEffect(() => {
    if (!isBackendTicket) {
      setBackendTicket(null);
      setBackendEvent(null);
      setLoadingBackend(false);
      return;
    }
    let active = true;
    setLoadingBackend(true);

    async function load() {
      try {
        let matchedOrder: OrderDetailResponse | null = null;
        if (orderId && isUuid(orderId)) {
          const res = await orderService.getOrderDetail(orderId);
          if (res.data?.tickets?.some((t) => t.id === id)) {
            matchedOrder = res.data;
          }
        }
        if (!matchedOrder) {
          const listRes = await orderService.getMyOrders({
            status: "PAID",
            limit: 50,
          });
          const summaries = Array.isArray(listRes.data) ? listRes.data : [];
          for (const summary of summaries) {
            const detailRes = await orderService
              .getOrderDetail(summary.id)
              .catch(() => null);
            if (detailRes?.data?.tickets?.some((t) => t.id === id)) {
              matchedOrder = detailRes.data;
              break;
            }
          }
        }
        if (!active || !matchedOrder) return;
        const flat = flattenBackendOrderTickets([matchedOrder]);
        const found = flat.find((t) => t.id === id) || null;
        setBackendTicket(found);
        if (found) {
          const evRes = await eventService
            .getEventById(found.eventId)
            .catch(() => null);
          if (active && evRes?.data) {
            setBackendEvent(mapBackendEventDetail(evRes.data, []));
          }
        }
      } catch {
        if (active) setBackendTicket(null);
      } finally {
        if (active) setLoadingBackend(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [id, isBackendTicket, orderId]);

  if (!ready || loadingBackend) {
    return (
      <UserShell>
        <Loading />
      </UserShell>
    );
  }

  const localTicket = store.tickets.find((t) => t.id === id);
  const ticket: UnifiedWalletTicket | null = isBackendTicket
    ? backendTicket
    : localTicket
      ? {
          id: localTicket.id,
          orderId: localTicket.orderId,
          orderCode: localTicket.orderId,
          eventId: localTicket.eventId,
          code: localTicket.code,
          qrValue: localTicket.code,
          holder: localTicket.holder,
          tier: localTicket.seatLabel
            ? `${localTicket.tier} · Kursi ${localTicket.seatLabel}`
            : localTicket.tier,
          usedAt: localTicket.usedAt,
          isBackend: false,
        }
      : null;

  if (!ticket) {
    return (
      <UserShell>
        <Empty
          title="E-Ticket tidak ditemukan"
          description="Periksa kembali daftar E-Ticket Anda di halaman Dompet Tiket."
          action={
            <ActionLink href="/user/tickets">Kembali ke E-Ticket</ActionLink>
          }
        />
      </UserShell>
    );
  }

  const event = backendEvent || eventById(store.events, ticket.eventId);

  return (
    <UserShell>
      <div className="no-print">
        <EditorialPageHero
          eyebrow="Boarding Pass Konser"
          title={event?.title || "Detail E-Ticket"}
          description={`Kode tiket ${ticket.code} · Atas nama ${ticket.holder}`}
          back={{ href: "/user/tickets", label: "Kembali ke Dompet E-Ticket" }}
          action={
            <div className="flex flex-wrap gap-2">
              {ticket.isBackend && (
                <Button
                  tone="secondary"
                  onClick={() => {
                    navigator.clipboard
                      ?.writeText(ticket.qrValue)
                      .catch(() => {});
                    setCopiedToken(true);
                    setTimeout(() => setCopiedToken(false), 2200);
                  }}
                >
                  {copiedToken ? <Check size={15} /> : <Copy size={15} />}
                  {copiedToken ? "QR Token Tersalin" : "Salin QR Token"}
                </Button>
              )}
              <Button tone="caramel" onClick={() => window.print()}>
                <Printer size={15} /> Cetak E-Ticket
              </Button>
            </div>
          }
        />
      </div>

      <div className="mx-auto max-w-3xl">
        <article className="cg-eticket-stub">
          <div className="cg-eticket-main space-y-5 p-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge
                tone={
                  ticket.revoked
                    ? "danger"
                    : ticket.usedAt
                      ? "warn"
                      : "success"
                }
              >
                {ticket.revoked
                  ? "Dicabut"
                  : ticket.usedAt
                    ? "Sudah Digunakan"
                    : "Aktif • Siap Pindai"}
              </Badge>
              <span className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-[var(--accent-terracotta)]">
                <Ticket size={14} /> {ticket.code}
              </span>
            </div>

            <div>
              <h2 className="font-serif text-2xl font-bold text-[var(--brown-espresso)]">
                {event?.title || "Pertunjukan Concert-Go"}
              </h2>
              <p className="mt-1 text-sm text-[var(--brown-mocha)]">
                {event?.artist}
              </p>
            </div>

            <div className="grid gap-4 border-y border-dashed border-[var(--border-strong)] py-4 text-sm sm:grid-cols-2">
              <div>
                <span className="block text-[11px] uppercase tracking-wider text-[var(--brown-mocha)]">
                  Tanggal &amp; Waktu
                </span>
                <strong>
                  {event ? `${fullDate(event.eventDate)} · ${event.time}` : "-"}
                </strong>
              </div>
              <div>
                <span className="block text-[11px] uppercase tracking-wider text-[var(--brown-mocha)]">
                  Venue
                </span>
                <strong>
                  {event ? `${event.venue}, ${event.city}` : "-"}
                </strong>
              </div>
              <div>
                <span className="block text-[11px] uppercase tracking-wider text-[var(--brown-mocha)]">
                  Pemegang Tiket
                </span>
                <strong className="break-all">{ticket.holder}</strong>
              </div>
              <div>
                <span className="block text-[11px] uppercase tracking-wider text-[var(--brown-mocha)]">
                  Kategori Zona
                </span>
                <strong>{ticket.tier}</strong>
              </div>
            </div>

            <p className="text-xs text-[var(--brown-mocha)]">
              Harap hadir 30 menit sebelum pintu gerbang dibuka dan siapkan kartu
              identitas resmi yang sesuai dengan nama pemegang tiket.
            </p>
          </div>

          <div className="cg-eticket-qr-pane p-7">
            <div className="mb-3 rounded-2xl bg-[var(--bg-cream-primary)] p-3.5">
              <QRCodeSVG
                value={ticket.qrValue}
                size={140}
                bgColor="#FAF6F0"
                fgColor="#2A1C14"
              />
            </div>
            <p className="font-mono text-xs font-bold tracking-wider text-[var(--accent-gold)]">
              {ticket.code}
            </p>
            <small className="mt-1 text-[10px] text-[#FAF6F0]/70">
              {ticket.usedAt
                ? `Dipindai ${dateTime(ticket.usedAt)}`
                : "Validasi Resmi Gerbang"}
            </small>
          </div>
        </article>
      </div>
    </UserShell>
  );
}
