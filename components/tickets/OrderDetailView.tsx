"use client";

import { QRCodeSVG } from "qrcode.react";
import { Calendar, CheckCircle2, Clock, MapPin, ShieldCheck } from "lucide-react";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import {
  dateTime,
  eventById,
  fullDate,
  money,
  orderStatus,
} from "@/lib/domain/model";
import {
  ActionLink,
  Badge,
  Button,
  Empty,
  Loading,
  Message,
  UserShell,
  useClock,
  useFeedback,
} from "@/components/ui/PlatformUI";
import { EditorialPageHero } from "@/components/ui/EditorialPageHero";

export function OrderDetailView({ id }: { id: string }) {
  const ready = usePlatformReady();
  const store = usePlatformStore();
  const fb = useFeedback();
  useClock(5000);

  if (!ready) {
    return (
      <UserShell>
        <Loading />
      </UserShell>
    );
  }

  const order = store.orders.find((o) => o.id === id);
  if (!order) {
    return (
      <UserShell>
        <Empty
          title="Pesanan tidak ditemukan"
          description="Nomor pesanan ini tidak tersedia dalam riwayat Anda."
          action={<ActionLink href="/user/orders">Kembali ke Pesanan</ActionLink>}
        />
      </UserShell>
    );
  }

  const event = eventById(store.events, order.eventId);
  const status = orderStatus(order);
  const tickets = store.tickets.filter((t) => t.orderId === order.id);

  function handlePay() {
    fb.clear();
    try {
      store.payOrder(order!.id);
      fb.ok("Pembayaran berhasil dikonfirmasi! E-Ticket QR Anda sudah terbit.");
    } catch (error) {
      fb.fail(error);
    }
  }

  function handleCancel() {
    fb.clear();
    try {
      store.cancelOrder(order!.id);
      fb.ok("Pesanan dibatalkan dan kuota kursi telah dilepaskan.");
    } catch (error) {
      fb.fail(error);
    }
  }

  const statusText =
    status === "paid"
      ? "Lunas"
      : status === "pending"
        ? "Menunggu Pembayaran"
        : status === "expired"
          ? "Kedaluwarsa"
          : "Dibatalkan";

  return (
    <UserShell>
      <EditorialPageHero
        eyebrow={`Invoice · ${order.id}`}
        title={event?.title || "Detail Pesanan"}
        description={`${order.qty}x ${order.tier} · Metode pembayaran ${order.method}`}
        back={{ href: "/user/orders", label: "Kembali ke Daftar Pesanan" }}
        action={
          <Badge
            tone={
              status === "paid"
                ? "success"
                : status === "pending"
                  ? "warn"
                  : status === "expired"
                    ? "danger"
                    : "neutral"
            }
          >
            {statusText}
          </Badge>
        }
      >
        <ol className="grid gap-2.5 border-t border-[#FAF6F0]/15 pt-4 text-xs sm:grid-cols-3">
          <li className="flex items-center gap-2.5 rounded-xl bg-[#FAF6F0]/10 px-3.5 py-2.5 text-[#FAF6F0]">
            <CheckCircle2 size={16} className="shrink-0 text-[#D4A977]" />
            <span>Pesanan Dibuat · {dateTime(order.createdAt)}</span>
          </li>
          <li
            className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 ${
              status === "paid"
                ? "bg-[#FAF6F0]/10 text-[#FAF6F0]"
                : status === "pending"
                  ? "border border-[#D4A977]/45 bg-[#D4A977]/20 font-semibold text-[#FAF6F0]"
                  : "bg-[#FAF6F0]/[0.06] text-[#FAF6F0]/65"
            }`}
          >
            <Clock size={16} className="shrink-0 text-[#D4A977]" />
            <span>
              {status === "paid"
                ? "Pembayaran Terverifikasi"
                : status === "pending"
                  ? "Menunggu Konfirmasi Bayar"
                  : statusText}
            </span>
          </li>
          <li
            className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 ${
              status === "paid"
                ? "border border-[#D4A977]/45 bg-[#D4A977]/20 font-semibold text-[#FAF6F0]"
                : "bg-[#FAF6F0]/[0.06] text-[#FAF6F0]/65"
            }`}
          >
            <ShieldCheck size={16} className="shrink-0 text-[#D4A977]" />
            <span>
              {tickets.length > 0
                ? `${tickets.length} E-Ticket QR Terbit`
                : "E-Ticket Terbit Setelah Lunas"}
            </span>
          </li>
        </ol>
      </EditorialPageHero>

      <Message feedback={fb.feedback} onClose={fb.clear} />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-xs lg:col-span-7">
          {event && (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-secondary)]/70 p-4 text-xs text-[var(--brown-cocoa)]">
              <p className="font-serif text-base font-bold text-[var(--brown-espresso)]">
                {event.title}
              </p>
              <div className="mt-2 flex flex-wrap gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar size={13} className="text-[var(--accent-caramel)]" />
                  {fullDate(event.eventDate)} · {event.time}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={13} className="text-[var(--accent-caramel)]" />
                  {event.venue}, {event.city}
                </span>
              </div>
            </div>
          )}

          <h2 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
            Rincian Pembayaran
          </h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-[var(--brown-mocha)]">Pemegang Tiket</dt>
              <dd className="font-semibold">{order.name}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--brown-mocha)]">Email Pengiriman</dt>
              <dd className="font-mono text-xs">{order.email}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--brown-mocha)]">
                Harga Tiket ({order.qty}x {money(order.unitPrice)})
              </dt>
              <dd className="font-mono">
                {money(order.unitPrice * order.qty)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--brown-mocha)]">Biaya Layanan (5%)</dt>
              <dd className="font-mono">{money(order.fee)}</dd>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between font-semibold text-[var(--status-sage)]">
                <dt>Diskon Promo ({order.promoCode || "COKLAT10"})</dt>
                <dd className="font-mono">-{money(order.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-dashed border-[var(--border-strong)] pt-3 text-base font-bold">
              <dt>Total Pembayaran</dt>
              <dd className="font-mono">{money(order.total)}</dd>
            </div>
          </dl>

          {status === "pending" && (
            <div className="space-y-3 rounded-2xl border border-[rgba(184,122,75,0.3)] bg-[var(--bg-cream-secondary)] p-4">
              <p className="text-xs text-[var(--brown-cocoa)]">
                Selesaikan pembayaran sebelum{" "}
                <strong>{dateTime(order.expiresAt)}</strong> agar reservasi
                kursi tidak kedaluwarsa.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button onClick={handlePay}>
                  Konfirmasi Pembayaran Sekarang
                </Button>
                <Button tone="danger" onClick={handleCancel}>
                  Batalkan Pesanan
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4 lg:col-span-5">
          <h2 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
            E-Ticket Pesanan Ini ({tickets.length})
          </h2>
          {tickets.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-cream-secondary)]/70 p-6 text-sm text-[var(--brown-mocha)]">
              E-Ticket QR otomatis diterbitkan segera setelah pembayaran lunas.
            </div>
          ) : (
            tickets.map((ticket) => (
              <article key={ticket.id} className="cg-eticket-stub">
                <div className="cg-eticket-main space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={ticket.usedAt ? "warn" : "success"}>
                      {ticket.usedAt ? "Sudah Check-In" : "Aktif"}
                    </Badge>
                    <span className="font-mono text-xs font-bold text-[var(--accent-terracotta)]">
                      {ticket.code}
                    </span>
                  </div>
                  <p className="font-serif text-base font-bold">
                    {ticket.tier}
                  </p>
                  <p className="text-xs text-[var(--brown-mocha)]">
                    Pemegang: {ticket.holder}
                  </p>
                  <ActionLink href={`/user/tickets/${ticket.id}`} secondary>
                    Buka Tiket
                  </ActionLink>
                </div>
                <div className="cg-eticket-qr-pane">
                  <div className="rounded-lg bg-[var(--bg-cream-primary)] p-2">
                    <QRCodeSVG
                      value={ticket.code}
                      size={78}
                      bgColor="#FAF6F0"
                      fgColor="#2A1C14"
                    />
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </UserShell>
  );
}
