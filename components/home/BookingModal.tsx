"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Armchair,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  MapPin,
  Music2,
  Sparkles,
  Ticket,
  Users,
  X,
} from "lucide-react";
import { formatIDR, type CuratedConcert } from "@/lib/curatedConcerts";
import { useSessionState } from "@/lib/session-state";
import { usePlatformStore } from "@/lib/store/platformStore";
import {
  getCuratedSeatsForTier,
  isSeatedCuratedTier,
} from "@/lib/domain/seats";
import { ticketService } from "@/services/ticket.service";
import {
  isPricingPhaseCurrentlyActive,
  isUuid,
  parseDecimal,
  pricingPhaseRemaining,
  type BackendSeat,
  type BackendTicketType,
} from "@/types/order.types";

function getStatusBadgeClass(status: CuratedConcert["status"]) {
  if (status === "low") return "cg-status-low";
  if (status === "vip") return "cg-status-vip";
  return "cg-status-available";
}

function getCuratedTierPerks(
  tierId: "vip" | "fest" | "balc",
  zoneDesc: string,
): string[] {
  if (tierId === "vip") {
    return [
      zoneDesc || "Area VIP terdekat dengan panggung utama",
      "Jalur masuk prioritas & kenyamanan area VIP",
      "E-Ticket QR instan setelah pembayaran selesai",
    ];
  }
  if (tierId === "balc") {
    return [
      zoneDesc || "Pandangan menyeluruh dari tribun balkon",
      "Tempat duduk nyaman dengan akustik seimbang",
      "E-Ticket QR instan setelah pembayaran selesai",
    ];
  }
  return [
    zoneDesc || "Area festival bebas di depan panggung",
    "Suasana konser paling dekat dengan energi penonton",
    "E-Ticket QR instan setelah pembayaran selesai",
  ];
}

function getTierTagLabel(
  name: string,
  seatingType?: "AREA" | "SEATED",
  tierId?: "vip" | "fest" | "balc",
): string {
  if (seatingType === "SEATED") return "Kursi Bernomor";
  if (seatingType === "AREA") return "Area Standing";
  const lower = name.toLowerCase();
  if (tierId === "vip" || lower.includes("vip")) return "VIP";
  if (tierId === "balc" || lower.includes("balkon") || lower.includes("tribun")) {
    return "Balkon / Seated";
  }
  return "Festival";
}

