"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Calendar, MapPin } from "lucide-react";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import { useSessionState } from "@/lib/session-state";
import {
  eventById,
  fullDate,
  money,
  orderStatus,
} from "@/lib/domain/model";
import { mapBackendEventDetail } from "@/lib/backend-events";
import { eventService } from "@/services/event.service";
import { orderService } from "@/services/order.service";
import {
  getAccessToken,
  getAccessTokenExpiresAt,
  refreshAccessToken,
} from "@/services/api-client";
import {
  isUuid,
  parseDecimal,
  type OrderDetailResponse,
} from "@/types/order.types";
import type { OrderStatus, PlatformEvent } from "@/lib/domain/types";
import {
  ActionLink,
  Badge,
  Empty,
  Loading,
  Message,
  UserShell,
  useClock,
  useFeedback,
} from "@/components/ui/PlatformUI";
import { EditorialPageHero } from "@/components/ui/EditorialPageHero";
import { WebsiteRatingPrompt } from "@/components/tickets/WebsiteRatingPrompt";
import { OrderProgressStepper } from "@/components/tickets/OrderProgressStepper";
import { OrderPaymentBox } from "@/components/tickets/OrderPaymentBox";
import {
  OrderTicketList,
  type OrderTicketStubItem,
} from "@/components/tickets/OrderTicketList";

function mapBackendDetailStatus(order: OrderDetailResponse): OrderStatus {
  const upper = (order.status || "").toUpperCase();
  if (upper === "PAID") return "paid";
  if (upper === "CANCELLED") return "cancelled";
  if (upper === "EXPIRED") return "expired";
  if (Date.parse(order.expiresAt) <= Date.now()) return "expired";
  return "pending";
}

function getStatusLabel(status: OrderStatus): string {
  if (status === "paid") return "Lunas";
  if (status === "pending") return "Menunggu Pembayaran";
  if (status === "expired") return "Kedaluwarsa";
  return "Dibatalkan";
}

