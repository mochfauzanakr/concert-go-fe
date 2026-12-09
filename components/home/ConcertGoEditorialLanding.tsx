"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Check,
  Coffee,
  Copy,
  Heart,
  Search,
  Ticket,
  Users,
} from "lucide-react";
import {
  CURATED_CITIES,
  CURATED_CONCERTS,
  CURATED_VENUES,
  type CuratedConcert,
} from "@/lib/curatedConcerts";
import { loadLiveBackendCatalog } from "@/lib/backend-events";
import { AuthPopupModal } from "@/components/auth/AuthPopupModal";
import { VisitorHeader } from "@/components/layout/VisitorHeader";
import {
  ConcertCarouselRow,
  type CarouselConcertItem,
} from "@/components/home/ConcertCarouselRow";
import { GenreQuickStrip } from "@/components/home/GenreQuickStrip";
import { PromoterAndCityStrip } from "@/components/home/PromoterAndCityStrip";
import { useSessionState } from "@/lib/session-state";
import { useFavoritesStore } from "@/lib/store";
import SiteFooter from "@/components/SiteFooter";
import { SatisfactionMarquee } from "@/components/home/SatisfactionMarquee";
import { HeroTicketSlider } from "@/components/home/HeroTicketSlider";
import { BookingModal } from "@/components/home/BookingModal";
import { TicketWalletModal } from "@/components/home/TicketWalletModal";

function totalRemaining(concert: CuratedConcert): number {
  return concert.tiers.reduce((sum, t) => sum + t.remaining, 0);
}

