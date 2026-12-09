"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, MapPin } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { usePlatformStore } from "@/lib/store/platformStore";
import { eventById, money } from "@/lib/domain/model";
import {
  hasBackendSession,
  mapBackendEventListItem,
} from "@/lib/backend-events";
import { eventService } from "@/services/event.service";
import { orderService } from "@/services/order.service";
import {
  parseDecimal,
  type OrderDetailResponse,
} from "@/types/order.types";
import type { PlatformEvent } from "@/lib/domain/types";

interface ModalTicketItem {
  id: string;
  eventId: string;
  code: string;
  qrValue: string;
  holder: string;
  tier: string;
  method: string;
  total: number;
  usedAt: string | null;
}

export function TicketWalletModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const localTickets = usePlatformStore((s) => s.tickets);
  const localOrders = usePlatformStore((s) => s.orders);
  const localEvents = usePlatformStore((s) => s.events);

  const [backendTickets, setBackendTickets] = useState<ModalTicketItem[] | null>(
    null,
  );
  const [backendEventMap, setBackendEventMap] = useState<
    Record<string, PlatformEvent>
  >({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (!hasBackendSession()) {
      setBackendTickets(null);
      return;
    }
    let active = true;
    setLoading(true);
    Promise.all([
      orderService.getMyOrders({ status: "PAID", limit: 50 }),
      eventService.getEvents({ limit: 50 }).catch(() => ({ data: [] })),
    ])
      .then(async ([ordersRes, eventsRes]) => {
        if (!active) return;
        const paidSummaries = Array.isArray(ordersRes.data)
          ? ordersRes.data
          : [];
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
        const flattened: ModalTicketItem[] = [];
        for (const ord of validDetails) {
          const itemMap = new Map(
            ord.items.map((i) => [
              i.id,
              `${i.ticketTypeName} · ${i.pricingPhaseName}`,
            ]),
          );
          for (const tk of ord.tickets || []) {
            flattened.push({
              id: tk.id,
              eventId: ord.eventId,
              code: tk.ticketCode,
              qrValue: tk.qrToken || tk.ticketCode,
              holder: ord.buyerEmail,
              tier: itemMap.get(tk.orderItemId) || "E-Ticket Resmi",
              method: ord.payment?.paymentMethod || "Midtrans",
              total: parseDecimal(ord.totalAmount),
              usedAt:
                tk.checkedInAt ||
                (tk.status === "USED" ? ord.updatedAt : null),
            });
          }
        }
        const evMap: Record<string, PlatformEvent> = {};
        if (Array.isArray(eventsRes.data)) {
          for (const ev of eventsRes.data) {
            evMap[ev.id] = mapBackendEventListItem(ev);
          }
        }
        if (active) {
          setBackendTickets(flattened);
          setBackendEventMap(evMap);
        }
      })
      .catch(() => {
        if (active) setBackendTickets(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  if (!open) return null;

  const backendList = backendTickets || [];
  const backendIdSet = new Set(backendList.map((t) => t.id));
  const localList: ModalTicketItem[] = localTickets
    .filter((t) => !backendIdSet.has(t.id))
    .map((t) => {
      const ord = localOrders.find((o) => o.id === t.orderId);
      return {
        id: t.id,
        eventId: t.eventId,
        code: t.code,
        qrValue: t.code,
        holder: t.holder,
        tier: t.seatLabel ? `${t.tier} · Kursi ${t.seatLabel}` : t.tier,
        method: ord?.method || "QRIS",
        total: ord?.total ?? 0,
        usedAt: t.usedAt,
      };
    });
  const tickets: ModalTicketItem[] = [...backendList, ...localList];

  return (
    <div
      className="cg-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticketsModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cg-modal-shell cg-modal-narrow">
        <button
          type="button"
          className="cg-modal-close"
          onClick={onClose}
          aria-label="Tutup tiket saya"
        >
          ✕
        </button>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-end",
            justifyContent: "space-between",
            gap: "0.75rem",
            marginBottom: "1.25rem",
            paddingRight: "2.5rem",
          }}
        >
          <div>
            <span className="cg-section-kicker">Dompet Digital</span>
            <h2
              id="ticketsModalTitle"
              style={{
                margin: "0 0 0.25rem",
                fontFamily: "var(--font-serif)",
                fontSize: "1.75rem",
                fontWeight: 700,
              }}
            >
              Tiket Saya
            </h2>
            <p
              style={{
                margin: 0,
                fontSize: "0.88rem",
                color: "var(--brown-mocha)",
              }}
            >
              Tunjukkan kode QR di gerbang masuk venue 30 menit sebelum acara
              dimulai.
            </p>
          </div>
          <Link
            href="/user/tickets"
            onClick={onClose}
            className="cg-btn cg-btn-secondary cg-btn-sm"
          >
            Buka Halaman Penuh →
          </Link>
        </div>

        {loading ? (
          <div
            style={{
              textAlign: "center",
              padding: "2.5rem 1.25rem",
              borderRadius: 16,
              background: "var(--bg-cream-secondary)",
            }}
          >
            <p style={{ margin: 0, color: "var(--brown-mocha)" }}>
              Memuat E-Ticket dari server...
            </p>
          </div>
        ) : tickets.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              padding: "2.5rem 1.25rem",
              borderRadius: 16,
              background: "var(--bg-cream-secondary)",
              border: "1px dashed var(--border-strong)",
            }}
          >
            <p style={{ margin: 0, color: "var(--brown-mocha)" }}>
              Belum ada E-Ticket aktif. Pesan tiket konser pilihan Anda untuk
              melihat QR di sini.
            </p>
          </div>
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "1.15rem",
            }}
          >
            {tickets.map((t) => {
              const ev =
                backendEventMap[t.eventId] || eventById(localEvents, t.eventId);
              return (
                <article key={t.id} className="cg-eticket-stub">
                  <div className="cg-eticket-main">
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "0.75rem",
                        marginBottom: "0.5rem",
                      }}
                    >
                      <span
                        className={`cg-status-badge ${
                          t.usedAt ? "cg-status-low" : "cg-status-available"
                        }`}
                      >
                        {t.usedAt ? "Sudah Check-In" : "Aktif • Siap Pindai"}
                      </span>
                      <span
                        style={{
                          fontFamily: "var(--font-code)",
                          fontSize: "0.76rem",
                          color: "var(--accent-terracotta)",
                          fontWeight: 600,
                        }}
                      >
                        {t.code}
                      </span>
                    </div>
                    <h3
                      style={{
                        margin: "0 0 0.2rem",
                        fontFamily: "var(--font-serif)",
                        fontSize: "1.18rem",
                        fontWeight: 700,
                      }}
                    >
                      {ev?.title || "Pertunjukan Concert-Go"}
                    </h3>
                    <p
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        gap: "0.4rem 0.9rem",
                        fontSize: "0.82rem",
                        color: "var(--brown-cocoa)",
                        margin: "0 0 0.85rem",
                      }}
                    >
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.3rem",
                        }}
                      >
                        <MapPin size={13} color="#B87A4B" />
                        {ev ? `${ev.venue}, ${ev.city}` : "Venue Resmi"}
                      </span>
                      {ev && (
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "0.3rem",
                          }}
                        >
                          <Calendar size={13} color="#B87A4B" />
                          {ev.date} • {ev.time}
                        </span>
                      )}
                    </p>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                        gap: "0.5rem 1rem",
                        fontSize: "0.8rem",
                      }}
                    >
                      <div>
                        <span
                          style={{
                            display: "block",
                            color: "var(--brown-mocha)",
                            fontSize: "0.7rem",
                            textTransform: "uppercase",
                          }}
                        >
                          Pemegang Tiket
                        </span>
                        <strong>{t.holder}</strong>
                      </div>
                      <div>
                        <span
                          style={{
                            display: "block",
                            color: "var(--brown-mocha)",
                            fontSize: "0.7rem",
                            textTransform: "uppercase",
                          }}
                        >
                          Kategori
                        </span>
                        <strong>{t.tier}</strong>
                      </div>
                      <div>
                        <span
                          style={{
                            display: "block",
                            color: "var(--brown-mocha)",
                            fontSize: "0.7rem",
                            textTransform: "uppercase",
                          }}
                        >
                          Pembayaran
                        </span>
                        <strong>{t.method}</strong>
                      </div>
                      <div>
                        <span
                          style={{
                            display: "block",
                            color: "var(--brown-mocha)",
                            fontSize: "0.7rem",
                            textTransform: "uppercase",
                          }}
                        >
                          Total Pesanan
                        </span>
                        <strong className="cg-mono-tag">
                          {t.total > 0 ? money(t.total) : "Lunas"}
                        </strong>
                      </div>
                    </div>
                  </div>
                  <div className="cg-eticket-qr-pane">
                    <div
                      style={{
                        background: "var(--bg-cream-primary)",
                        padding: "0.5rem",
                        borderRadius: 10,
                        marginBottom: "0.45rem",
                      }}
                    >
                      <QRCodeSVG
                        value={t.qrValue}
                        size={92}
                        bgColor="#FAF6F0"
                        fgColor="#2A1C14"
                      />
                    </div>
                    <small
                      style={{
                        fontFamily: "var(--font-code)",
                        fontSize: "0.7rem",
                        color: "var(--accent-gold)",
                      }}
                    >
                      SCAN AT GATE
                    </small>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
