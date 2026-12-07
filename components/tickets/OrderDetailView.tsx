"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  MapPin,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import {
  dateTime,
  eventById,
  fullDate,
  money,
  orderStatus,
} from "@/lib/domain/model";
import { mapBackendEventDetail } from "@/lib/backend-events";
import { eventService } from "@/services/event.service";
import { orderService } from "@/services/order.service";
import {
  isUuid,
  parseDecimal,
  type OrderDetailResponse,
} from "@/types/order.types";
import type { OrderStatus, PlatformEvent } from "@/lib/domain/types";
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

function mapBackendDetailStatus(order: OrderDetailResponse): OrderStatus {
  const upper = (order.status || "").toUpperCase();
  if (upper === "PAID") return "paid";
  if (upper === "CANCELLED") return "cancelled";
  if (upper === "EXPIRED") return "expired";
  if (Date.parse(order.expiresAt) <= Date.now()) return "expired";
  return "pending";
}

export function OrderDetailView({
  id,
  midtransStatus,
  midtransStatusCode,
}: {
  id: string;
  midtransStatus?: string;
  midtransStatusCode?: string;
}) {
  const ready = usePlatformReady();
  const store = usePlatformStore();
  const fb = useFeedback();
  const isBackendOrder = isUuid(id);
  const [backendOrder, setBackendOrder] = useState<OrderDetailResponse | null>(
    null,
  );
  const [backendEvent, setBackendEvent] = useState<PlatformEvent | null>(null);
  const [loadingBackend, setLoadingBackend] = useState(() => isBackendOrder);
  const [busyAction, setBusyAction] = useState<
    "" | "pay" | "cancel" | "sync"
  >("");
  const [copiedTicketId, setCopiedTicketId] = useState<string | null>(null);
  const handledCallbackRef = useRef(false);
  const burstPollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  useClock(5000);

  const fetchBackendOrder = useCallback(
    async (silent = false) => {
      if (!isBackendOrder) return;
      if (!silent) setLoadingBackend(true);
      try {
        const res = await orderService.getOrderDetail(id);
        if (res.data) {
          setBackendOrder(res.data);
          try {
            const evRes = await eventService.getEventById(res.data.eventId);
            if (evRes.data) {
              setBackendEvent(mapBackendEventDetail(evRes.data, []));
            }
          } catch {
            // Event metadata enrichment is optional.
          }
        }
      } catch (error) {
        if (!silent) {
          fb.fail(error);
          setBackendOrder(null);
        }
      } finally {
        if (!silent) setLoadingBackend(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id, isBackendOrder],
  );

  useEffect(() => {
    if (!isBackendOrder) {
      setBackendOrder(null);
      setBackendEvent(null);
      setLoadingBackend(false);
      return;
    }
    void fetchBackendOrder(false);
  }, [isBackendOrder, fetchBackendOrder]);

  const triggerBurstSync = useCallback(() => {
    if (burstPollRef.current) clearInterval(burstPollRef.current);
    let attempts = 0;
    void fetchBackendOrder(true);
    burstPollRef.current = setInterval(() => {
      attempts += 1;
      void fetchBackendOrder(true);
      if (attempts >= 5 && burstPollRef.current) {
        clearInterval(burstPollRef.current);
        burstPollRef.current = null;
      }
    }, 3000);
  }, [fetchBackendOrder]);

  useEffect(() => {
    return () => {
      if (burstPollRef.current) {
        clearInterval(burstPollRef.current);
        burstPollRef.current = null;
      }
    };
  }, []);

  // Show contextual banner and run burst sync when returning from Midtrans redirect URL.
  useEffect(() => {
    if (!isBackendOrder || !midtransStatus || handledCallbackRef.current) return;
    handledCallbackRef.current = true;
    const normalized = midtransStatus.trim().toLowerCase();
    if (normalized === "settlement" || normalized === "capture") {
      fb.ok(
        "Pembayaran berhasil di Midtrans! Sedang menyinkronkan status pesanan dan menerbitkan E-Ticket QR...",
      );
      triggerBurstSync();
    } else if (normalized === "pending") {
      fb.ok(
        "Pembayaran Anda tercatat menunggu penyelesaian (pending) di Midtrans. Selesaikan pembayaran lalu klik Cek Status Pembayaran.",
      );
      triggerBurstSync();
    } else if (
      normalized === "deny" ||
      normalized === "cancel" ||
      normalized === "expire" ||
      normalized === "failure"
    ) {
      fb.fail(
        new Error(
          `Pembayaran Midtrans berstatus ${normalized.toUpperCase()}${midtransStatusCode ? ` (kode ${midtransStatusCode})` : ""}.`,
        ),
      );
      void fetchBackendOrder(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBackendOrder, midtransStatus, midtransStatusCode]);

  // Auto-poll backend order status while PENDING so Midtrans webhook updates show up automatically.
  useEffect(() => {
    if (!isBackendOrder || !backendOrder) return;
    if (mapBackendDetailStatus(backendOrder) !== "pending") return;
    const timer = setInterval(() => {
      void fetchBackendOrder(true);
    }, 10000);
    return () => clearInterval(timer);
  }, [isBackendOrder, backendOrder, fetchBackendOrder]);

  function copyQRToken(ticketId: string, token: string) {
    navigator.clipboard?.writeText(token).catch(() => {});
    setCopiedTicketId(ticketId);
    setTimeout(
      () => setCopiedTicketId((cur) => (cur === ticketId ? null : cur)),
      2200,
    );
  }

  if (!ready || loadingBackend) {
    return (
      <UserShell>
        <Loading />
      </UserShell>
    );
  }

  if (isBackendOrder) {
    if (!backendOrder) {
      return (
        <UserShell>
          <Empty
            title="Pesanan tidak ditemukan"
            description="Pesanan tidak ditemukan atau Anda belum masuk dengan akun pemilik pesanan ini."
            action={
              <ActionLink href="/user/orders">Kembali ke Pesanan</ActionLink>
            }
          />
        </UserShell>
      );
    }

    const status = mapBackendDetailStatus(backendOrder);
    const payment = backendOrder.payment;
    const tickets = backendOrder.tickets || [];
    const totalQty = backendOrder.items.reduce((sum, i) => sum + i.quantity, 0);
    const isMidtrans =
      (payment?.provider || "").toLowerCase() === "midtrans" &&
      Boolean(payment?.paymentUrl);
    const isMockProvider = (payment?.provider || "").toLowerCase() === "mock";

    const statusText =
      status === "paid"
        ? "Lunas"
        : status === "pending"
          ? "Menunggu Pembayaran"
          : status === "expired"
            ? "Kedaluwarsa"
            : "Dibatalkan";

    const itemNameById = new Map(
      backendOrder.items.map((item) => [
        item.id,
        `${item.ticketTypeName} · ${item.pricingPhaseName}`,
      ]),
    );

    async function handleBackendMockPay() {
      fb.clear();
      setBusyAction("pay");
      try {
        const res = await orderService.mockPayOrder(backendOrder!.id);
        if (res.data) setBackendOrder(res.data);
        fb.ok(
          "Pembayaran mock berhasil dikonfirmasi! E-Ticket QR terenkripsi sudah terbit.",
        );
      } catch (error) {
        fb.fail(error);
      } finally {
        setBusyAction("");
      }
    }

    async function handleBackendCancel() {
      fb.clear();
      setBusyAction("cancel");
      try {
        const res = await orderService.cancelOrder(backendOrder!.id);
        if (res.data) setBackendOrder(res.data);
        fb.ok("Pesanan dibatalkan dan kuota kursi telah dilepaskan.");
      } catch (error) {
        fb.fail(error);
      } finally {
        setBusyAction("");
      }
    }

    async function handleSyncStatus() {
      fb.clear();
      setBusyAction("sync");
      try {
        const res = await orderService.getOrderDetail(backendOrder!.id);
        if (res.data) {
          setBackendOrder(res.data);
          if (res.data.status === "PAID") {
            fb.ok("Pembayaran terverifikasi! E-Ticket QR Anda sudah terbit.");
          } else {
            fb.ok(`Status pesanan saat ini: ${res.data.status}.`);
          }
        }
      } catch (error) {
        fb.fail(error);
      } finally {
        setBusyAction("");
      }
    }

    return (
      <UserShell>
        <EditorialPageHero
          eyebrow={`Invoice · ${backendOrder.orderCode}`}
          title={backendEvent?.title || "Detail Pesanan"}
          description={`${totalQty} tiket · Metode ${payment?.paymentMethod || "-"} · Gateway ${(payment?.provider || "midtrans").toUpperCase()}`}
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
              <span>Pesanan Dibuat · {dateTime(backendOrder.createdAt)}</span>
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
            {backendEvent && (
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-secondary)]/70 p-4 text-xs text-[var(--brown-cocoa)]">
                <p className="font-serif text-base font-bold text-[var(--brown-espresso)]">
                  {backendEvent.title}
                </p>
                <div className="mt-2 flex flex-wrap gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar
                      size={13}
                      className="text-[var(--accent-caramel)]"
                    />
                    {fullDate(backendEvent.eventDate)} · {backendEvent.time}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin
                      size={13}
                      className="text-[var(--accent-caramel)]"
                    />
                    {backendEvent.venue}, {backendEvent.city}
                  </span>
                </div>
              </div>
            )}

            <h2 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
              Rincian Pembayaran
            </h2>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-[var(--brown-mocha)]">Kode Pesanan</dt>
                <dd className="font-mono font-bold">
                  {backendOrder.orderCode}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--brown-mocha)]">Email Pembeli</dt>
                <dd className="font-mono text-xs">{backendOrder.buyerEmail}</dd>
              </div>
              {backendOrder.items.map((item) => (
                <div key={item.id} className="flex justify-between gap-4">
                  <dt className="text-[var(--brown-mocha)]">
                    {item.ticketTypeName} · {item.pricingPhaseName} (
                    {item.quantity}x {money(parseDecimal(item.unitPrice))})
                  </dt>
                  <dd className="shrink-0 font-mono">
                    {money(parseDecimal(item.subtotal))}
                  </dd>
                </div>
              ))}
              <div className="flex justify-between">
                <dt className="text-[var(--brown-mocha)]">Biaya Layanan (5%)</dt>
                <dd className="font-mono">
                  {money(parseDecimal(backendOrder.platformFeeAmount))}
                </dd>
              </div>
              {parseDecimal(backendOrder.discountAmount) > 0 && (
                <div className="flex justify-between font-semibold text-[var(--status-sage)]">
                  <dt>Diskon</dt>
                  <dd className="font-mono">
                    -{money(parseDecimal(backendOrder.discountAmount))}
                  </dd>
                </div>
              )}
              <div className="flex justify-between border-t border-dashed border-[var(--border-strong)] pt-3 text-base font-bold">
                <dt>Total Pembayaran</dt>
                <dd className="font-mono">
                  {money(parseDecimal(backendOrder.totalAmount))}
                </dd>
              </div>
            </dl>

            {status === "pending" && (
              <div className="space-y-3 rounded-2xl border border-[rgba(184,122,75,0.3)] bg-[var(--bg-cream-secondary)] p-4">
                <p className="text-xs text-[var(--brown-cocoa)]">
                  Selesaikan pembayaran sebelum{" "}
                  <strong>{dateTime(backendOrder.expiresAt)}</strong> agar
                  reservasi kursi tidak kedaluwarsa.
                </p>
                <div className="flex flex-wrap gap-3">
                  {isMidtrans && payment?.paymentUrl && (
                    <a
                      href={payment.paymentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="cg-btn cg-btn-primary"
                    >
                      Bayar via Midtrans <ExternalLink size={15} />
                    </a>
                  )}
                  {isMockProvider && (
                    <Button
                      disabled={busyAction !== ""}
                      onClick={() => void handleBackendMockPay()}
                    >
                      {busyAction === "pay"
                        ? "Memproses..."
                        : "Konfirmasi Pembayaran (Mock)"}
                    </Button>
                  )}
                  <Button
                    tone="secondary"
                    disabled={busyAction !== ""}
                    onClick={() => void handleSyncStatus()}
                  >
                    <RefreshCw
                      size={14}
                      className={busyAction === "sync" ? "animate-spin" : ""}
                    />
                    Cek Status Pembayaran
                  </Button>
                  <Button
                    tone="danger"
                    disabled={busyAction !== ""}
                    onClick={() => void handleBackendCancel()}
                  >
                    {busyAction === "cancel"
                      ? "Membatalkan..."
                      : "Batalkan Pesanan"}
                  </Button>
                </div>
                {isMidtrans && (
                  <p className="text-[11px] text-[var(--brown-mocha)]">
                    Halaman ini otomatis mengecek status pembayaran setiap 10
                    detik hingga webhook Midtrans diterima backend dan E-Ticket
                    QR terbit.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="space-y-4 lg:col-span-5">
            <h2 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
              E-Ticket Pesanan Ini ({tickets.length})
            </h2>
            {tickets.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-cream-secondary)]/70 p-6 text-sm text-[var(--brown-mocha)]">
                E-Ticket QR terenkripsi (AES-256-GCM) otomatis diterbitkan
                segera setelah pembayaran lunas.
              </div>
            ) : (
              tickets.map((ticket) => {
                const isUsed = ticket.status === "USED" || Boolean(ticket.checkedInAt);
                const isRevoked = ticket.status === "REVOKED";
                const isCopied = copiedTicketId === ticket.id;
                const tierLabel =
                  itemNameById.get(ticket.orderItemId) || "E-Ticket Resmi";
                return (
                  <article key={ticket.id} className="cg-eticket-stub">
                    <div className="cg-eticket-main space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge
                          tone={
                            isRevoked ? "danger" : isUsed ? "warn" : "success"
                          }
                        >
                          {isRevoked
                            ? "Dicabut"
                            : isUsed
                              ? "Sudah Check-In"
                              : "Aktif"}
                        </Badge>
                        <span className="font-mono text-xs font-bold text-[var(--accent-terracotta)]">
                          {ticket.ticketCode}
                        </span>
                      </div>
                      <p className="font-serif text-base font-bold">
                        {tierLabel}
                      </p>
                      <p className="text-xs text-[var(--brown-mocha)]">
                        Pemegang: {backendOrder.buyerEmail}
                      </p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <ActionLink
                          href={`/user/tickets/${ticket.id}?orderId=${encodeURIComponent(backendOrder.id)}`}
                          secondary
                        >
                          Buka Tiket
                        </ActionLink>
                        <button
                          type="button"
                          onClick={() => copyQRToken(ticket.id, ticket.qrToken)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-cream-secondary)] px-3 py-1.5 font-mono text-[11px] font-bold text-[var(--brown-espresso)] hover:bg-[var(--bg-cream-muted)]"
                        >
                          {isCopied ? <Check size={12} /> : <Copy size={12} />}
                          {isCopied ? "QR Token Tersalin" : "Salin QR Token"}
                        </button>
                      </div>
                    </div>
                    <div className="cg-eticket-qr-pane">
                      <div className="rounded-lg bg-[var(--bg-cream-primary)] p-2">
                        <QRCodeSVG
                          value={ticket.qrToken || ticket.ticketCode}
                          size={78}
                          bgColor="#FAF6F0"
                          fgColor="#2A1C14"
                        />
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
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