function getAuthHeaders(includeJson = true): Record<string, string> {
  const headers: Record<string, string> = {};
  if (includeJson) {
    headers["Content-Type"] = "application/json";
  }
  const token = getAccessToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function getStatusTone(status: OrderStatus) {
  if (status === "paid") return "success" as const;
  if (status === "pending") return "warn" as const;
  if (status === "expired") return "danger" as const;
  return "neutral" as const;
}

function OrderEventBanner({ event }: { event: PlatformEvent }) {
  return (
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
  );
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
  const sessionUser = useSessionState((s) => s.user);
  const fb = useFeedback();
  const isBackendOrder = isUuid(id);

  const [backendOrder, setBackendOrder] = useState<OrderDetailResponse | null>(
    null,
  );
  const [backendEvent, setBackendEvent] = useState<PlatformEvent | null>(null);
  const [loadingBackend, setLoadingBackend] = useState(() => isBackendOrder);
  const [busyAction, setBusyAction] = useState<
    "" | "pay" | "cancel" | "sync" | "switch"
  >("");
  const [copiedTicketId, setCopiedTicketId] = useState<string | null>(null);
  const [justPaid, setJustPaid] = useState(false);
  const [showMethodSwitcher, setShowMethodSwitcher] = useState(false);
  const [backendPaymentOverride, setBackendPaymentOverride] = useState<{
    method: string;
    paymentUrl: string;
    midtransOrderId: string;
    attempt: number;
  } | null>(null);

  const prevBackendStatusRef = useRef<OrderStatus | null>(null);
  const handledCallbackRef = useRef(false);
  const localSnapInitRef = useRef<string | null>(null);
  const burstPollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  useClock(5000);

  const localOrder = !isBackendOrder
    ? store.orders.find((o) => o.id === id)
    : undefined;
  const localOrderStatus = localOrder ? orderStatus(localOrder) : null;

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
      setJustPaid(true);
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

  // Detect live transition from pending -> paid for backend orders.
  useEffect(() => {
    if (!isBackendOrder || !backendOrder) return;
    const nextStatus = mapBackendDetailStatus(backendOrder);
    if (prevBackendStatusRef.current === "pending" && nextStatus === "paid") {
      setJustPaid(true);
    }
    prevBackendStatusRef.current = nextStatus;
  }, [isBackendOrder, backendOrder]);

  // Auto-poll backend order status while PENDING.
  useEffect(() => {
    if (!isBackendOrder || !backendOrder) return;
    if (mapBackendDetailStatus(backendOrder) !== "pending") return;
    const timer = setInterval(() => {
      void fetchBackendOrder(true);
    }, 10000);
    return () => clearInterval(timer);
  }, [isBackendOrder, backendOrder, fetchBackendOrder]);

  // Auto-create Midtrans Snap link for pending local orders that don't have one yet.
  useEffect(() => {
    if (isBackendOrder || !ready || !localOrder) return;
    if (localOrderStatus !== "pending" || localOrder.paymentUrl) return;
    if (localSnapInitRef.current === localOrder.id) return;
    localSnapInitRef.current = localOrder.id;

    fetch("/api/midtrans/snap", {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({
        orderId: localOrder.id,
        amount: localOrder.total,
        customerName: localOrder.name,
        customerEmail: localOrder.email,
        paymentMethod: localOrder.method,
        attempt: localOrder.paymentAttempt || 1,
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            midtransOrderId?: string;
            token?: string;
            redirectUrl?: string;
          } | null,
        ) => {
          if (data?.redirectUrl) {
            store.updateOrderPayment(localOrder.id, {
              paymentUrl: data.redirectUrl,
              snapToken: data.token,
              midtransOrderId: data.midtransOrderId,
              paymentAttempt: localOrder.paymentAttempt || 1,
            });
          }
        },
      )
      .catch(() => {
        // User can retry via switch payment / refresh
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBackendOrder, ready, localOrder?.id, localOrderStatus, localOrder?.paymentUrl]);

  const checkLocalMidtransStatus = useCallback(
    async (silent = false) => {
      if (isBackendOrder || !localOrder) return;
      if (orderStatus(localOrder) !== "pending") return;
      const targetMidtransId = localOrder.midtransOrderId || localOrder.id;
      if (!silent) {
        fb.clear();
        setBusyAction("sync");
      }
      try {
        const res = await fetch(
          `/api/midtrans/status?orderId=${encodeURIComponent(targetMidtransId)}`,
          { cache: "no-store" },
        );
        const data = (await res.json()) as {
          transactionStatus?: string;
          fraudStatus?: string;
          error?: string;
        };
        if (!res.ok) {
          if (!silent) {
            fb.fail(new Error(data.error || "Gagal mengecek status Midtrans."));
          }
          return;
        }
        const tx = (data.transactionStatus || "pending").toLowerCase();
        const fraud = (data.fraudStatus || "").toLowerCase();
        if (
          (tx === "settlement" || tx === "capture") &&
          fraud !== "deny" &&
          fraud !== "challenge"
        ) {
          store.payOrder(localOrder.id);
          setJustPaid(true);
          fb.ok(
            "Pembayaran terverifikasi di Midtrans! E-Ticket QR Anda sudah terbit.",
          );
        } else if (!silent) {
          fb.ok(
            `Status pembayaran di Midtrans saat ini: ${tx.toUpperCase()}. Selesaikan pembayaran di halaman Midtrans lalu cek kembali.`,
          );
        }
      } catch (error) {
        if (!silent) fb.fail(error);
      } finally {
        if (!silent) setBusyAction("");
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isBackendOrder, localOrder?.id, localOrder?.midtransOrderId],
  );

  // Handle Midtrans redirect return for local orders.
  useEffect(() => {
    if (isBackendOrder || !ready || !localOrder || !midtransStatus) return;
    if (handledCallbackRef.current) return;
    handledCallbackRef.current = true;
    const normalized = midtransStatus.trim().toLowerCase();
    if (normalized === "settlement" || normalized === "capture") {
      if (orderStatus(localOrder) === "pending") {
        void checkLocalMidtransStatus(false);
      }
    } else if (normalized === "pending") {
      fb.ok(
        "Pembayaran Anda masih pending di Midtrans. Selesaikan pembayaran lalu klik Cek Status Pembayaran.",
      );
      void checkLocalMidtransStatus(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBackendOrder, ready, localOrder?.id, midtransStatus]);

  // Auto-poll Midtrans status every 10s for pending local orders.
  useEffect(() => {
    if (isBackendOrder || !ready || !localOrder) return;
    if (localOrderStatus !== "pending" || !localOrder.midtransOrderId) return;
    const timer = setInterval(() => {
      void checkLocalMidtransStatus(true);
    }, 10000);
    return () => clearInterval(timer);
  }, [
    isBackendOrder,
    ready,
    localOrder,
    localOrderStatus,
    checkLocalMidtransStatus,
  ]);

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
    const statusText = getStatusLabel(status);
    const payment = backendOrder.payment;
    const tickets = backendOrder.tickets || [];
    const totalQty = backendOrder.items.reduce((sum, i) => sum + i.quantity, 0);
    const isMidtrans =
      (payment?.provider || "").toLowerCase() === "midtrans" &&
      Boolean(payment?.paymentUrl);
    const isMockProvider = (payment?.provider || "").toLowerCase() === "mock";

    const itemNameById = new Map(
      backendOrder.items.map((item) => [
        item.id,
        `${item.ticketTypeName} · ${item.pricingPhaseName}`,
      ]),
    );

    const effectiveBackendPaymentUrl =
      backendPaymentOverride?.paymentUrl || payment?.paymentUrl || "";
    const effectiveBackendMethod =
      backendPaymentOverride?.method || payment?.paymentMethod || "-";

    async function handleBackendMockPay() {
      fb.clear();
      setBusyAction("pay");
      try {
        const res = await orderService.mockPayOrder(backendOrder!.id);
        if (res.data) {
          setBackendOrder(res.data);
          if ((res.data.status || "").toUpperCase() === "PAID") {
            setJustPaid(true);
          }
        }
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
            setJustPaid(true);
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

    async function handleBackendSwitchMethod(nextMethod: string) {
      fb.clear();
      setBusyAction("switch");
      try {
        if (
          typeof window !== "undefined" &&
          localStorage.getItem("refreshToken") &&
          (!getAccessToken() ||
            (getAccessTokenExpiresAt() > 0 &&
              getAccessTokenExpiresAt() <= Date.now() + 15000))
        ) {
          await refreshAccessToken();
        }
        const nextAttempt = (backendPaymentOverride?.attempt || 1) + 1;
        const res = await fetch("/api/midtrans/snap", {
          method: "POST",
          headers: getAuthHeaders(),
          body: JSON.stringify({
            orderId: backendOrder!.orderCode,
            amount: parseDecimal(backendOrder!.totalAmount),
            customerName: sessionUser?.name || backendOrder!.buyerEmail,
            customerEmail: backendOrder!.buyerEmail,
            paymentMethod: nextMethod,
            attempt: nextAttempt,
          }),
        });
        const data = (await res.json()) as {
          redirectUrl?: string;
          midtransOrderId?: string;
          error?: string;
        };
        if (!res.ok || !data.redirectUrl) {
          throw new Error(
            data.error || "Gagal membuat link pembayaran Midtrans baru.",
          );
        }
        setBackendPaymentOverride({
          method: nextMethod,
          paymentUrl: data.redirectUrl,
          midtransOrderId: data.midtransOrderId || backendOrder!.orderCode,
          attempt: nextAttempt,
        });
        setShowMethodSwitcher(false);
        fb.ok(
          `Metode pembayaran diubah ke ${nextMethod}. Klik Bayar via Midtrans untuk melanjutkan.`,
        );
      } catch (error) {
        fb.fail(error);
      } finally {
        setBusyAction("");
      }
    }

    const ticketStubs: OrderTicketStubItem[] = tickets.map((ticket) => {
      const isUsed = ticket.status === "USED" || Boolean(ticket.checkedInAt);
      const isRevoked = ticket.status === "REVOKED";
      return {
        id: ticket.id,
        code: ticket.ticketCode,
        qrValue: ticket.qrToken || ticket.ticketCode,
        tierLabel: itemNameById.get(ticket.orderItemId) || "E-Ticket Resmi",
        holder: backendOrder.buyerEmail,
        href: `/user/tickets/${ticket.id}?orderId=${encodeURIComponent(backendOrder.id)}`,
        status: isRevoked ? "revoked" : isUsed ? "used" : "active",
      };
    });

    return (
      <UserShell>
        <EditorialPageHero
          eyebrow={`Invoice · ${backendOrder.orderCode}`}
          title={backendEvent?.title || "Detail Pesanan"}
          description={`${totalQty} tiket · Metode ${effectiveBackendMethod} · Gateway ${(payment?.provider || "midtrans").toUpperCase()}`}
          back={{ href: "/user/orders", label: "Kembali ke Daftar Pesanan" }}
          action={<Badge tone={getStatusTone(status)}>{statusText}</Badge>}
        >
          <OrderProgressStepper
            createdAt={backendOrder.createdAt}
            status={status}
            statusText={statusText}
            ticketsCount={tickets.length}
          />
        </EditorialPageHero>

        <Message feedback={fb.feedback} onClose={fb.clear} />

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-xs lg:col-span-7">
            {backendEvent && <OrderEventBanner event={backendEvent} />}

            <h2 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
              Rincian Pembayaran
            </h2>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="shrink-0 text-[var(--brown-mocha)]">
                  Kode Pesanan
                </dt>
                <dd className="break-all text-right font-mono font-bold">
                  {backendOrder.orderCode}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="shrink-0 text-[var(--brown-mocha)]">
                  Email Pembeli
                </dt>
                <dd className="break-all text-right font-mono text-xs">
                  {backendOrder.buyerEmail}
                </dd>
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
              <OrderPaymentBox
                expiresAt={backendOrder.expiresAt}
                isMidtrans={isMidtrans}
                isMockProvider={isMockProvider}
                paymentUrl={effectiveBackendPaymentUrl}
                activeMethod={effectiveBackendMethod}
                busyAction={busyAction}
                showMethodSwitcher={showMethodSwitcher}
                onToggleMethodSwitcher={() => setShowMethodSwitcher((v) => !v)}
                onSwitchMethod={(m) => void handleBackendSwitchMethod(m)}
                onMockPay={() => void handleBackendMockPay()}
                onSyncStatus={() => void handleSyncStatus()}
                onCancel={() => void handleBackendCancel()}
              />
            )}
          </div>

          <OrderTicketList
            tickets={ticketStubs}
            emptyMessage="E-Ticket QR terenkripsi (AES-256-GCM) otomatis diterbitkan segera setelah pembayaran lunas."
            copiedTicketId={copiedTicketId}
            onCopyQR={copyQRToken}
          />
        </div>

        {status === "paid" && (
          <WebsiteRatingPrompt
            orderId={backendOrder.id}
            defaultName={
              sessionUser?.name ||
              backendOrder.buyerEmail.split("@")[0] ||
              "Penikmat Konser"
            }
            defaultCity={backendEvent?.city || "Jakarta"}
            concertTitle={
              backendEvent
                ? `${backendEvent.title}${backendEvent.venue ? ` • ${backendEvent.venue}` : ""}`
                : `Pesanan ${backendOrder.orderCode}`
            }
            ticketZone={
              backendOrder.items[0]
                ? `${backendOrder.items[0].ticketTypeName} · ${backendOrder.items[0].pricingPhaseName}`
                : "E-Ticket Resmi"
            }
            paymentMethod={
              effectiveBackendMethod ||
              (payment?.provider || "Midtrans").toUpperCase()
            }
            justPaid={justPaid}
          />
        )}
      </UserShell>
    );
  }

  const order = localOrder;
  if (!order) {
    return (
      <UserShell>
        <Empty
          title="Pesanan tidak ditemukan"
          description="Nomor pesanan ini tidak tersedia dalam riwayat Anda."
          action={
            <ActionLink href="/user/orders">Kembali ke Pesanan</ActionLink>
          }
        />
      </UserShell>
    );
  }

  const event = eventById(store.events, order.eventId);
  const status = orderStatus(order);
  const statusText = getStatusLabel(status);
  const tickets = store.tickets.filter((t) => t.orderId === order.id);

  function handleCancel() {
    fb.clear();
    try {
      store.cancelOrder(order!.id);
      fb.ok("Pesanan dibatalkan dan kuota kursi telah dilepaskan.");
    } catch (error) {
      fb.fail(error);
    }
  }

  async function handleLocalSwitchMethod(nextMethod: string) {
    fb.clear();
    setBusyAction("switch");
    try {
      const nextAttempt = (order!.paymentAttempt || 1) + 1;
      const res = await fetch("/api/midtrans/snap", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          orderId: order!.id,
          amount: order!.total,
          customerName: order!.name,
          customerEmail: order!.email,
          paymentMethod: nextMethod,
          attempt: nextAttempt,
        }),
      });
      const data = (await res.json()) as {
        redirectUrl?: string;
        token?: string;
        midtransOrderId?: string;
        error?: string;
      };
      if (!res.ok || !data.redirectUrl) {
        throw new Error(
          data.error || "Gagal membuat link pembayaran Midtrans baru.",
        );
      }
      store.updateOrderPayment(order!.id, {
        method: nextMethod,
        paymentUrl: data.redirectUrl,
        snapToken: data.token,
        midtransOrderId: data.midtransOrderId,
        paymentAttempt: nextAttempt,
      });
      setShowMethodSwitcher(false);
      fb.ok(
        `Metode pembayaran diubah ke ${nextMethod}. Link Midtrans sudah diperbarui!`,
      );
    } catch (error) {
      fb.fail(error);
    } finally {
      setBusyAction("");
    }
  }

  const localTicketStubs: OrderTicketStubItem[] = tickets.map((ticket) => ({
    id: ticket.id,
    code: ticket.code,
    qrValue: ticket.code,
    tierLabel: ticket.seatLabel
      ? `${ticket.tier} · Kursi ${ticket.seatLabel}`
      : ticket.tier,
    holder: ticket.holder,
    href: `/user/tickets/${ticket.id}`,
    status: ticket.usedAt ? "used" : "active",
  }));

  return (
    <UserShell>
      <EditorialPageHero
        eyebrow={`Invoice · ${order.id}`}
        title={event?.title || "Detail Pesanan"}
        description={`${order.qty} tiket · Metode ${order.method} · Gateway MIDTRANS`}
        back={{ href: "/user/orders", label: "Kembali ke Daftar Pesanan" }}
        action={<Badge tone={getStatusTone(status)}>{statusText}</Badge>}
      >
        <OrderProgressStepper
          createdAt={order.createdAt}
          status={status}
          statusText={statusText}
          ticketsCount={tickets.length}
        />
      </EditorialPageHero>

      <Message feedback={fb.feedback} onClose={fb.clear} />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-xs lg:col-span-7">
          {event && <OrderEventBanner event={event} />}

          <h2 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
            Rincian Pembayaran
          </h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="shrink-0 text-[var(--brown-mocha)]">
                Kode Pesanan
              </dt>
              <dd className="break-all text-right font-mono font-bold">
                {order.id}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="shrink-0 text-[var(--brown-mocha)]">
                Pemegang Tiket
              </dt>
              <dd className="text-right font-semibold">{order.name}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="shrink-0 text-[var(--brown-mocha)]">
                Email Pengiriman
              </dt>
              <dd className="break-all text-right font-mono text-xs">
                {order.email}
              </dd>
            </div>
            {order.seats && order.seats.length > 0 && (
              <div className="flex justify-between gap-3">
                <dt className="shrink-0 text-[var(--brown-mocha)]">
                  Nomor Kursi
                </dt>
                <dd className="text-right font-mono text-xs font-bold text-[var(--accent-terracotta)]">
                  {order.seats.join(", ")}
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt className="text-[var(--brown-mocha)]">
                {order.tier} ({order.qty}x {money(order.unitPrice)})
              </dt>
              <dd className="shrink-0 font-mono">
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
            <OrderPaymentBox
              expiresAt={order.expiresAt}
              isMidtrans
              paymentUrl={order.paymentUrl}
              activeMethod={order.method}
              busyAction={busyAction}
              showMethodSwitcher={showMethodSwitcher}
              onToggleMethodSwitcher={() => setShowMethodSwitcher((v) => !v)}
              onSwitchMethod={(m) => void handleLocalSwitchMethod(m)}
              onGenerateMissingLink={() =>
                void handleLocalSwitchMethod(order.method)
              }
              onSyncStatus={() => void checkLocalMidtransStatus(false)}
              onCancel={handleCancel}
            />
          )}
        </div>

        <OrderTicketList
          tickets={localTicketStubs}
          emptyMessage="E-Ticket QR otomatis diterbitkan segera setelah pembayaran terverifikasi lunas di Midtrans."
          copiedTicketId={copiedTicketId}
          onCopyQR={copyQRToken}
        />
      </div>

      {status === "paid" && (
        <WebsiteRatingPrompt
          orderId={order.id}
          defaultName={order.name || sessionUser?.name || "Penikmat Konser"}
          defaultCity={event?.city || "Jakarta"}
          concertTitle={
            event
              ? `${event.title}${event.venue ? ` • ${event.venue}` : ""}`
              : `Pesanan ${order.id}`
          }
          ticketZone={order.tier}
          paymentMethod={order.method}
          justPaid={justPaid}
        />
      )}
    </UserShell>
  );
}
