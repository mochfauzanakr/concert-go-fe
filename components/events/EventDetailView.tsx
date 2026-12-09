"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Calendar,
  Check,
  Clock,
  Heart,
  Info,
  MapPin,
  Mic2,
  ShieldCheck,
  Sparkles,
  Ticket,
} from "lucide-react";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import { eventById, fullDate, money, remainingSeats } from "@/lib/domain/model";
import { useFavoritesStore } from "@/lib/store";
import { mapBackendEventDetail } from "@/lib/backend-events";
import { eventService } from "@/services/event.service";
import { ticketService } from "@/services/ticket.service";
import type { PlatformEvent } from "@/lib/domain/types";
import {
  isPricingPhaseCurrentlyActive,
  isUuid,
  parseDecimal,
  type BackendTicketType,
} from "@/types/order.types";
import {
  ActionLink,
  Badge,
  Button,
  Empty,
  EventImage,
  Loading,
  UserShell,
} from "@/components/ui/PlatformUI";
import { EditorialPageHero } from "@/components/ui/EditorialPageHero";
import { ConcertCard } from "@/components/events/ConcertCard";
import { VisitorHeader } from "@/components/layout/VisitorHeader";
import SiteFooter from "@/components/SiteFooter";
import { useSessionState } from "@/lib/session-state";