export function ConcertGoEditorialLanding() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionUser = useSessionState((s) => s.user);
  const favoriteIds = useFavoritesStore((s) => s.favoriteIds);

  const [search, setSearch] = useState("");
  const [city, setCity] = useState("all");
  const [genre, setGenre] = useState("all");
  const [sort, setSort] = useState("date");
  const [liveConcerts, setLiveConcerts] = useState<CuratedConcert[] | null>(
    null,
  );

  useEffect(() => {
    let active = true;
    loadLiveBackendCatalog().then((res) => {
      if (active && res.connected) {
        setLiveConcerts(res.curated);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const sourceConcerts = useMemo(() => {
    if (!liveConcerts || liveConcerts.length === 0) return CURATED_CONCERTS;
    const liveIds = new Set(liveConcerts.map((c) => c.id));
    return [
      ...liveConcerts,
      ...CURATED_CONCERTS.filter((c) => !liveIds.has(c.id)),
    ];
  }, [liveConcerts]);
  const availableCities = useMemo(() => {
    const citySet = new Set<string>(CURATED_CITIES);
    for (const c of sourceConcerts) {
      if (c.city) citySet.add(c.city);
    }
    return Array.from(citySet);
  }, [sourceConcerts]);

  const [activeConcert, setActiveConcert] = useState<CuratedConcert | null>(
    null,
  );
  const [ticketsModalOpen, setTicketsModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialTab, setAuthInitialTab] = useState<"login" | "register">(
    "login",
  );
  const [authReturnTo, setAuthReturnTo] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [promoCopied, setPromoCopied] = useState(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const authParam = searchParams.get("auth");
    if (authParam === "login" || authParam === "register") {
      setAuthInitialTab(authParam);
      setAuthReturnTo(searchParams.get("returnTo"));
      setAuthModalOpen(true);
    }
  }, [searchParams]);

  useEffect(() => {
    const anyOpen =
      Boolean(activeConcert) || ticketsModalOpen || authModalOpen;
    document.body.style.overflow = anyOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [activeConcert, ticketsModalOpen, authModalOpen]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (authModalOpen) {
          setAuthModalOpen(false);
          return;
        }
        if (activeConcert) setActiveConcert(null);
        if (ticketsModalOpen) setTicketsModalOpen(false);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [authModalOpen, activeConcert, ticketsModalOpen]);

  function showToast(msg: string) {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }

  const filteredConcerts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = sourceConcerts.filter((c) => {
      const matchesSearch =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.artist.toLowerCase().includes(q) ||
        c.genre.toLowerCase().includes(q) ||
        c.venue.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q);
      const matchesCity = city === "all" || c.city === city;
      const matchesGenre = genre === "all" || c.genre === genre;
      return matchesSearch && matchesCity && matchesGenre;
    });

    list.sort((a, b) => {
      const minA = Math.min(...a.tiers.map((t) => t.price));
      const minB = Math.min(...b.tiers.map((t) => t.price));
      if (sort === "price-asc") return minA - minB;
      if (sort === "price-desc") return minB - minA;
      return a.dateISO.localeCompare(b.dateISO);
    });

    return list;
  }, [sourceConcerts, search, city, genre, sort]);

  // 3 Pola Baris Rekomendasi dengan de-duplikasi 4 kartu teratas agar tidak repetitif
  const rekomendasiConcerts = filteredConcerts;

  const populerConcerts = useMemo(() => {
    const sorted = [...filteredConcerts].sort((a, b) => {
      const statusWeight = (s: CuratedConcert["status"]) =>
        s === "low" ? 0 : s === "vip" ? 1 : 2;
      const diffStatus = statusWeight(a.status) - statusWeight(b.status);
      if (diffStatus !== 0) return diffStatus;
      return totalRemaining(a) - totalRemaining(b);
    });
    if (sorted.length < 12) return sorted;
    const topRekIds = new Set(rekomendasiConcerts.slice(0, 4).map((c) => c.id));
    const fresh = sorted.filter((c) => !topRekIds.has(c.id));
    const dup = sorted.filter((c) => topRekIds.has(c.id));
    return [...fresh, ...dup];
  }, [filteredConcerts, rekomendasiConcerts]);

  const favoritConcerts = useMemo(() => {
    const sorted = [...filteredConcerts].sort((a, b) => {
      const favA = favoriteIds.includes(a.id) ? 1 : 0;
      const favB = favoriteIds.includes(b.id) ? 1 : 0;
      if (favA !== favB) return favB - favA;
      const featA = a.featured ? 1 : 0;
      const featB = b.featured ? 1 : 0;
      if (featA !== featB) return featB - featA;
      const maxA = Math.max(...a.tiers.map((t) => t.price));
      const maxB = Math.max(...b.tiers.map((t) => t.price));
      return maxB - maxA;
    });
    if (sorted.length < 12) return sorted;
    const usedIds = new Set([
      ...rekomendasiConcerts.slice(0, 4).map((c) => c.id),
      ...populerConcerts.slice(0, 4).map((c) => c.id),
    ]);
    const fresh = sorted.filter(
      (c) => favoriteIds.includes(c.id) || !usedIds.has(c.id),
    );
    const dup = sorted.filter(
      (c) => !favoriteIds.includes(c.id) && usedIds.has(c.id),
    );
    return [...fresh, ...dup];
  }, [filteredConcerts, favoriteIds, rekomendasiConcerts, populerConcerts]);

  const detailBase = sessionUser ? "/user/events" : "/events";
  const filterKey = `${search}-${city}-${genre}-${sort}`;

  function openBookingFor(concertId: string) {
    const found = sourceConcerts.find((c) => c.id === concertId);
    if (found) setActiveConcert(found);
  }

  function resetAllFilters() {
    setSearch("");
    setCity("all");
    setGenre("all");
    setSort("date");
  }

  function handleWishlistToast(wasSaved: boolean, title: string) {
    showToast(
      wasSaved
        ? `"${title}" dihapus dari wishlist.`
        : `"${title}" disimpan ke wishlist favorit.`,
    );
  }

  function toCarouselItems(list: CuratedConcert[]): CarouselConcertItem[] {
    return list.map((c) => ({
      id: c.id,
      title: c.title,
      artist: c.artist,
      genre: c.genre,
      city: c.city,
      venue: c.venue,
      day: c.day,
      month: c.month,
      timeRange: c.timeRange,
      priceFrom: Math.min(...c.tiers.map((t) => t.price)),
      image: c.image,
      imagePos: c.imagePos,
      statusLabel: c.statusLabel,
      statusTone: c.status,
      detailHref: `${detailBase}/${c.id}`,
      onQuickBook: () => openBookingFor(c.id),
    }));
  }

  return (
    <div id="top">
      <VisitorHeader
        isLanding
        onOpenAuth={() => {
          setAuthInitialTab("login");
          setAuthReturnTo(null);
          setAuthModalOpen(true);
        }}
        onLoggedOut={() => {
          showToast("Anda telah keluar dari akun Concert-Go.");
          setAuthInitialTab("login");
          setAuthReturnTo(null);
          setAuthModalOpen(true);
        }}
      />

      <main>
        {/* Editorial Split Hero Section */}
        <section className="cg-hero-section">
          <div className="cg-container cg-hero-grid">
            <div>
              <div className="cg-eyebrow-pill">
                <span className="cg-eyebrow-line" aria-hidden="true" />
                <span>
                  Kurasi Musim 2026–2027 · {sourceConcerts.length} Konser Aktif
                </span>
              </div>
              <h1 className="cg-hero-title">
                Rasakan Denyut Musik Live dalam Balutan <em>Kehangatan</em>.
              </h1>
              <p className="cg-hero-subtitle">
                Platform kurasi konser intim, sesi akustik, dan orkestra pilihan
                di Indonesia. Pilih kursi terbaik secara transparan, bayar dalam
                hitungan detik, dan simpan E-Ticket bergaya klasik.
              </p>

              <div className="cg-hero-cta-group">
                <a href="#concerts" className="cg-btn cg-btn-primary cg-btn-lg">
                  <span>Jelajahi Jadwal Konser</span>
                  <ArrowRight size={18} aria-hidden="true" />
                </a>
                <Link
                  href={detailBase}
                  className="cg-btn cg-btn-secondary cg-btn-lg"
                >
                  Lihat Semua ({sourceConcerts.length} Tiket)
                </Link>
              </div>

              <div className="cg-hero-metrics">
                <div>
                  <span className="cg-metric-value">
                    {sourceConcerts.length}
                  </span>
                  <span className="cg-metric-label">Konser Aktif</span>
                </div>
                <div className="cg-metric-divider" aria-hidden="true" />
                <div>
                  <span className="cg-metric-value">
                    {availableCities.length}
                  </span>
                  <span className="cg-metric-label">Kota di Indonesia</span>
                </div>
                <div className="cg-metric-divider" aria-hidden="true" />
                <div>
                  <span className="cg-metric-value">100%</span>
                  <span className="cg-metric-label">Harga Transparan</span>
                </div>
              </div>
            </div>

            <HeroTicketSlider
              onSelectConcert={openBookingFor}
              concerts={liveConcerts !== null ? liveConcerts : undefined}
            />
          </div>
        </section>

        {/* Quick Category Icon Strip — bridging Hero & Discovery without gaps */}
        <GenreQuickStrip
          activeGenre={genre}
          onSelectGenre={(nextGenre) => {
            setGenre(nextGenre);
            if (nextGenre !== "all") {
              showToast(`Menampilkan konser genre ${nextGenre}`);
            }
          }}
        />

        {/* Discovery & Rhythmic 3 Carousel Rows + Mid-Promo + Promoters & Cities */}
        <section className="cg-section" id="concerts">
          <div className="cg-container">
            <div className="cg-section-header">
              <div>
                <h2 className="cg-section-title">Jadwal Konser Pilihan</h2>
              </div>
              <p className="cg-section-desc">
                Temukan {sourceConcerts.length} konser aktif di{" "}
                {availableCities.length} kota.
              </p>
            </div>

            <div className="cg-filter-panel">
              <div className="cg-filter-top">
                <div className="cg-search-wrap">
                  <Search
                    size={17}
                    className="cg-search-icon"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="cg-search-input"
                    placeholder="Cari artis, judul konser, genre, atau nama venue..."
                    aria-label="Cari konser"
                  />
                </div>

                <div className="cg-select-group">
                  <select
                    aria-label="Pilih Kota"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="cg-select"
                  >
                    <option value="all">
                      Semua Kota ({availableCities.length})
                    </option>
                    {availableCities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Urutkan"
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    className="cg-select"
                  >
                    <option value="date">Tanggal Terdekat</option>
                    <option value="price-asc">Harga Terendah</option>
                    <option value="price-desc">Harga Tertinggi</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="mb-8 flex flex-wrap items-center justify-between gap-3 text-sm font-medium text-[var(--brown-mocha)]">
              <span>
                Menampilkan{" "}
                <strong className="text-[var(--brown-espresso)]">
                  {filteredConcerts.length}
                </strong>{" "}
                dari{" "}
                <strong className="text-[var(--brown-espresso)]">
                  {sourceConcerts.length}
                </strong>{" "}
                tiket konser (
                {genre === "all" ? "semua genre Indonesia" : `genre ${genre}`})
              </span>
              <div className="flex items-center gap-3">
                {(search ||
                  city !== "all" ||
                  genre !== "all" ||
                  sort !== "date") && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="cursor-pointer text-xs font-bold text-[var(--brown-cocoa)] underline hover:text-[var(--accent-terracotta)]"
                  >
                    Reset Filter
                  </button>
                )}
                <Link
                  href={detailBase}
                  className="font-bold text-[var(--accent-terracotta)] hover:underline"
                >
                  Buka katalog lengkap →
                </Link>
              </div>
            </div>

            {filteredConcerts.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-cream-secondary)] px-6 py-14 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-cream-card)] text-[var(--accent-caramel)] shadow-xs">
                  <Coffee size={22} />
                </div>
                <h3 className="font-serif text-2xl font-bold text-[var(--brown-espresso)]">
                  Belum ada konser yang cocok
                </h3>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--brown-mocha)]">
                  Coba ubah kata kunci pencarian, kota, atau pilih kembali semua
                  genre untuk melihat {sourceConcerts.length} tiket konser.
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="cg-btn cg-btn-secondary cg-btn-sm mt-5"
                >
                  Reset Semua Filter
                </button>
              </div>
            ) : (
              <div className="space-y-12">
                {/* Baris 1: Rekomendasi Pilihan (4 kartu kompak per slide) */}
                <ConcertCarouselRow
                  key={`rek-${filterKey}`}
                  id="rekomendasi"
                  accent="star"
                  title={
                    genre === "all"
                      ? "Rekomendasi Konser Pilihan"
                      : `Rekomendasi ${genre}`
                  }
                  subtitle="Pilihan pertunjukan musik intim terbaik dengan jadwal terdekat untuk Anda."
                  items={toCarouselItems(rekomendasiConcerts)}
                  itemsPerSlide={4}
                  columns={4}
                  viewAllHref={detailBase}
                  viewAllLabel="Lihat Semua"
                  onWishlistToggle={handleWishlistToast}
                />

                {/* Mid-Page Promo Split Banner (2 Kolom Seimbang + Kartu Kupon COKLAT10) */}
                <div
                  id="promo"
                  className="cg-promo-banner-card scroll-mt-24"
                  aria-labelledby="promoHeading"
                >
                  <div className="cg-promo-banner-copy">
                    <h2 id="promoHeading" className="cg-promo-banner-title">
                      Potongan <em>10%</em> untuk Semua Tiket Pertunjukan Intim
                    </h2>
                    <p className="cg-promo-banner-desc">
                      Masukkan kode voucher di samping saat checkout untuk
                      diskon langsung di seluruh {sourceConcerts.length}{" "}
                      konser aktif — tanpa minimum transaksi.
                    </p>
                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <Link
                        href={detailBase}
                        className="cg-btn cg-btn-caramel cg-btn-sm !px-5 !py-2.5"
                      >
                        Gunakan di Katalog
                        <ArrowRight size={15} />
                      </Link>
                    </div>
                  </div>

                  {/* Interactive Perforated Coupon Card on Right Side */}
                  <div className="relative rounded-2xl border border-[#D4A977]/40 bg-[#FAF6F0]/[0.07] p-5 backdrop-blur-xs">
                    <span
                      aria-hidden="true"
                      className="absolute -left-2.5 top-1/2 h-5 w-5 -translate-y-1/2 rounded-full bg-[#2A1C14]"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute -right-2.5 top-1/2 h-5 w-5 -translate-y-1/2 rounded-full bg-[#2A1C14]"
                    />
                    <div className="flex items-center justify-between gap-2 border-b border-dashed border-[#D4A977]/35 pb-3">
                      <span className="text-[11px] font-bold uppercase tracking-widest text-[#FAF6F0]/75">
                        Kode Promo Aktif
                      </span>
                      <span className="rounded-full bg-[#D4A977] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#2A1C14]">
                        HEMAT 10%
                      </span>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <strong className="font-mono text-2xl font-extrabold tracking-[0.14em] text-[#FAF6F0]">
                        COKLAT10
                      </strong>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard
                            ?.writeText("COKLAT10")
                            .catch(() => {});
                          setPromoCopied(true);
                          showToast(
                            "Kode promo COKLAT10 disalin! Gunakan saat checkout.",
                          );
                          setTimeout(() => setPromoCopied(false), 2500);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#FAF6F0] px-4 py-2 text-xs font-bold text-[#2A1C14] shadow-xs transition hover:bg-[#D4A977]"
                      >
                        {promoCopied ? (
                          <>
                            <Check size={14} /> Tersalin
                          </>
                        ) : (
                          <>
                            <Copy size={14} /> Salin Kode
                          </>
                        )}
                      </button>
                    </div>
                    <p className="mt-3 text-[11px] text-[#FAF6F0]/70">
                      Potongan otomatis terhitung saat pembayaran QRIS maupun
                      Virtual Account.
                    </p>
                  </div>
                </div>

                {/* Baris 2: Paling Populer & Sedang Tren (dengan badge peringkat #1-#4) */}
                {filteredConcerts.length > 1 && (
                  <ConcertCarouselRow
                    key={`pop-${filterKey}`}
                    id="populer"
                    accent="flame"
                    title={
                      genre === "all"
                        ? "Konser Paling Populer"
                        : `${genre} Paling Populer`
                    }
                    subtitle="Tiket dengan permintaan tertinggi dan kuota kursi yang paling cepat habis pekan ini."
                    items={toCarouselItems(populerConcerts)}
                    itemsPerSlide={4}
                    columns={4}
                    showRankBadge
                    viewAllHref={detailBase}
                    viewAllLabel="Lihat Semua"
                    onWishlistToggle={handleWishlistToast}
                  />
                )}

                {/* Strip Variasi: Promotor Resmi & Jelajah Berdasarkan Kota */}
                <PromoterAndCityStrip
                  onSelectGenre={(nextGenre, promoterName) => {
                    setCity("all");
                    setGenre(nextGenre);
                    showToast(
                      promoterName
                        ? `Menampilkan kurasi ${nextGenre} (${promoterName})`
                        : `Menampilkan konser genre ${nextGenre}`,
                    );
                  }}
                  onSelectCity={(nextCity) => {
                    setGenre("all");
                    setCity(nextCity);
                    showToast(`Menampilkan jadwal konser di ${nextCity}`);
                  }}
                />

                {/* Baris 3: Paling Banyak Difavoritkan */}
                {filteredConcerts.length > 1 && (
                  <ConcertCarouselRow
                    key={`fav-${filterKey}`}
                    id="difavoritkan"
                    accent="heart"
                    title={
                      genre === "all"
                        ? "Konser Terfavorit Penonton"
                        : `${genre} Terfavorit`
                    }
                    subtitle="Pertunjukan unggulan yang paling banyak disimpan ke wishlist oleh penikmat konser."
                    items={toCarouselItems(favoritConcerts)}
                    itemsPerSlide={4}
                    columns={4}
                    viewAllHref={detailBase}
                    viewAllLabel="Lihat Semua"
                    onWishlistToggle={handleWishlistToast}
                  />
                )}
              </div>
            )}
          </div>
        </section>

        {/* Curated Acoustic Venues Section — clean editorial photo cards */}
        <section className="cg-section-alt" id="venues">
          <div className="cg-container">
            <div className="cg-section-header">
              <div>
                <h2 className="cg-section-title">
                  Venue Pilihan Bernuansa Hangat
                </h2>
              </div>
              <p className="cg-section-desc">
                Setiap lokasi dipilih berdasarkan kualitas akustik ruangan,
                kenyamanan tempat duduk, dan atmosfer intim.
              </p>
            </div>

            <div className="cg-venues-grid">
              {CURATED_VENUES.map((v) => (
                <article key={v.name} className="cg-venue-card group">
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--brown-espresso)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={v.image}
                      alt={v.name}
                      style={{ objectPosition: v.imagePos || "center center" }}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#2A1C14]/70 via-transparent to-transparent" />
                    <span className="absolute bottom-3 right-3 rounded-full bg-[#2A1C14]/80 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#D4A977] backdrop-blur-xs">
                      {v.acoustics}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col gap-2 p-5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-terracotta)]">
                      {v.city}
                    </span>
                    <h3 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
                      {v.name}
                    </h3>
                    <p className="text-sm leading-relaxed text-[var(--brown-mocha)]">
                      {v.desc}
                    </p>
                    <div className="mt-auto flex items-center gap-3 border-t border-[var(--border-subtle)] pt-3.5 text-xs font-semibold text-[var(--brown-cocoa)]">
                      <span className="inline-flex items-center gap-1.5">
                        <Users size={13} className="text-[var(--accent-caramel)]" />
                        {v.capacity}
                      </span>
                      <button
                        type="button"
                        className="ml-auto cursor-pointer font-bold text-[var(--accent-terracotta)] transition hover:underline"
                        onClick={() => {
                          setGenre("all");
                          setCity(v.city);
                          document
                            .getElementById("concerts")
                            ?.scrollIntoView({ behavior: "smooth" });
                          showToast(`Menampilkan konser di kota ${v.city}`);
                        }}
                      >
                        Lihat Jadwal →
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* User Satisfaction Comments Dual-Row Marquee */}
        <SatisfactionMarquee />

        {/* Bottom Balanced Conversion / Quick-Access Banner (Before Footer) */}
        <section
          className="cg-promo-section"
          aria-labelledby="bottomCtaHeading"
        >
          <div className="cg-container">
            <div className="cg-promo-banner-card">
              <div className="cg-promo-banner-copy">
                <h2 id="bottomCtaHeading" className="cg-promo-banner-title">
                  {sessionUser ? (
                    <>
                      Siap Menikmati Pertunjukan <em>Berikutnya</em>?
                    </>
                  ) : (
                    <>
                      Simpan Wishlist &amp; Akses <em>E-Ticket</em> dalam Satu
                      Dompet
                    </>
                  )}
                </h2>
                <p className="cg-promo-banner-desc">
                  {sessionUser
                    ? "Pantau E-Ticket aktif dengan QR Boarding Pass, buka daftar konser favorit Anda, atau jelajahi seluruh 36 jadwal musim ini."
                    : "Daftar gratis dalam 30 detik untuk menyimpan konser incaran, menerima notifikasi pre-sale, dan menyimpan seluruh E-Ticket bergaya klasik Anda."}
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  {sessionUser ? (
                    <>
                      <Link
                        href="/user/tickets"
                        className="cg-btn cg-btn-caramel cg-btn-sm !px-5 !py-2.5"
                      >
                        <Ticket size={15} />
                        Buka E-Ticket Saya
                      </Link>
                      <Link
                        href="/user/wishlist"
                        className="cg-btn cg-btn-sm border border-[#D4A977]/40 bg-[#FAF6F0]/10 !px-5 !py-2.5 text-[#FAF6F0] hover:bg-[#FAF6F0]/20"
                      >
                        <Heart size={15} />
                        Wishlist Favorit
                      </Link>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthInitialTab("register");
                          setAuthReturnTo("/user/events");
                          setAuthModalOpen(true);
                        }}
                        className="cg-btn cg-btn-caramel cg-btn-sm !px-5 !py-2.5"
                      >
                        Daftar Gratis Sekarang
                        <ArrowRight size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthInitialTab("login");
                          setAuthReturnTo("/user/events");
                          setAuthModalOpen(true);
                        }}
                        className="cg-btn cg-btn-sm border border-[#D4A977]/40 bg-[#FAF6F0]/10 !px-5 !py-2.5 text-[#FAF6F0] hover:bg-[#FAF6F0]/20"
                      >
                        Masuk Akun
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Right-side Visual Summary Card */}
              <div className="rounded-2xl border border-[#D4A977]/35 bg-[#FAF6F0]/[0.07] p-5 backdrop-blur-xs">
                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="rounded-xl border border-[#FAF6F0]/10 bg-[#2A1C14]/55 p-3">
                    <strong className="block font-serif text-xl text-[#D4A977]">
                      {CURATED_CONCERTS.length}
                    </strong>
                    <span className="text-[11px] text-[#FAF6F0]/75">
                      Konser Aktif
                    </span>
                  </div>
                  <div className="rounded-xl border border-[#FAF6F0]/10 bg-[#2A1C14]/55 p-3">
                    <strong className="block font-serif text-xl text-[#D4A977]">
                      {CURATED_CITIES.length}
                    </strong>
                    <span className="text-[11px] text-[#FAF6F0]/75">
                      Kota Besar
                    </span>
                  </div>
                  <div className="rounded-xl border border-[#FAF6F0]/10 bg-[#2A1C14]/55 p-3">
                    <strong className="block font-serif text-xl text-[#D4A977]">
                      4.9★
                    </strong>
                    <span className="text-[11px] text-[#FAF6F0]/75">
                      Kepuasan
                    </span>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-dashed border-[#D4A977]/30 pt-3 text-xs text-[#FAF6F0]/75">
                  <span>Verifikasi QR gerbang &lt; 3 detik</span>
                  <Link
                    href={detailBase}
                    className="font-bold text-[#D4A977] hover:underline"
                  >
                    Jelajah Katalog →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />

      <BookingModal
        concert={activeConcert}
        onClose={() => setActiveConcert(null)}
        onSuccess={() => setTicketsModalOpen(true)}
        onOpenAuth={(targetPath) => {
          setAuthInitialTab("login");
          setAuthReturnTo(targetPath || null);
          setAuthModalOpen(true);
        }}
        onToast={showToast}
      />

      <TicketWalletModal
        open={ticketsModalOpen}
        onClose={() => setTicketsModalOpen(false)}
      />

      <AuthPopupModal
        open={authModalOpen}
        initialTab={authInitialTab}
        returnTo={authReturnTo}
        onClose={() => {
          setAuthModalOpen(false);
          if (searchParams.get("auth")) {
            router.replace("/", { scroll: false });
          }
        }}
        onToast={showToast}
      />

      {toastMessage && (
        <div className="cg-toast" role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
