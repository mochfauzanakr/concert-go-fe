"use client";

import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import { formatIDR, type CuratedConcert } from "@/lib/curatedConcerts";
import { calculateOrderPricing } from "@/lib/domain/model";
import { usePlatformStore } from "@/lib/store/platformStore";
import { useSessionState } from "@/lib/session-state";

function getStatusBadgeClass(status: CuratedConcert["status"]) {
  if (status === "low") return "cg-status-low";
  if (status === "vip") return "cg-status-vip";
  return "cg-status-available";
}

export function BookingModal({
  concert,
  onClose,
  onSuccess,
  onOpenAuth,
  onToast,
}: {
  concert: CuratedConcert | null;
  onClose: () => void;
  onSuccess: () => void;
  onOpenAuth: () => void;
  onToast: (msg: string) => void;
}) {
  const sessionUser = useSessionState((s) => s.user);
  const createOrder = usePlatformStore((s) => s.createOrder);

  const [selectedTierId, setSelectedTierId] = useState("vip");
  const [quantity, setQuantity] = useState(1);
  const [promoInput, setPromoInput] = useState("");
  const [promoApplied, setPromoApplied] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("QRIS");
  const [buyerName, setBuyerName] = useState("Nadia Kusuma");
  const [buyerEmail, setBuyerEmail] = useState("nadia@concertgo.id");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!concert) return;
    setSelectedTierId(concert.tiers[0].id);
    setQuantity(1);
    setPromoInput("");
    setPromoApplied(false);
    setPaymentMethod("QRIS");
    setErrorMsg("");
  }, [concert]);

  useEffect(() => {
    if (sessionUser) {
      setBuyerName(sessionUser.name);
      setBuyerEmail(sessionUser.email);
    }
  }, [sessionUser]);

  if (!concert) return null;

  const selectedTier =
    concert.tiers.find((t) => t.id === selectedTierId) || concert.tiers[0];
  const pricing = calculateOrderPricing(
    selectedTier.price,
    quantity,
    promoApplied ? "COKLAT10" : undefined,
  );

  function handleApplyPromo() {
    if (promoInput.trim().toUpperCase() === "COKLAT10") {
      setPromoApplied(true);
      setPromoInput("COKLAT10");
      onToast("Kode promo COKLAT10 berhasil diterapkan (diskon 10%).");
    } else {
      setPromoApplied(false);
      onToast("Kode tidak dikenali. Gunakan COKLAT10 untuk diskon 10%.");
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!concert) return;
    setErrorMsg("");
    try {
      const orderId = createOrder({
        eventId: concert.id,
        tier: selectedTier.name,
        qty: quantity,
        name: buyerName.trim() || "Tamu Concert-Go",
        email: buyerEmail.trim() || "tamu@concertgo.id",
        method: paymentMethod,
        promoCode: promoApplied ? "COKLAT10" : undefined,
        instantPay: true,
      });
      onClose();
      onSuccess();
      onToast(`Pembayaran sukses! E-Ticket pesanan ${orderId} sudah terbit.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal memproses pesanan.",
      );
    }
  }

  return (
    <div
      className="cg-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modalConcertTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cg-modal-shell">
        <button
          type="button"
          className="cg-modal-close"
          onClick={onClose}
          aria-label="Tutup jendela"
        >
          ✕
        </button>

        <div className="cg-booking-layout">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={concert.image}
              alt={concert.title}
              style={{
                width: "100%",
                aspectRatio: "16 / 9",
                objectFit: "cover",
                objectPosition: concert.imagePos,
                borderRadius: 16,
                marginBottom: "1rem",
              }}
            />
            <span
              className={`cg-status-badge ${getStatusBadgeClass(concert.status)}`}
            >
              {concert.genre} • {concert.statusLabel}
            </span>
            <h2
              id="modalConcertTitle"
              style={{
                fontFamily: "var(--font-serif)",
                margin: "0.6rem 0 0.25rem",
                fontSize: "1.55rem",
                fontWeight: 700,
                lineHeight: 1.2,
              }}
            >
              {concert.title}
            </h2>
            <p className="cg-mono-tag" style={{ margin: 0 }}>
              {concert.displayDate} • {concert.timeRange} •{" "}
              {concert.venue}, {concert.city}
            </p>
            <p
              style={{
                fontSize: "0.92rem",
                color: "var(--brown-cocoa)",
                margin: "0.75rem 0 1.25rem",
              }}
            >
              {concert.synopsis}
            </p>

            <div
              style={{
                background: "var(--bg-cream-secondary)",
                border: "1px solid var(--border-subtle)",
                borderRadius: 16,
                padding: "1rem",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "0.78rem",
                  fontWeight: 700,
                  color: "var(--brown-mocha)",
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  marginBottom: "0.7rem",
                }}
              >
                <span>Peta Zona Panggung Interaktif</span>
                <span>Klik untuk memilih tier</span>
              </div>
              <div
                style={{
                  background: "var(--brown-espresso)",
                  color: "var(--accent-gold)",
                  textAlign: "center",
                  padding: "0.45rem",
                  borderRadius: 8,
                  fontFamily: "var(--font-code)",
                  fontSize: "0.76rem",
                  letterSpacing: "0.14em",
                  marginBottom: "0.65rem",
                }}
              >
                PANGGUNG UTAMA • LIVE STAGE
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.5rem",
                }}
              >
                {concert.tiers.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTierId(t.id)}
                    className={`cg-zone-btn ${t.id === selectedTier.id ? "active" : ""}`}
                  >
                    <div>
                      <strong
                        style={{ display: "block", fontSize: "0.92rem" }}
                      >
                        {t.name}
                      </strong>
                      <small
                        style={{
                          color: "var(--brown-mocha)",
                          fontSize: "0.78rem",
                        }}
                      >
                        {t.zoneDesc} • Sisa {t.remaining} tiket
                      </small>
                    </div>
                    <div
                      style={{
                        textAlign: "right",
                        fontFamily: "var(--font-code)",
                        fontWeight: 600,
                        fontSize: "0.88rem",
                      }}
                    >
                      {formatIDR(t.price)}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            style={{
              background: "var(--bg-cream-card)",
              border: "1px solid var(--border-subtle)",
              borderRadius: 16,
              padding: "1.35rem",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <h3
              style={{
                margin: "0 0 0.9rem",
                fontFamily: "var(--font-serif)",
                fontSize: "1.25rem",
                fontWeight: 700,
              }}
            >
              Ringkasan &amp; Checkout
            </h3>

            {errorMsg && (
              <div
                role="alert"
                style={{
                  background: "var(--status-low-bg)",
                  color: "var(--accent-terracotta)",
                  border: "1px solid rgba(154,85,48,0.28)",
                  borderRadius: 10,
                  padding: "0.6rem 0.85rem",
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  marginBottom: "0.9rem",
                }}
              >
                {errorMsg}
              </div>
            )}

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.5rem",
                padding: "0.58rem 0.8rem",
                borderRadius: 10,
                background: "#F4E9DA",
                border: "1px solid rgba(184, 122, 75, 0.3)",
                fontSize: "0.79rem",
                color: "var(--brown-cocoa)",
                marginBottom: "0.9rem",
              }}
            >
              {sessionUser ? (
                <span>
                  ✓ Masuk sebagai <strong>{sessionUser.name}</strong>
                </span>
              ) : (
                <>
                  <span>Punya akun Concert-Go?</span>
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    style={{
                      border: "none",
                      background: "none",
                      padding: 0,
                      color: "var(--accent-terracotta)",
                      fontWeight: 700,
                      cursor: "pointer",
                      textDecoration: "underline",
                    }}
                  >
                    Masuk / Daftar
                  </button>
                </>
              )}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "0.65rem 0.85rem",
                background: "var(--bg-cream-secondary)",
                borderRadius: 12,
                marginBottom: "0.9rem",
              }}
            >
              <div>
                <strong style={{ display: "block", fontSize: "0.9rem" }}>
                  {selectedTier.name}
                </strong>
                <small
                  style={{ color: "var(--brown-mocha)", fontSize: "0.78rem" }}
                >
                  Maks. 4 tiket per transaksi
                </small>
              </div>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.75rem",
                }}
              >
                <button
                  type="button"
                  aria-label="Kurangi jumlah"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: "50%",
                    border: "1px solid var(--border-strong)",
                    background: "var(--bg-cream-card)",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  −
                </button>
                <strong
                  className="cg-mono-tag"
                  style={{ fontSize: "1rem", color: "var(--brown-espresso)" }}
                >
                  {quantity}
                </strong>
                <button
                  type="button"
                  aria-label="Tambah jumlah"
                  onClick={() => {
                    if (quantity < 4) setQuantity((q) => q + 1);
                    else onToast("Maksimal pembelian 4 tiket per transaksi.");
                  }}
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: "50%",
                    border: "1px solid var(--border-strong)",
                    background: "var(--bg-cream-card)",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  +
                </button>
              </div>
            </div>

            <div style={{ marginBottom: "0.8rem" }}>
              <label
                htmlFor="checkoutBuyerName"
                style={{
                  display: "block",
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  color: "var(--brown-cocoa)",
                  marginBottom: "0.3rem",
                }}
              >
                Nama Lengkap (sesuai identitas)
              </label>
              <input
                id="checkoutBuyerName"
                type="text"
                required
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="Contoh: Nadia Kusuma"
                className="demo-input"
              />
            </div>

            <div style={{ marginBottom: "0.85rem" }}>
              <label
                htmlFor="checkoutBuyerEmail"
                style={{
                  display: "block",
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  color: "var(--brown-cocoa)",
                  marginBottom: "0.3rem",
                }}
              >
                Email Pengiriman E-Ticket
              </label>
              <input
                id="checkoutBuyerEmail"
                type="email"
                required
                value={buyerEmail}
                onChange={(e) => setBuyerEmail(e.target.value)}
                placeholder="nadia@email.com"
                className="demo-input"
              />
            </div>

            <div
              style={{
                display: "flex",
                gap: "0.5rem",
                marginBottom: "1rem",
              }}
            >
              <input
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="Kode promo (COKLAT10)"
                className="demo-input"
                style={{
                  fontFamily: "var(--font-code)",
                  textTransform: "uppercase",
                }}
              />
              <button
                type="button"
                onClick={handleApplyPromo}
                className="cg-btn cg-btn-secondary cg-btn-sm"
              >
                {promoApplied ? "Aktif ✓" : "Pakai"}
              </button>
            </div>

            <div style={{ marginBottom: "1rem" }}>
              <span
                style={{
                  display: "block",
                  fontSize: "0.8rem",
                  fontWeight: 600,
                  color: "var(--brown-cocoa)",
                  marginBottom: "0.35rem",
                }}
              >
                Metode Pembayaran
              </span>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, 1fr)",
                  gap: "0.45rem",
                }}
              >
                {["QRIS", "Virtual Account", "Kartu Kredit"].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentMethod(m)}
                    style={{
                      padding: "0.55rem 0.4rem",
                      borderRadius: 10,
                      border:
                        paymentMethod === m
                          ? "1.5px solid var(--brown-espresso)"
                          : "1.5px solid var(--border-subtle)",
                      background:
                        paymentMethod === m
                          ? "#F4E9DA"
                          : "var(--bg-cream-primary)",
                      fontSize: "0.78rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div
              style={{
                borderTop: "1px dashed var(--border-strong)",
                paddingTop: "0.85rem",
                marginBottom: "1rem",
                display: "flex",
                flexDirection: "column",
                gap: "0.4rem",
                fontSize: "0.86rem",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  color: "var(--brown-cocoa)",
                }}
              >
                <span>Harga Tiket ({quantity}x)</span>
                <span className="cg-mono-tag">
                  {formatIDR(pricing.subtotal)}
                </span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  color: "var(--brown-cocoa)",
                }}
              >
                <span>Biaya Layanan (5%)</span>
                <span className="cg-mono-tag">{formatIDR(pricing.fee)}</span>
              </div>
              {pricing.discount > 0 && (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    color: "var(--status-sage)",
                    fontWeight: 600,
                  }}
                >
                  <span>Diskon Promo COKLAT10 (10%)</span>
                  <span className="cg-mono-tag">
                    -{formatIDR(pricing.discount)}
                  </span>
                </div>
              )}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginTop: "0.35rem",
                  paddingTop: "0.5rem",
                  borderTop: "1px solid var(--border-subtle)",
                  fontSize: "1.02rem",
                  fontWeight: 700,
                  color: "var(--brown-espresso)",
                }}
              >
                <span>Total Bayar</span>
                <span className="cg-price-mono">
                  {formatIDR(pricing.total)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              className="cg-btn cg-btn-primary cg-btn-lg"
              style={{ width: "100%" }}
            >
              Bayar &amp; Terbitkan E-Ticket
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