export function EventDetailView({
  id,
  publicView = false,
}: {
  id: string;
  publicView?: boolean;
}) {
  const ready = usePlatformReady();
  const store = usePlatformStore();
  const router = useRouter();
  const user = useSessionState((s) => s.user);
  const { favoriteIds, toggleFavorite } = useFavoritesStore();
  const [selectedTier, setSelectedTier] = useState("");
  const [qty, setQty] = useState(1);
  const [backendEvent, setBackendEvent] = useState<PlatformEvent | null>(null);
  const [backendTicketTypes, setBackendTicketTypes] = useState<
    BackendTicketType[]
  >([]);
  const [loadingBackend, setLoadingBackend] = useState(() => isUuid(id));

  useEffect(() => {
    if (!isUuid(id)) {
      setBackendEvent(null);
      setBackendTicketTypes([]);
      setLoadingBackend(false);
      return;
    }
    let active = true;
    setLoadingBackend(true);
    Promise.all([
      eventService.getEventById(id),
      ticketService.getEventTicketTypes(id).catch(() => ({ data: [] as BackendTicketType[] })),
    ])
      .then(([evRes, ttRes]) => {
        if (!active) return;
        const tts = Array.isArray(ttRes.data) ? ttRes.data : [];
        setBackendTicketTypes(tts);
        if (evRes.data) {
          setBackendEvent(mapBackendEventDetail(evRes.data, tts));
        }
      })
      .catch(() => {
        if (active) {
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
  }, [id]);

  const backHref = publicView ? "/events" : "/user/events";

  const body = !ready || loadingBackend ? (
    <Loading />
  ) : (() => {
    const event = backendEvent || eventById(store.events, id);
    if (!event) {
      return (
        <Empty
          title="Konser tidak ditemukan"
          description="Acara ini tidak tersedia atau tautan telah kedaluwarsa."
          action={<ActionLink href={backHref}>Kembali ke Katalog</ActionLink>}
        />
      );
    }

    const isBackend = Boolean(backendEvent && isUuid(event.id));
    const activeTierName =
      selectedTier || event.ticketTiers[0]?.name || "Regular";
    const activeTier =
      event.ticketTiers.find((t) => t.name === activeTierName) ||
      event.ticketTiers[0];
    const matchedBackendTT = isBackend
      ? backendTicketTypes.find((tt) => tt.name === activeTier?.name) ||
        backendTicketTypes[0]
      : undefined;
    const matchedBackendPhase = matchedBackendTT
      ? matchedBackendTT.pricingPhases.find((p) =>
          isPricingPhaseCurrentlyActive(p),
        ) || matchedBackendTT.pricingPhases[0]
      : undefined;
    const tierSeats = matchedBackendTT
      ? Math.max(0, matchedBackendTT.availableCount)
      : remainingSeats(event, store.orders, activeTier?.name);
    const totalSeats = isBackend
      ? Math.max(0, event.capacity)
      : remainingSeats(event, store.orders);
    const maxOrderQty = isBackend ? 5 : 4;
    const isFav = favoriteIds.includes(event.id);
    const canOrder = event.status === "published" && tierSeats > 0;

    const relatedEvents = store.events
      .filter(
        (item) =>
          item.status === "published" &&
          item.id !== event.id &&
          (item.genre === event.genre || item.city === event.city),
      )
      .slice(0, 3);

    function goToCheckout() {
      const params = new URLSearchParams({
        event: event!.id,
        tier: activeTier.name,
        qty: String(qty),
      });
      if (matchedBackendTT) params.set("ticketTypeId", matchedBackendTT.id);
      if (matchedBackendPhase) params.set("phaseId", matchedBackendPhase.id);
      const target = `/user/checkout?${params.toString()}`;
      if (!user) {
        router.push(`/?auth=login&returnTo=${encodeURIComponent(target)}`);
      } else {
        router.push(target);
      }
    }

    return (
      <>
        <EditorialPageHero
          eyebrow={`${event.genre} · ${event.city}`}
          title={event.title}
          description={`${event.artist} — Diselenggarakan oleh ${event.promoter} di ${event.venue}.`}
          back={{ href: backHref, label: "Kembali ke Katalog Konser" }}
          action={
            <button
              type="button"
              onClick={() => toggleFavorite(event.id)}
              className={`cg-btn cg-btn-sm ${
                isFav
                  ? "cg-btn-caramel"
                  : "border border-[#D4A977]/35 bg-[#FAF6F0]/10 text-[#FAF6F0] hover:bg-[#FAF6F0]/20"
              }`}
            >
              <Heart size={15} fill={isFav ? "currentColor" : "none"} />
              {isFav ? "Tersimpan di Wishlist" : "Simpan ke Wishlist"}
            </button>
          }
          stats={[
            {
              label: "Tanggal & Jam",
              value: event.date,
              hint: event.time,
            },
            {
              label: "Venue Akustik",
              value: event.venue,
              hint: event.city,
            },
            {
              label: "Harga Mulai Dari",
              value: money(event.priceFrom),
              hint: `Sisa ${totalSeats} kursi tersedia`,
            },
          ]}
        />

        {event.status !== "published" && (
          <div className="rounded-2xl border border-[rgba(154,85,48,0.3)] bg-[var(--status-low-bg)] px-5 py-4 text-sm font-semibold text-[var(--accent-terracotta)]">
            Status acara: {event.status.toUpperCase()}.{" "}
            {event.reason || "Pemesanan tiket saat ini ditutup."}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left Column: Poster, Info Cards, Lineup, Rundown & Syarat Masuk */}
          <div className="space-y-6 lg:col-span-7">
            <div className="relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--brown-espresso)] shadow-md">
              <EventImage
                src={event.image}
                alt={event.title}
                style={{ objectPosition: event.imagePos || "center center" }}
                className="aspect-[16/10] w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#2A1C14]/75 via-transparent to-transparent" />
              {event.status !== "published" && (
                <div className="absolute left-4 top-4">
                  <Badge tone="danger">{event.status}</Badge>
                </div>
              )}
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#FAF6F0]/90">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Sparkles size={14} className="text-[#D4A977]" />
                  {event.interestedCount}
                </span>
                <span className="font-mono text-[11px] text-[#FAF6F0]/80">
                  {totalSeats} kursi tersedia
                </span>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-4 shadow-2xs">
                <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--brown-mocha)]">
                  <Calendar size={14} className="text-[var(--accent-caramel)]" />
                  Jadwal
                </p>
                <p className="mt-1.5 font-serif text-base font-bold text-[var(--brown-espresso)]">
                  {fullDate(event.eventDate)}
                </p>
                <p className="text-xs text-[var(--brown-mocha)]">{event.time}</p>
              </div>
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-4 shadow-2xs">
                <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--brown-mocha)]">
                  <MapPin size={14} className="text-[var(--accent-caramel)]" />
                  Lokasi Venue
                </p>
                <p className="mt-1.5 font-serif text-base font-bold text-[var(--brown-espresso)]">
                  {event.venue}
                </p>
                <p className="text-xs text-[var(--brown-mocha)]">
                  {event.address}
                </p>
              </div>
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-4 shadow-2xs">
                <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--brown-mocha)]">
                  <Building2 size={14} className="text-[var(--accent-caramel)]" />
                  Promotor
                </p>
                <p className="mt-1.5 font-serif text-base font-bold text-[var(--brown-espresso)]">
                  {event.promoter}
                </p>
                <p className="text-xs text-[var(--brown-mocha)]">
                  Mitra Resmi Concert-Go
                </p>
              </div>
            </div>

            <section className="space-y-6 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-xs">
              <div>
                <h2 className="font-serif text-2xl font-bold text-[var(--brown-espresso)]">
                  Tentang Pertunjukan
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--brown-cocoa)]">
                  {event.blurb}
                </p>
              </div>

              {event.lineup.length > 0 && (
                <div className="border-t border-[var(--border-subtle)] pt-5">
                  <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--brown-mocha)]">
                    <Mic2 size={14} className="text-[var(--accent-caramel)]" />
                    Daftar Penampil (Lineup)
                  </h3>
                  <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                    {event.lineup.map((act, index) => (
                      <div
                        key={act}
                        className="flex items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-secondary)]/70 px-4 py-3"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--brown-espresso)] font-mono text-xs font-bold text-[var(--accent-gold)]">
                          0{index + 1}
                        </span>
                        <span className="text-sm font-bold text-[var(--brown-espresso)]">
                          {act}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {event.rundown.length > 0 && (
                <div className="border-t border-[var(--border-subtle)] pt-5">
                  <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--brown-mocha)]">
                    <Clock size={14} className="text-[var(--accent-caramel)]" />
                    Susunan Acara (Rundown)
                  </h3>
                  <ol className="mt-4 space-y-3 border-l-2 border-[var(--accent-caramel)]/40 pl-5">
                    {event.rundown.map((item) => (
                      <li
                        key={item.time}
                        className="relative rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-primary)] px-4 py-3"
                      >
                        <span
                          aria-hidden="true"
                          className="absolute -left-[27px] top-4 h-3 w-3 rounded-full border-2 border-[var(--bg-cream-card)] bg-[var(--accent-caramel)]"
                        />
                        <span className="block font-mono text-xs font-bold text-[var(--accent-terracotta)]">
                          {item.time}
                        </span>
                        <span className="mt-0.5 block text-sm font-semibold text-[var(--brown-espresso)]">
                          {item.act}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              <div className="rounded-2xl border border-[rgba(184,122,75,0.28)] bg-[var(--bg-cream-secondary)]/80 p-4 text-xs text-[var(--brown-cocoa)]">
                <p className="flex items-center gap-2 font-bold text-[var(--brown-espresso)]">
                  <Info size={15} className="text-[var(--accent-terracotta)]" />
                  Ketentuan Masuk Gerbang Venue
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-5 leading-relaxed">
                  <li>
                    Pintu gerbang dibuka 60 menit sebelum pertunjukan utama dimulai.
                  </li>
                  <li>
                    Siapkan kode QR E-Ticket dari menu <strong>Tiket Saya</strong>{" "}
                    beserta kartu identitas resmi sesuai nama pemegang tiket.
                  </li>
                  <li>
                    Setiap kode QR hanya berlaku untuk satu kali pemindaian check-in.
                  </li>
                </ul>
              </div>
            </section>
          </div>

          {/* Right Column: Interactive Stage Map & Tier Booking */}
          <aside className="lg:col-span-5">
            <div className="sticky top-24 space-y-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-md">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-[var(--brown-espresso)]">
                  <Ticket size={18} className="text-[var(--accent-caramel)]" />
                  Pilih Zona &amp; Tiket
                </h2>
                <span className="rounded-full bg-[var(--bg-cream-secondary)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--brown-mocha)]">
                  Maks. {maxOrderQty} / order
                </span>
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-secondary)] p-4">
                <div className="mb-3 rounded-xl bg-[var(--brown-espresso)] py-2.5 text-center font-mono text-[11px] font-bold tracking-[0.14em] text-[var(--accent-gold)] shadow-xs">
                  PANGGUNG UTAMA • LIVE STAGE
                </div>

                <div className="space-y-2">
                  {event.ticketTiers.map((tier) => {
                    const matchedTT = isBackend
                      ? backendTicketTypes.find((tt) => tt.name === tier.name)
                      : undefined;
                    const seats = matchedTT
                      ? Math.max(0, matchedTT.availableCount)
                      : remainingSeats(event, store.orders, tier.name);
                    const matchedPhase = matchedTT
                      ? matchedTT.pricingPhases.find((p) =>
                          isPricingPhaseCurrentlyActive(p),
                        ) || matchedTT.pricingPhases[0]
                      : undefined;
                    const displayPrice = matchedPhase
                      ? parseDecimal(matchedPhase.price)
                      : tier.price;
                    const selected = activeTier?.name === tier.name;
                    return (
                      <button
                        key={tier.name}
                        type="button"
                        onClick={() => setSelectedTier(tier.name)}
                        className={`cg-zone-btn ${selected ? "active" : ""}`}
                      >
                        <div>
                          <strong className="block text-sm text-[var(--brown-espresso)]">
                            {tier.name}
                          </strong>
                          <small className="text-xs text-[var(--brown-mocha)]">
                            Sisa {seats} tiket · {tier.perks[0] || "Akses resmi"}
                          </small>
                        </div>
                        <span className="font-mono text-sm font-bold text-[var(--brown-espresso)]">
                          {money(displayPrice)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {activeTier && (
                <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-primary)] p-4 text-xs text-[var(--brown-cocoa)]">
                  <p className="font-bold text-[var(--brown-espresso)]">
                    Fasilitas {activeTier.name}:
                  </p>
                  <ul className="space-y-1.5">
                    {activeTier.perks.map((perk) => (
                      <li key={perk} className="flex items-center gap-2">
                        <Check size={13} className="shrink-0 text-[var(--status-sage)]" />
                        {perk}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex items-center justify-between rounded-2xl bg-[var(--bg-cream-secondary)] px-4 py-3">
                <div>
                  <p className="text-xs font-bold text-[var(--brown-espresso)]">
                    Jumlah Tiket
                  </p>
                  <p className="text-[11px] text-[var(--brown-mocha)]">
                    Sisa zona: {tierSeats} tiket
                  </p>
                </div>
                <div className="inline-flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="Kurangi tiket"
                    onClick={() => setQty((n) => Math.max(1, n - 1))}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-cream-card)] font-bold hover:bg-[var(--bg-cream-muted)]"
                  >
                    −
                  </button>
                  <span className="font-mono text-base font-bold">{qty}</span>
                  <button
                    type="button"
                    aria-label="Tambah tiket"
                    onClick={() =>
                      setQty((n) =>
                        Math.min(maxOrderQty, Math.max(1, tierSeats), n + 1),
                      )
                    }
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-cream-card)] font-bold hover:bg-[var(--bg-cream-muted)]"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex items-baseline justify-between border-t border-dashed border-[var(--border-strong)] pt-4">
                <span className="text-sm text-[var(--brown-mocha)]">
                  Subtotal ({qty} tiket)
                </span>
                <span className="font-mono text-xl font-bold text-[var(--brown-espresso)]">
                  {money((activeTier?.price || 0) * qty)}
                </span>
              </div>

              <Button
                className="w-full"
                disabled={!canOrder}
                onClick={goToCheckout}
              >
                {canOrder
                  ? "Lanjut ke Checkout →"
                  : "Tiket Zona Ini Tidak Tersedia"}
              </Button>

              <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-[var(--brown-mocha)]">
                <ShieldCheck size={14} className="text-[var(--status-sage)]" />
                Gunakan kode <strong className="font-mono">COKLAT10</strong> di
                checkout untuk diskon 10%.
              </p>
            </div>
          </aside>
        </div>

        {relatedEvents.length > 0 && (
          <section className="space-y-5 border-t border-[var(--border-subtle)] pt-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="font-serif text-2xl font-bold text-[var(--brown-espresso)]">
                Konser Lain yang Mungkin Anda Suka
              </h2>
              <Link
                href={backHref}
                className="text-sm font-bold text-[var(--accent-terracotta)] hover:underline"
              >
                Lihat seluruh 36 konser →
              </Link>
            </div>
            <div className="cg-concerts-grid">
              {relatedEvents.map((rel) => {
                const relSeats = remainingSeats(rel, store.orders);
                return (
                  <ConcertCard
                    key={rel.id}
                    id={rel.id}
                    title={rel.title}
                    artist={rel.artist}
                    genre={rel.genre}
                    city={rel.city}
                    venue={rel.venue}
                    day={rel.dayMonth.day}
                    month={rel.dayMonth.month}
                    timeRange={rel.time}
                    priceFrom={rel.priceFrom}
                    image={rel.image}
                    imagePos={rel.imagePos}
                    statusLabel={
                      relSeats > 0 ? `Sisa ${relSeats} kursi` : "Terjual Habis"
                    }
                    statusTone={relSeats <= 25 ? "low" : "available"}
                    detailHref={`${backHref}/${rel.id}`}
                  />
                );
              })}
            </div>
          </section>
        )}
      </>
    );
  })();

  if (publicView) {
    return (
      <div className="flex min-h-screen flex-col bg-[var(--bg-cream-primary)] text-[var(--brown-espresso)]">
        <VisitorHeader />
        <main className="cg-container flex-1 space-y-8 py-8 sm:py-10">
          {body}
        </main>
        <SiteFooter />
      </div>
    );
  }

  return <UserShell>{body}</UserShell>;
}