export function BookingModal({
  concert,
  onClose,
  onOpenAuth,
  onToast,
}: {
  concert: CuratedConcert | null;
  onClose: () => void;
  onSuccess?: () => void;
  onOpenAuth: (returnTo?: string) => void;
  onToast: (msg: string) => void;
}) {
  const router = useRouter();
  const sessionUser = useSessionState((s) => s.user);
  const localOrders = usePlatformStore((s) => s.orders);

  const isBackendConcert = Boolean(concert && isUuid(concert.id));

  const [selectedTierId, setSelectedTierId] = useState("vip");
  const [quantity, setQuantity] = useState(1);

  const [backendTicketTypes, setBackendTicketTypes] = useState<
    BackendTicketType[]
  >([]);
  const [loadingTicketTypes, setLoadingTicketTypes] = useState(false);
  const [selectedBackendTTId, setSelectedBackendTTId] = useState("");
  const [backendSeats, setBackendSeats] = useState<BackendSeat[]>([]);
  const [loadingSeats, setLoadingSeats] = useState(false);
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);

  useEffect(() => {
    if (!concert) return;
    setSelectedTierId(concert.tiers[0]?.id || "vip");
    setQuantity(1);
    setSelectedSeatIds([]);
    setBackendSeats([]);
  }, [concert]);

  useEffect(() => {
    if (!concert || !isBackendConcert) {
      setBackendTicketTypes([]);
      setSelectedBackendTTId("");
      setLoadingTicketTypes(false);
      return;
    }
    let active = true;
    setLoadingTicketTypes(true);
    ticketService
      .getEventTicketTypes(concert.id)
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res.data) ? res.data : [];
        setBackendTicketTypes(list);
        if (list.length > 0) {
          setSelectedBackendTTId(list[0].id);
        }
      })
      .catch(() => {
        if (active) setBackendTicketTypes([]);
      })
      .finally(() => {
        if (active) setLoadingTicketTypes(false);
      });

    return () => {
      active = false;
    };
  }, [concert, isBackendConcert]);

  const activeBackendTT = useMemo(
    () =>
      backendTicketTypes.find((tt) => tt.id === selectedBackendTTId) ||
      backendTicketTypes[0],
    [backendTicketTypes, selectedBackendTTId],
  );

  const activeBackendPhase = useMemo(() => {
    if (!activeBackendTT) return undefined;
    return (
      activeBackendTT.pricingPhases.find((p) =>
        isPricingPhaseCurrentlyActive(p),
      ) || activeBackendTT.pricingPhases[0]
    );
  }, [activeBackendTT]);

  const isSeatedBackend =
    isBackendConcert && activeBackendTT?.seatingType === "SEATED";

  const selectedCuratedTier = useMemo(() => {
    if (!concert) return undefined;
    return (
      concert.tiers.find((t) => t.id === selectedTierId) || concert.tiers[0]
    );
  }, [concert, selectedTierId]);

  const useLiveBackendTiers =
    isBackendConcert && backendTicketTypes.length > 0 && Boolean(activeBackendTT);

  const isSeatedCurated =
    !useLiveBackendTiers &&
    Boolean(selectedCuratedTier) &&
    isSeatedCuratedTier(selectedCuratedTier!.name, selectedCuratedTier!.id);

  const isSeatedMode = isSeatedBackend || isSeatedCurated;

  const curatedSeats = useMemo(() => {
    if (!concert || !isSeatedCurated || !selectedCuratedTier) return [];
    return getCuratedSeatsForTier(
      concert.id,
      selectedCuratedTier.name,
      localOrders,
      selectedCuratedTier.id,
    );
  }, [concert, isSeatedCurated, selectedCuratedTier, localOrders]);

  useEffect(() => {
    if (!isSeatedBackend || !activeBackendTT) {
      setBackendSeats([]);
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
          setBackendSeats(Array.isArray(res.data) ? res.data : []);
        }
      })
      .catch(() => {
        if (active) setBackendSeats([]);
      })
      .finally(() => {
        if (active) setLoadingSeats(false);
      });

    return () => {
      active = false;
    };
  }, [isSeatedBackend, activeBackendTT]);

  const activeSeatList = useMemo(
    () => (isSeatedBackend ? backendSeats : curatedSeats),
    [isSeatedBackend, backendSeats, curatedSeats],
  );

  const seatsByRow = useMemo(() => {
    const groups = new Map<
      string,
      Array<{ id: string; rowLabel: string; label: string; status: string }>
    >();
    for (const seat of activeSeatList) {
      const row = seat.rowLabel || "A";
      const list = groups.get(row) || [];
      list.push(seat);
      groups.set(row, list);
    }
    return Array.from(groups.entries());
  }, [activeSeatList]);

  if (!concert) return null;

  const maxQty = isBackendConcert ? 5 : 4;
  const activeUnitPrice = useLiveBackendTiers
    ? parseDecimal(activeBackendPhase?.price)
    : selectedCuratedTier?.price || 0;

  const activeRemaining = useLiveBackendTiers
    ? (() => {
        const phaseRem = activeBackendPhase
          ? pricingPhaseRemaining(activeBackendPhase)
          : null;
        const avail = activeBackendTT?.availableCount ?? 0;
        return Math.max(
          0,
          phaseRem != null ? Math.min(avail, phaseRem) : avail,
        );
      })()
    : isSeatedCurated
      ? curatedSeats.filter((s) => s.status === "AVAILABLE").length
      : selectedCuratedTier?.remaining || 0;

  const effectiveQty = isSeatedMode
    ? Math.max(1, selectedSeatIds.length)
    : quantity;
  const subtotalEstimate = activeUnitPrice * effectiveQty;

  const selectedSeatLabels = selectedSeatIds
    .map((id) => activeSeatList.find((s) => s.id === id)?.label)
    .filter(Boolean) as string[];

  function toggleSeat(seatId: string) {
    setSelectedSeatIds((prev) => {
      if (prev.includes(seatId)) {
        return prev.filter((id) => id !== seatId);
      }
      if (prev.length >= maxQty) {
        onToast(`Maksimal pilih ${maxQty} kursi per transaksi.`);
        return prev;
      }
      return [...prev, seatId];
    });
  }

  function handleBuyNow() {
    if (!concert) return;
    if (isSeatedMode && selectedSeatIds.length === 0) {
      onToast("Silakan pilih minimal 1 kursi tersedia terlebih dahulu.");
      return;
    }

    const params = new URLSearchParams({
      event: concert.id,
      qty: String(effectiveQty),
    });

    if (useLiveBackendTiers && activeBackendTT) {
      params.set("tier", activeBackendTT.name);
      params.set("ticketTypeId", activeBackendTT.id);
      if (activeBackendPhase?.id) {
        params.set("phaseId", activeBackendPhase.id);
      }
      if (isSeatedBackend && selectedSeatIds.length > 0) {
        params.set("seats", selectedSeatIds.join(","));
      }
    } else if (selectedCuratedTier) {
      params.set("tier", selectedCuratedTier.name);
      if (isSeatedCurated && selectedSeatIds.length > 0) {
        params.set("seats", selectedSeatIds.join(","));
      }
    }

    const target = `/user/checkout?${params.toString()}`;
    onClose();
    if (!sessionUser) {
      onOpenAuth(target);
      return;
    }
    router.push(target);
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
          <X size={16} />
        </button>

        <div className="cg-booking-layout">
          {/* Kolom Kiri: Detail Konser */}
          <div className="space-y-4">
            <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--brown-espresso)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={concert.image}
                alt={concert.title}
                style={{
                  width: "100%",
                  aspectRatio: "16 / 9",
                  objectFit: "cover",
                  objectPosition: concert.imagePos,
                  display: "block",
                }}
              />
            </div>

            <div>
              <span
                className={`cg-status-badge ${getStatusBadgeClass(concert.status)}`}
              >
                {concert.genre} • {concert.statusLabel}
              </span>
              <h2
                id="modalConcertTitle"
                className="mt-2.5 font-serif text-2xl font-bold leading-snug text-[var(--brown-espresso)]"
              >
                {concert.title}
              </h2>
              {concert.artist && concert.artist !== concert.title && (
                <p className="mt-0.5 text-sm font-semibold text-[var(--accent-terracotta)]">
                  {concert.artist}
                </p>
              )}
            </div>

            <div className="grid gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-secondary)]/75 p-4 text-xs text-[var(--brown-cocoa)]">
              <div className="flex items-start gap-2.5">
                <Calendar
                  size={14}
                  className="mt-0.5 shrink-0 text-[var(--accent-caramel)]"
                />
                <div>
                  <strong className="block text-[var(--brown-espresso)]">
                    {concert.displayDate}
                  </strong>
                  <span className="inline-flex items-center gap-1 text-[var(--brown-mocha)]">
                    <Clock size={11} /> {concert.timeRange}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin
                  size={14}
                  className="mt-0.5 shrink-0 text-[var(--accent-caramel)]"
                />
                <div>
                  <strong className="block text-[var(--brown-espresso)]">
                    {concert.venue}, {concert.city}
                  </strong>
                  {concert.address && (
                    <span className="text-[var(--brown-mocha)]">
                      {concert.address}
                    </span>
                  )}
                </div>
              </div>

              {concert.promoter && (
                <div className="flex items-center gap-2.5">
                  <Users
                    size={14}
                    className="shrink-0 text-[var(--accent-caramel)]"
                  />
                  <span>
                    Promotor:{" "}
                    <strong className="text-[var(--brown-espresso)]">
                      {concert.promoter}
                    </strong>
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <h3 className="text-xs font-bold tracking-wider text-[var(--brown-mocha)] uppercase">
                Tentang Acara
              </h3>
              <p className="text-sm leading-relaxed text-[var(--brown-cocoa)]">
                {concert.synopsis}
              </p>
            </div>

            {concert.lineup && concert.lineup.length > 0 && (
              <div className="space-y-2">
                <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-[var(--brown-mocha)] uppercase">
                  <Music2 size={13} className="text-[var(--accent-caramel)]" />
                  Lineup &amp; Penampil
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {concert.lineup.map((act) => (
                    <span
                      key={act}
                      className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] px-3 py-1 text-xs font-semibold text-[var(--brown-espresso)]"
                    >
                      {act}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Kolom Kanan: Pilih Tempat Duduk, Kategori VIP/Festival, & Beli Sekarang */}
          <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-4 shadow-xs sm:p-5">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[var(--accent-caramel)] uppercase">
                <Armchair size={13} /> Zona Panggung &amp; Kategori Tiket
              </span>
              <h3 className="mt-1 font-serif text-xl font-bold text-[var(--brown-espresso)]">
                Pilih Tempat Duduk &amp; VIP
              </h3>
              <p className="mt-0.5 text-xs text-[var(--brown-mocha)]">
                Pilih kategori zona atau kursi yang diinginkan, lalu klik{" "}
                <strong>Beli Sekarang</strong> untuk melanjutkan ke halaman
                pembayaran.
              </p>
            </div>

            {/* Peta Zona Panggung */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-secondary)]/85 p-3.5">
              <div className="mb-3 rounded-lg bg-[var(--brown-espresso)] py-2 text-center font-mono text-[11px] font-bold tracking-[0.16em] text-[var(--accent-gold)]">
                PANGGUNG UTAMA • LIVE STAGE
              </div>

              {loadingTicketTypes ? (
                <p className="py-4 text-center text-xs text-[var(--brown-mocha)]">
                  Memuat kategori zona &amp; kursi...
                </p>
              ) : useLiveBackendTiers ? (
                <div className="space-y-2">
                  {backendTicketTypes.map((tt) => {
                    const phase =
                      tt.pricingPhases.find((p) =>
                        isPricingPhaseCurrentlyActive(p),
                      ) || tt.pricingPhases[0];
                    const price = parseDecimal(phase?.price);
                    const active = tt.id === activeBackendTT?.id;
                    const phaseRem = phase
                      ? pricingPhaseRemaining(phase)
                      : null;
                    const rem = Math.max(
                      0,
                      phaseRem != null
                        ? Math.min(tt.availableCount, phaseRem)
                        : tt.availableCount,
                    );
                    return (
                      <button
                        key={tt.id}
                        type="button"
                        onClick={() => {
                          setSelectedBackendTTId(tt.id);
                          setQuantity(1);
                        }}
                        className={`cg-zone-btn ${active ? "active" : ""}`}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <strong className="text-sm text-[var(--brown-espresso)]">
                              {tt.name}
                            </strong>
                            <span className="rounded-full bg-[rgba(184,122,75,0.16)] px-2 py-0.5 text-[10px] font-bold text-[var(--accent-terracotta)]">
                              {getTierTagLabel(tt.name, tt.seatingType)}
                            </span>
                          </div>
                          <small className="mt-0.5 block text-xs text-[var(--brown-mocha)]">
                            {tt.description || "Kategori tiket resmi"} • Sisa{" "}
                            {rem} tiket
                          </small>
                        </div>
                        <div className="shrink-0 text-right">
                          <span className="block font-mono text-sm font-bold text-[var(--brown-espresso)]">
                            {formatIDR(price)}
                          </span>
                          {phase?.name && (
                            <span className="text-[10px] font-semibold text-[var(--brown-mocha)]">
                              {phase.name}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-2">
                  {concert.tiers.map((t) => {
                    const active = t.id === selectedCuratedTier?.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setSelectedTierId(t.id);
                          setSelectedSeatIds([]);
                          setQuantity(1);
                        }}
                        className={`cg-zone-btn ${active ? "active" : ""}`}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <strong className="text-sm text-[var(--brown-espresso)]">
                              {t.name}
                            </strong>
                            <span className="rounded-full bg-[rgba(184,122,75,0.16)] px-2 py-0.5 text-[10px] font-bold text-[var(--accent-terracotta)]">
                              {getTierTagLabel(t.name, undefined, t.id)}
                            </span>
                          </div>
                          <small className="mt-0.5 block text-xs text-[var(--brown-mocha)]">
                            {t.zoneDesc} • Sisa {t.remaining} tiket
                          </small>
                        </div>
                        <div className="shrink-0 text-right font-mono text-sm font-bold text-[var(--brown-espresso)]">
                          {formatIDR(t.price)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Denah Kursi Bernomor (untuk tier SEATED backend maupun katalog lokal) atau Detail Zona Terpilih */}
            {isSeatedMode ? (
              <div className="space-y-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-primary)] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[var(--brown-espresso)]">
                    Pilih Kursi ({selectedSeatIds.length}/{maxQty})
                  </span>
                  <div className="flex items-center gap-2.5 text-[10px] font-semibold text-[var(--brown-mocha)]">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-cream-card)]" />
                      Tersedia
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[var(--brown-espresso)]" />
                      Dipilih
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[var(--bg-cream-muted)]" />
                      Terisi
                    </span>
                  </div>
                </div>

                {isSeatedBackend && loadingSeats ? (
                  <p className="py-3 text-center text-xs text-[var(--brown-mocha)]">
                    Memuat denah kursi...
                  </p>
                ) : seatsByRow.length === 0 ? (
                  <p className="py-2 text-xs text-[var(--brown-mocha)]">
                    Kursi dapat dipilih langsung di halaman checkout.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {seatsByRow.map(([rowLabel, rowSeats]) => (
                      <div key={rowLabel} className="flex items-center gap-2">
                        <span className="w-5 shrink-0 font-mono text-[11px] font-bold text-[var(--brown-mocha)]">
                          {rowLabel}
                        </span>
                        <div className="grid flex-1 grid-cols-5 gap-1.5 sm:flex sm:flex-wrap">
                          {rowSeats.map((seat) => {
                            const available =
                              (seat.status || "").toUpperCase() === "AVAILABLE";
                            const selected = selectedSeatIds.includes(seat.id);
                            return (
                              <button
                                key={seat.id}
                                type="button"
                                disabled={!available}
                                onClick={() => toggleSeat(seat.id)}
                                className={`cursor-pointer rounded-lg border px-1.5 py-1.5 text-center font-mono text-[11px] font-bold transition sm:min-w-[42px] sm:px-2 ${
                                  selected
                                    ? "border-[var(--brown-espresso)] bg-[var(--brown-espresso)] text-[var(--accent-gold)]"
                                    : available
                                      ? "border-[var(--border-strong)] bg-[var(--bg-cream-card)] text-[var(--brown-espresso)] hover:border-[var(--accent-caramel)]"
                                      : "cursor-not-allowed border-transparent bg-[var(--bg-cream-muted)] text-[var(--brown-latte)] line-through opacity-60"
                                }`}
                              >
                                {seat.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {selectedSeatLabels.length > 0 && (
                  <p className="text-xs font-semibold text-[var(--accent-terracotta)]">
                    Kursi dipilih: {selectedSeatLabels.join(", ")}
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-primary)] p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-bold text-[var(--brown-espresso)]">
                  <Sparkles
                    size={13}
                    className="text-[var(--accent-caramel)]"
                  />
                  Keunggulan Zona Terpilih
                </p>
                <ul className="space-y-1.5 text-xs text-[var(--brown-cocoa)]">
                  {(useLiveBackendTiers && activeBackendTT
                    ? [
                        activeBackendTT.description ||
                          "Area resmi sesuai kategori tiket",
                        activeBackendPhase
                          ? `Fase harga aktif: ${activeBackendPhase.name}`
                          : "Kuota resmi real-time",
                        "E-Ticket QR terenkripsi diterbitkan setelah pembayaran",
                      ]
                    : selectedCuratedTier
                      ? getCuratedTierPerks(
                          selectedCuratedTier.id,
                          selectedCuratedTier.zoneDesc,
                        )
                      : []
                  ).map((perk) => (
                    <li key={perk} className="flex items-start gap-1.5">
                      <Check
                        size={13}
                        className="mt-0.5 shrink-0 text-[var(--status-sage)]"
                      />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Jumlah Tiket (untuk non-seated) */}
            {!isSeatedMode && (
              <div className="flex items-center justify-between rounded-xl bg-[var(--bg-cream-secondary)] px-3.5 py-2.5">
                <div>
                  <strong className="flex items-center gap-1.5 text-xs text-[var(--brown-espresso)]">
                    <Ticket
                      size={13}
                      className="text-[var(--accent-caramel)]"
                    />
                    Jumlah Tiket
                  </strong>
                  <small className="text-[11px] text-[var(--brown-mocha)]">
                    Maks. {maxQty} tiket per transaksi
                  </small>
                </div>
                <div className="inline-flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="Kurangi jumlah"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-cream-card)] font-bold text-[var(--brown-espresso)] hover:border-[var(--accent-caramel)]"
                  >
                    −
                  </button>
                  <strong className="min-w-[18px] text-center font-mono text-sm text-[var(--brown-espresso)]">
                    {quantity}
                  </strong>
                  <button
                    type="button"
                    aria-label="Tambah jumlah"
                    onClick={() => {
                      if (quantity < Math.min(maxQty, Math.max(1, activeRemaining))) {
                        setQuantity((q) => q + 1);
                      } else {
                        onToast(`Maksimal pembelian ${maxQty} tiket per transaksi.`);
                      }
                    }}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-cream-card)] font-bold text-[var(--brown-espresso)] hover:border-[var(--accent-caramel)]"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            {/* Ringkasan Pilihan & Tombol Beli Sekarang */}
            <div className="space-y-3 border-t border-dashed border-[var(--border-strong)] pt-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <span className="block text-[11px] text-[var(--brown-mocha)]">
                    {useLiveBackendTiers
                      ? activeBackendTT?.name
                      : selectedCuratedTier?.name}{" "}
                    · {effectiveQty} tiket
                  </span>
                  <strong className="font-serif text-sm text-[var(--brown-espresso)]">
                    Estimasi Harga Tiket
                  </strong>
                </div>
                <span className="font-mono text-lg font-bold text-[var(--brown-espresso)]">
                  {formatIDR(subtotalEstimate)}
                </span>
              </div>

              <button
                type="button"
                onClick={handleBuyNow}
                disabled={activeRemaining <= 0}
                className="cg-btn cg-btn-primary cg-btn-lg w-full disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>
                  {activeRemaining <= 0 ? "Tiket Habis" : "Beli Sekarang"}
                </span>
                {activeRemaining > 0 && <ArrowRight size={16} />}
              </button>

              <p className="text-center text-[11px] text-[var(--brown-mocha)]">
                Data pemegang tiket, kode promo, dan metode pembayaran dipilih
                pada halaman checkout berikutnya.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
