"use client";

import Link from "next/link";
import { Calendar, MapPin } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { usePlatformStore } from "@/lib/store/platformStore";
import { eventById, money } from "@/lib/domain/model";

export function TicketWalletModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const tickets = usePlatformStore((s) => s.tickets);
  const orders = usePlatformStore((s) => s.orders);
  const events = usePlatformStore((s) => s.events);

  if (!open) return null;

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

        {tickets.length === 0 ? (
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
              const ev = eventById(events, t.eventId);
              const ord = orders.find((o) => o.id === t.orderId);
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
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                        <MapPin size={13} color="#B87A4B" />
                        {ev ? `${ev.venue}, ${ev.city}` : "Venue Resmi"}
                      </span>
                      {ev && (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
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
                        <strong>{ord?.method || "QRIS"}</strong>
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
                          {ord ? money(ord.total) : "Lunas"}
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
                        value={t.code}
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
