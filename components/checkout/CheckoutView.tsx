"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Calendar,
  CreditCard,
  Landmark,
  MapPin,
  QrCode,
  ShieldCheck,
  Sparkles,
  Tag,
} from "lucide-react";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import {
  calculateOrderPricing,
  eventById,
  fullDate,
  money,
  remainingSeats,
} from "@/lib/domain/model";
import { useSessionState } from "@/lib/session-state";
import {
  hasBackendSession,
  mapBackendEventDetail,
} from "@/lib/backend-events";
import { eventService } from "@/services/event.service";
import { ticketService } from "@/services/ticket.service";
import { orderService } from "@/services/order.service";
import {
  isPricingPhaseCurrentlyActive,
  isUuid,
  parseDecimal,
  pricingPhaseRemaining,
  type BackendSeat,
  type BackendTicketType,
} from "@/types/order.types";
import type { PlatformEvent } from "@/lib/domain/types";
import {
  ActionLink,
  Badge,
  Button,
  Empty,
  EventImage,
  Loading,
  Message,
  UserShell,
  inputClass,
  useFeedback,
} from "@/components/ui/PlatformUI";
import { EditorialPageHero } from "@/components/ui/EditorialPageHero";

const PAYMENT_METHODS = [
  {
    id: "QRIS",
    label: "QRIS Instan",
    desc: "Scan langsung via e-wallet / m-banking",
    icon: QrCode,
  },
  {
    id: "BCA Virtual Account",
    label: "Virtual Account",
    desc: "BCA, Mandiri, BNI, BRI otomatis",
    icon: Landmark,
  },
  {
    id: "Kartu Kredit",
    label: "Kartu Kredit",
    desc: "Visa & Mastercard terenkripsi",
    icon: CreditCard,
  },
];

function makeIdempotencyKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function CheckoutView() {
  const ready = usePlatformReady();
  const store = usePlatformStore();
  const sessionUser = useSessionState((s) => s.user);
  const router = useRouter();
  const params = useSearchParams();
  const fb = useFeedback();

  const rawEventParam = params.get("event") || "";
  const isBackendMode = isUuid(rawEventParam);
  const eventId = rawEventParam || store.events[0]?.id || "";
  const requestedTier = params.get("tier") || "";
  const requestedTicketTypeId = params.get("ticketTypeId") || "";
  const requestedPhaseId = params.get("phaseId") || "";
  const requestedQty = Number(params.get("qty") || 1);
  const requestedMethod = params.get("method") || "";
  const requestedPromo = (params.get("promo") || "").trim().toUpperCase();

  const [backendEvent, setBackendEvent] = useState<PlatformEvent | null>(null);
  const [backendTicketTypes, setBackendTicketTypes] = useState<
    BackendTicketType[]
  >([]);
  const [loadingBackend, setLoadingBackend] = useState(() => isBackendMode);
  const [selectedTicketTypeId, setSelectedTicketTypeId] = useState(
    requestedTicketTypeId,
  );
  const [selectedPhaseId, setSelectedPhaseId] = useState(requestedPhaseId);
  const [availableSeats, setAvailableSeats] = useState<BackendSeat[]>([]);
  const [loadingSeats, setLoadingSeats] = useState(false);
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const localEvent = eventById(store.events, eventId);
  const event = isBackendMode ? backendEvent : localEvent;

  const [tier, setTier] = useState(
    requestedTier || localEvent?.ticketTiers[0]?.name || "",
  );
  const [qty, setQty] = useState(
    Number.isFinite(requestedQty)
      ? Math.min(isBackendMode ? 5 : 4, Math.max(1, requestedQty))
      : 1,
  );
  const [name, setName] = useState("Nadia Kusuma");
  const [email, setEmail] = useState("nadia@concertgo.id");
  const [method, setMethod] = useState(() =>
    PAYMENT_METHODS.some((m) => m.id === requestedMethod)
      ? requestedMethod
      : "QRIS",
  );
  const [promoInput, setPromoInput] = useState(
    requestedPromo === "COKLAT10" ? "COKLAT10" : "",
  );
  const [promoApplied, setPromoApplied] = useState(
    requestedPromo === "COKLAT10",
  );

  const idempotencyKeyRef = useRef<string>(makeIdempotencyKey());

  useEffect(() => {
    if (sessionUser) {
      setName(sessionUser.name);
      setEmail(sessionUser.email);
    }
  }, [sessionUser]);

  // Load real backend event & ticket types when eventId is a UUID
  useEffect(() => {
    if (!isBackendMode) {
      setBackendEvent(null);
      setBackendTicketTypes([]);
      setLoadingBackend(false);
      return;
    }
    let active = true;
    setLoadingBackend(true);
    Promise.all([
      eventService.getEventById(rawEventParam),
      ticketService.getEventTicketTypes(rawEventParam),
    ])
      .then(([evRes, ttRes]) => {
        if (!active) return;
        const tts = Array.isArray(ttRes.data) ? ttRes.data : [];
        setBackendTicketTypes(tts);
        if (evRes.data) {
          setBackendEvent(mapBackendEventDetail(evRes.data, tts));
        }
        const initialTT =
          tts.find((tt) => tt.id === requestedTicketTypeId) ||
          tts.find((tt) => tt.name === requestedTier) ||
          tts[0];
        if (initialTT) {
          setSelectedTicketTypeId(initialTT.id);
          const initialPhase =
            initialTT.pricingPhases.find((p) => p.id === requestedPhaseId) ||
            initialTT.pricingPhases.find((p) =>
              isPricingPhaseCurrentlyActive(p),
            ) ||
            initialTT.pricingPhases[0];
          if (initialPhase) {
            setSelectedPhaseId(initialPhase.id);
          }
        }
      })
      .catch((error) => {
        if (active) {
          fb.fail(error);
          setBackendEvent(null);
          setBackendTicketTypes([]);
        }
      })
      .finally(() => {
        if (active) setLoadingBackend(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBackendMode, rawEventParam]);

  const activeBackendTT = useMemo(
    () =>
      backendTicketTypes.find((tt) => tt.id === selectedTicketTypeId) ||
      backendTicketTypes[0],
    [backendTicketTypes, selectedTicketTypeId],
  );

  const activeBackendPhase = useMemo(() => {
    if (!activeBackendTT) return undefined;
    return (
      activeBackendTT.pricingPhases.find((p) => p.id === selectedPhaseId) ||
      activeBackendTT.pricingPhases.find((p) =>
        isPricingPhaseCurrentlyActive(p),
      ) ||
      activeBackendTT.pricingPhases[0]
    );
  }, [activeBackendTT, selectedPhaseId]);

  // Load seats whenever a SEATED ticket type is selected
  useEffect(() => {
    if (!isBackendMode || activeBackendTT?.seatingType !== "SEATED") {
      setAvailableSeats([]);
      setSelectedSeatIds([]);
      setLoadingSeats(false);
      return;
    }
    let active = true;
    setLoadingSeats(true);
    setSelectedSeatIds([]);
    ticketService
      .getTicketTypeSeats(activeBackendTT.id)
      .then((res) => {
        if (active) {
          setAvailableSeats(Array.isArray(res.data) ? res.data : []);
        }
      })
      .catch((error) => {
        if (active) {
          fb.fail(error);
          setAvailableSeats([]);
        }
      })
      .finally(() => {
        if (active) setLoadingSeats(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBackendMode, activeBackendTT?.id, activeBackendTT?.seatingType]);

  const selectedSeatKey = selectedSeatIds.join(",");

  // Reset idempotency key when checkout payload changes
  useEffect(() => {
    idempotencyKeyRef.current = makeIdempotencyKey();
  }, [selectedTicketTypeId, selectedPhaseId, qty, method, selectedSeatKey]);

  if (!ready || loadingBackend) {
    return (
      <UserShell>
        <Loading />
      </UserShell>
    );
  }

  if (!event) {
    return (
      <UserShell>
        <Empty
          title="Acara belum dipilih"
          description="Pilih konser terlebih dahulu dari katalog sebelum melanjutkan checkout."
          action={<ActionLink href="/user/events">Buka Katalog Konser</ActionLink>}
        />
      </UserShell>
    );
  }

  const chosenTier =
    event.ticketTiers.find((t) => t.name === tier) || event.ticketTiers[0];
  const isSeatedBackend =
    isBackendMode && activeBackendTT?.seatingType === "SEATED";
  const maxQty = isBackendMode ? 5 : 4;
  const effectiveQty = isSeatedBackend
    ? Math.max(1, selectedSeatIds.length || qty)
    : qty;

  const phaseRemaining = activeBackendPhase
    ? pricingPhaseRemaining(activeBackendPhase)
    : null;
  const seats = isBackendMode
    ? Math.max(
        0,
        phaseRemaining != null
          ? Math.min(activeBackendTT?.availableCount ?? 0, phaseRemaining)
          : (activeBackendTT?.availableCount ?? 0),
      )
    : remainingSeats(event, store.orders, chosenTier?.name);

  const unitPrice = isBackendMode
    ? parseDecimal(activeBackendPhase?.price)
    : chosenTier?.price || 0;

  const pricing = isBackendMode
    ? (() => {
        const subtotal = Math.round(unitPrice * effectiveQty);
        const fee = Math.round(subtotal * 0.05);
        return { subtotal, fee, discount: 0, total: subtotal + fee };
      })()
    : calculateOrderPricing(
        unitPrice,
        qty,
        promoApplied ? "COKLAT10" : undefined,
      );

  function toggleSeat(seatId: string) {
    setSelectedSeatIds((prev) => {
      if (prev.includes(seatId)) {
        return prev.filter((id) => id !== seatId);
      }
      if (prev.length >= maxQty) {
        fb.fail(new Error(`Maksimal ${maxQty} kursi per pesanan.`));
        return prev;
      }
      const next = [...prev, seatId];
      setQty(next.length);
      return next;
    });
  }

  function applyPromo(codeOverride?: string) {
    const code = (codeOverride ?? promoInput).trim().toUpperCase();
    if (code === "COKLAT10") {
      setPromoApplied(true);
      setPromoInput("COKLAT10");
      fb.ok("Kode promo COKLAT10 aktif — potongan 10% diterapkan.");
    } else {
      setPromoApplied(false);
      fb.fail(
        new Error(
          "Kode promo tidak dikenali. Gunakan COKLAT10 untuk diskon 10%.",
        ),
      );
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    fb.clear();

    if (isBackendMode) {
      if (!hasBackendSession()) {
        fb.fail(
          new Error(
            "Silakan masuk menggunakan akun backend terlebih dahulu untuk melakukan checkout.",
          ),
        );
        return;
      }
      if (!activeBackendTT || !activeBackendPhase) {
        fb.fail(
          new Error("Kategori tiket atau fase harga aktif belum tersedia."),
        );
        return;
      }
      if (isSeatedBackend && selectedSeatIds.length === 0) {
        fb.fail(
          new Error("Pilih minimal 1 kursi tersedia untuk kategori SEATED."),
        );
        return;
      }
      const finalQuantity = isSeatedBackend ? selectedSeatIds.length : qty;
      if (finalQuantity < 1 || finalQuantity > 5) {
        fb.fail(new Error("Jumlah tiket harus antara 1 sampai 5 per pesanan."));
        return;
      }

      setSubmitting(true);
      try {
        const res = await orderService.checkout(
          {
            items: [
              {
                ticketTypeId: activeBackendTT.id,
                pricingPhaseId: activeBackendPhase.id,
                quantity: finalQuantity,
                ...(isSeatedBackend ? { seatIds: selectedSeatIds } : {}),
              },
            ],
            paymentMethod: method,
          },
          idempotencyKeyRef.current,
        );
        if (!res.data?.id) {
          throw new Error("Respons order dari backend tidak valid.");
        }
        router.push(`/user/orders/${res.data.id}`);
      } catch (error) {
        fb.fail(error);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    try {
      const orderId = store.createOrder({
        eventId: event!.id,
        tier: chosenTier.name,
        qty,
        name,
        email,
        method,
        promoCode: promoApplied ? "COKLAT10" : undefined,
      });
      router.push(`/user/orders/${orderId}`);
    } catch (error) {
      fb.fail(error);
    }
  }

  return (
    <UserShell>
      <EditorialPageHero
        eyebrow={
          isBackendMode
            ? "Checkout Resmi · Terhubung Backend"
            : "Checkout Transparan"
        }
        title="Selesaikan Pemesanan Tiket"
        description={
          isBackendMode
            ? `Reservasi kursi untuk ${event.title} ditahan otomatis selama 15 menit setelah pesanan dibuat.`
            : `Reservasi kursi untuk ${event.title} ditahan otomatis selama 30 menit setelah pesanan dibuat.`
        }
        back={{
          href: `/user/events/${event.id}`,
          label: "Kembali ke Detail Konser",
        }}
      >
        <ol className="grid gap-2.5 border-t border-[#FAF6F0]/15 pt-4 text-xs sm:grid-cols-3">
          <li className="flex items-center gap-2.5 rounded-xl bg-[#FAF6F0]/10 px-3.5 py-2.5 text-[#FAF6F0]">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#D4A977] font-mono text-[11px] font-bold text-[#2A1C14]">
              1
            </span>
            <span>Pilih Zona &amp; Jumlah Tiket</span>
          </li>
          <li className="flex items-center gap-2.5 rounded-xl border border-[#D4A977]/45 bg-[#D4A977]/20 px-3.5 py-2.5 font-semibold text-[#FAF6F0]">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FAF6F0] font-mono text-[11px] font-bold text-[#2A1C14]">
              2
            </span>
            <span>Isi Data &amp; Metode Bayar</span>
          </li>
          <li className="flex items-center gap-2.5 rounded-xl bg-[#FAF6F0]/[0.06] px-3.5 py-2.5 text-[#FAF6F0]/75">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#FAF6F0]/30 font-mono text-[11px] font-bold">
              3
            </span>
            <span>Konfirmasi &amp; E-Ticket QR Terbit</span>
          </li>
        </ol>
      </EditorialPageHero>

      <Message feedback={fb.feedback} onClose={fb.clear} />

      <form onSubmit={submit} className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-xs sm:p-7 lg:col-span-7">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
                1. Kategori &amp; Jumlah Tiket
              </h2>
              {isBackendMode && activeBackendTT && (
                <Badge tone={isSeatedBackend ? "info" : "neutral"}>
                  {isSeatedBackend ? "Kursi Bernomor (SEATED)" : "Area Bebas (AREA)"}
                </Badge>
              )}
            </div>

            {isBackendMode ? (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
                    <span>Kategori Tiket</span>
                    <select
                      aria-label="Kategori tiket"
                      value={activeBackendTT?.id || ""}
                      onChange={(e) => {
                        const nextTT = backendTicketTypes.find(
                          (tt) => tt.id === e.target.value,
                        );
                        setSelectedTicketTypeId(e.target.value);
                        if (nextTT) {
                          const nextPhase =
                            nextTT.pricingPhases.find((p) =>
                              isPricingPhaseCurrentlyActive(p),
                            ) || nextTT.pricingPhases[0];
                          setSelectedPhaseId(nextPhase?.id || "");
                        }
                      }}
                      className={inputClass}
                    >
                      {backendTicketTypes.map((tt) => (
                        <option key={tt.id} value={tt.id}>
                          {tt.name} ({tt.seatingType}) — Sisa {tt.availableCount}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
                    <span>Fase Harga</span>
                    <select
                      aria-label="Fase harga"
                      value={activeBackendPhase?.id || ""}
                      onChange={(e) => setSelectedPhaseId(e.target.value)}
                      className={inputClass}
                    >
                      {(activeBackendTT?.pricingPhases || []).map((phase) => (
                        <option key={phase.id} value={phase.id}>
                          {phase.name} — {money(parseDecimal(phase.price))}
                          {phase.isActive ? "" : " (Tidak Aktif)"}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {isSeatedBackend ? (
                  <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-secondary)]/70 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[var(--brown-espresso)]">
                        Pilih Kursi (Dipilih: {selectedSeatIds.length} / maks.{" "}
                        {maxQty})
                      </span>
                      <span className="text-[var(--brown-mocha)]">
                        Tersedia:{" "}
                        {
                          availableSeats.filter((s) => s.status === "AVAILABLE")
                            .length
                        }{" "}
                        kursi
                      </span>
                    </div>
                    {loadingSeats ? (
                      <p className="text-xs text-[var(--brown-mocha)]">
                        Memuat denah kursi dari server...
                      </p>
                    ) : availableSeats.length === 0 ? (
                      <p className="text-xs text-[var(--accent-terracotta)]">
                        Belum ada kursi tersedia untuk kategori ini.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {availableSeats.map((seat) => {
                          const isSelected = selectedSeatIds.includes(seat.id);
                          const isAvailable = seat.status === "AVAILABLE";
                          return (
                            <button
                              key={seat.id}
                              type="button"
                              disabled={!isAvailable}
                              onClick={() => toggleSeat(seat.id)}
                              className={`rounded-xl border px-3 py-2 font-mono text-xs font-bold transition ${
                                isSelected
                                  ? "border-[var(--brown-espresso)] bg-[var(--brown-espresso)] text-[var(--accent-gold)]"
                                  : isAvailable
                                    ? "cursor-pointer border-[var(--border-strong)] bg-[var(--bg-cream-card)] text-[var(--brown-espresso)] hover:border-[var(--accent-caramel)]"
                                    : "cursor-not-allowed border-dashed border-[var(--border-subtle)] bg-[var(--bg-cream-muted)] text-[var(--brown-mocha)]/60 line-through"
                              }`}
                            >
                              {seat.label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                  <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
                    <span>
                      Jumlah Tiket (Sisa {seats}, maks. {maxQty} per order)
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={Math.min(maxQty, Math.max(1, seats))}
                      value={qty}
                      onChange={(e) =>
                        setQty(
                          Math.min(maxQty, Math.max(1, Number(e.target.value) || 1)),
                        )
                      }
                      className={inputClass}
                    />
                  </label>
                )}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
                  <span>Kategori Tiket</span>
                  <select
                    aria-label="Kategori tiket"
                    value={chosenTier?.name || ""}
                    onChange={(e) => setTier(e.target.value)}
                    className={inputClass}
                  >
                    {event.ticketTiers.map((item) => (
                      <option key={item.name} value={item.name}>
                        {item.name} — {money(item.price)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
                  <span>Jumlah Tiket (Sisa {seats})</span>
                  <input
                    type="number"
                    min={1}
                    max={Math.min(4, Math.max(1, seats))}
                    value={qty}
                    onChange={(e) =>
                      setQty(Math.min(4, Math.max(1, Number(e.target.value) || 1)))
                    }
                    className={inputClass}
                  />
                </label>
              </div>
            )}
          </div>

          <div className="space-y-4 border-t border-[var(--border-subtle)] pt-5">
            <h2 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
              2. Data Pemegang Tiket
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
                <span>Nama Lengkap (sesuai identitas)</span>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
                <span>Email Pengiriman E-Ticket</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                />
              </label>
            </div>
            {isBackendMode && (
              <p className="text-[11px] text-[var(--brown-mocha)]">
                Untuk pesanan resmi backend, E-Ticket akan diterbitkan atas akun
                yang sedang masuk (<strong>{sessionUser?.email || email}</strong>
                ).
              </p>
            )}
          </div>

          <div className="space-y-4 border-t border-[var(--border-subtle)] pt-5">
            <h2 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
              3. Metode Pembayaran{isBackendMode ? "" : " & Kode Promo"}
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {PAYMENT_METHODS.map((m) => {
                const Icon = m.icon;
                const active = method === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMethod(m.id)}
                    className={`cursor-pointer rounded-2xl border p-3.5 text-left transition ${
                      active
                        ? "border-[var(--brown-espresso)] bg-[var(--bg-cream-secondary)] text-[var(--brown-espresso)] shadow-xs"
                        : "border-[var(--border-subtle)] bg-[var(--bg-cream-primary)] text-[var(--brown-cocoa)] hover:border-[var(--accent-caramel)]"
                    }`}
                  >
                    <Icon
                      size={18}
                      className={
                        active
                          ? "text-[var(--accent-terracotta)]"
                          : "text-[var(--brown-mocha)]"
                      }
                    />
                    <strong className="mt-2 block text-xs font-bold">
                      {m.label}
                    </strong>
                    <span className="mt-0.5 block text-[11px] leading-snug text-[var(--brown-mocha)]">
                      {m.desc}
                    </span>
                  </button>
                );
              })}
            </div>

            {!isBackendMode && (
              <div className="space-y-2 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-cream-secondary)]/65 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold text-[var(--brown-espresso)]">
                    <Tag size={14} className="text-[var(--accent-caramel)]" />
                    Kode Promo
                  </span>
                  {!promoApplied && (
                    <button
                      type="button"
                      onClick={() => applyPromo("COKLAT10")}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--brown-espresso)] px-3 py-1 font-mono text-[11px] font-bold text-[var(--accent-gold)] transition hover:bg-[var(--brown-cocoa)]"
                    >
                      <Sparkles size={11} /> Pakai COKLAT10 (-10%)
                    </button>
                  )}
                </div>
                <div className="flex gap-2">
                  <input
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Masukkan kode promo (COKLAT10)"
                    className={`${inputClass} !bg-[var(--bg-cream-card)] font-mono uppercase`}
                  />
                  <Button tone="secondary" onClick={() => applyPromo()}>
                    {promoApplied ? "Aktif ✓" : "Terapkan"}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>

        <aside className="lg:col-span-5">
          <div className="sticky top-24 space-y-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-md">
            <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-secondary)]">
              <div className="relative h-36 overflow-hidden bg-[var(--brown-espresso)]">
                <EventImage
                  src={event.image}
                  alt={event.title}
                  style={{ objectPosition: event.imagePos || "center center" }}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#2A1C14]/85 via-[#2A1C14]/20 to-transparent" />
                <div className="absolute bottom-3 left-3.5 right-3.5 text-[#FAF6F0]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#D4A977]">
                    {event.genre}
                  </span>
                  <h2 className="font-serif text-lg font-bold leading-snug">
                    {event.title}
                  </h2>
                </div>
              </div>
              <div className="space-y-1 px-4 py-3 text-xs text-[var(--brown-cocoa)]">
                <p className="flex items-center gap-2">
                  <Calendar size={13} className="text-[var(--accent-caramel)]" />
                  {fullDate(event.eventDate)} · {event.time}
                </p>
                <p className="flex items-center gap-2">
                  <MapPin size={13} className="text-[var(--accent-caramel)]" />
                  {event.venue}, {event.city}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 border-y border-dashed border-[var(--border-strong)] py-4 text-sm">
              <div className="flex justify-between text-[var(--brown-cocoa)]">
                <span>
                  {isBackendMode
                    ? `${activeBackendTT?.name || "Tiket"} · ${activeBackendPhase?.name || ""}`
                    : chosenTier?.name}{" "}
                  ({effectiveQty}x)
                </span>
                <span className="font-mono font-semibold">
                  {money(pricing.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[var(--brown-cocoa)]">
                <span>Biaya Layanan (5%)</span>
                <span className="font-mono">{money(pricing.fee)}</span>
              </div>
              {pricing.discount > 0 && (
                <div className="flex justify-between font-semibold text-[var(--status-sage)]">
                  <span>Diskon COKLAT10 (10%)</span>
                  <span className="font-mono">-{money(pricing.discount)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 text-base font-bold text-[var(--brown-espresso)]">
                <span>Total Pembayaran</span>
                <span className="font-mono">{money(pricing.total)}</span>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={
                submitting ||
                seats <= 0 ||
                (isSeatedBackend && selectedSeatIds.length === 0)
              }
            >
              {submitting
                ? "Memproses Pesanan..."
                : "Buat Pesanan & Lanjut Bayar →"}
            </Button>

            <p className="flex items-center justify-center gap-1.5 text-center text-xs text-[var(--brown-mocha)]">
              <ShieldCheck size={14} className="text-[var(--status-sage)]" />
              Harga final transparan tanpa biaya tambahan tersembunyi.
            </p>
          </div>
        </aside>
      </form>
    </UserShell>
  );
}
