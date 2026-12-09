"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import {
  calculateOrderPricing,
  eventById,
  money,
  remainingSeats,
} from "@/lib/domain/model";
import {
  getCuratedSeatsForTier,
  isSeatedCuratedTier,
} from "@/lib/domain/seats";
import { normalizePaymentMethod } from "@/lib/midtrans-channels";
import { useSessionState } from "@/lib/session-state";
import {
  hasBackendSession,
  mapBackendEventDetail,
} from "@/lib/backend-events";
import { eventService } from "@/services/event.service";
import { ticketService } from "@/services/ticket.service";
import { orderService } from "@/services/order.service";
import { getAccessToken } from "@/services/api-client";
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
  Empty,
  Loading,
  Message,
  UserShell,
  inputClass,
  useFeedback,
} from "@/components/ui/PlatformUI";
import { EditorialPageHero } from "@/components/ui/EditorialPageHero";
import { SeatSelectorGrid } from "@/components/checkout/SeatSelectorGrid";
import { CheckoutPaymentSection } from "@/components/checkout/CheckoutPaymentSection";
import { CheckoutSummarySidebar } from "@/components/checkout/CheckoutSummarySidebar";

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
  const requestedSeatsParam = params.get("seats") || "";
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
  const [selectedCuratedSeats, setSelectedCuratedSeats] = useState<string[]>(
    () =>
      !isBackendMode && requestedSeatsParam
        ? requestedSeatsParam
            .split(",")
            .map((s) => s.trim().toUpperCase())
            .filter(Boolean)
            .slice(0, 4)
        : [],
  );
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
    normalizePaymentMethod(requestedMethod),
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
          const list = Array.isArray(res.data) ? res.data : [];
          setAvailableSeats(list);
          if (requestedSeatsParam) {
            const wanted = requestedSeatsParam
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean);
            const validIds = wanted.filter((seatId) =>
              list.some(
                (s) =>
                  s.id === seatId &&
                  (s.status || "").toUpperCase() === "AVAILABLE",
              ),
            );
            if (validIds.length > 0) {
              setSelectedSeatIds(validIds.slice(0, 5));
              setQty(validIds.slice(0, 5).length);
            }
          }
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
  const isSeatedCurated =
    !isBackendMode &&
    Boolean(chosenTier) &&
    isSeatedCuratedTier(chosenTier!.name);
  const curatedSeats = !isBackendMode && chosenTier && isSeatedCurated
    ? getCuratedSeatsForTier(event.id, chosenTier.name, store.orders)
    : [];
  const validSelectedCuratedSeats = isSeatedCurated
    ? selectedCuratedSeats.filter((label) =>
        curatedSeats.some((s) => s.label === label && s.status === "AVAILABLE"),
      )
    : [];

  const maxQty = isBackendMode ? 5 : 4;
  const effectiveQty = isSeatedBackend
    ? Math.max(1, selectedSeatIds.length || qty)
    : isSeatedCurated
      ? Math.max(1, validSelectedCuratedSeats.length || qty)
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
    : isSeatedCurated
      ? curatedSeats.filter((s) => s.status === "AVAILABLE").length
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
        isSeatedCurated ? Math.max(1, validSelectedCuratedSeats.length) : qty,
        promoApplied ? "COKLAT10" : undefined,
      );

  function toggleCuratedSeat(seatLabel: string) {
    setSelectedCuratedSeats((prev) => {
      const cleanPrev = prev.filter((label) =>
        curatedSeats.some((s) => s.label === label && s.status === "AVAILABLE"),
      );
      if (cleanPrev.includes(seatLabel)) {
        const next = cleanPrev.filter((label) => label !== seatLabel);
        if (next.length > 0) setQty(next.length);
        return next;
      }
      if (cleanPrev.length >= 4) {
        fb.fail(new Error("Maksimal 4 kursi per pesanan."));
        return cleanPrev;
      }
      const next = [...cleanPrev, seatLabel];
      setQty(next.length);
      return next;
    });
  }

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

    if (isSeatedCurated && validSelectedCuratedSeats.length === 0) {
      fb.fail(
        new Error("Pilih minimal 1 kursi tersedia untuk kategori tempat duduk ini."),
      );
      return;
    }

    setSubmitting(true);
    try {
      const finalQty = isSeatedCurated ? validSelectedCuratedSeats.length : qty;
      const orderId = store.createOrder({
        eventId: event!.id,
        tier: chosenTier.name,
        qty: finalQty,
        seats: isSeatedCurated ? validSelectedCuratedSeats : undefined,
        name,
        email,
        method,
        promoCode: promoApplied ? "COKLAT10" : undefined,
      });

      const token = getAccessToken();
      const snapHeaders: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) {
        snapHeaders.Authorization = `Bearer ${token}`;
      }

      const snapRes = await fetch("/api/midtrans/snap", {
        method: "POST",
        headers: snapHeaders,
        body: JSON.stringify({
          orderId,
          amount: pricing.total,
          customerName: name,
          customerEmail: email,
          paymentMethod: method,
          attempt: 1,
        }),
      });
      if (snapRes.ok) {
        const snapData = (await snapRes.json()) as {
          midtransOrderId?: string;
          token?: string;
          redirectUrl?: string;
        };
        if (snapData.redirectUrl) {
          store.updateOrderPayment(orderId, {
            method,
            paymentUrl: snapData.redirectUrl,
            snapToken: snapData.token,
            midtransOrderId: snapData.midtransOrderId,
            paymentAttempt: 1,
          });
        }
      }

      router.push(`/user/orders/${orderId}`);
    } catch (error) {
      fb.fail(error);
    } finally {
      setSubmitting(false);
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
                  <SeatSelectorGrid
                    seats={availableSeats}
                    selectedIds={selectedSeatIds}
                    maxSelect={maxQty}
                    loading={loadingSeats}
                    onToggle={toggleSeat}
                  />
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
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
                    <span>Kategori Tiket</span>
                    <select
                      aria-label="Kategori tiket"
                      value={chosenTier?.name || ""}
                      onChange={(e) => {
                        setTier(e.target.value);
                        setSelectedCuratedSeats([]);
                      }}
                      className={inputClass}
                    >
                      {event.ticketTiers.map((item) => (
                        <option key={item.name} value={item.name}>
                          {item.name} — {money(item.price)}
                        </option>
                      ))}
                    </select>
                  </label>
                  {!isSeatedCurated && (
                    <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
                      <span>Jumlah Tiket (Sisa {seats})</span>
                      <input
                        type="number"
                        min={1}
                        max={Math.min(4, Math.max(1, seats))}
                        value={qty}
                        onChange={(e) =>
                          setQty(
                            Math.min(4, Math.max(1, Number(e.target.value) || 1)),
                          )
                        }
                        className={inputClass}
                      />
                    </label>
                  )}
                </div>

                {isSeatedCurated && (
                  <SeatSelectorGrid
                    seats={curatedSeats}
                    selectedIds={validSelectedCuratedSeats}
                    maxSelect={4}
                    showStageBar
                    selectedSummaryLabels={validSelectedCuratedSeats}
                    onToggle={toggleCuratedSeat}
                  />
                )}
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

          <CheckoutPaymentSection
            isBackendMode={isBackendMode}
            method={method}
            onSelectMethod={setMethod}
            promoInput={promoInput}
            promoApplied={promoApplied}
            onPromoInputChange={setPromoInput}
            onApplyPromo={applyPromo}
          />
        </div>

        <CheckoutSummarySidebar
          event={event}
          tierLineLabel={
            isBackendMode
              ? `${activeBackendTT?.name || "Tiket"} · ${activeBackendPhase?.name || ""}`
              : chosenTier?.name || "Tiket"
          }
          effectiveQty={effectiveQty}
          pricing={pricing}
          submitting={submitting}
          submitDisabled={
            submitting ||
            seats <= 0 ||
            (isSeatedBackend && selectedSeatIds.length === 0) ||
            (isSeatedCurated && validSelectedCuratedSeats.length === 0)
          }
        />
      </form>
    </UserShell>
  );
}
