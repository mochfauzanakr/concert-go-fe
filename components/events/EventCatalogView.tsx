"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, Copy, Search } from "lucide-react";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import { remainingSeats } from "@/lib/domain/model";
import type { PlatformEvent } from "@/lib/domain/types";
import { loadLiveBackendCatalog } from "@/lib/backend-events";
import { INDONESIAN_GENRES } from "@/lib/curatedConcerts";
import { useFavoritesStore } from "@/lib/store";
import {
  Button,
  Empty,
  Loading,
  UserShell,
  inputClass,
} from "@/components/ui/PlatformUI";
import { EditorialPageHero } from "@/components/ui/EditorialPageHero";
import {
  ConcertCarouselRow,
  type CarouselConcertItem,
} from "@/components/home/ConcertCarouselRow";
import { GenreQuickStrip } from "@/components/home/GenreQuickStrip";
import { PromoterAndCityStrip } from "@/components/home/PromoterAndCityStrip";
import { VisitorHeader } from "@/components/layout/VisitorHeader";
import SiteFooter from "@/components/SiteFooter";

export function EventCatalogView({
  publicView = false,
}: {
  publicView?: boolean;
}) {
  const ready = usePlatformReady();
  const store = usePlatformStore();
  const favoriteIds = useFavoritesStore((s) => s.favoriteIds);
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get("q") || "";

  const [query, setQuery] = useState(urlQuery);
  const [city, setCity] = useState("all");
  const [genre, setGenre] = useState("all");
  const [sort, setSort] = useState("date");
  const [promoCopied, setPromoCopied] = useState(false);
  const [backendEvents, setBackendEvents] = useState<PlatformEvent[] | null>(
    null,
  );

  useEffect(() => {
    setQuery(urlQuery);
  }, [urlQuery]);

  useEffect(() => {
    let active = true;
    loadLiveBackendCatalog().then((res) => {
      if (active && res.connected) {
        setBackendEvents(res.platform);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const detailBase = publicView ? "/events" : "/user/events";

  const content = !ready ? (
    <Loading />
  ) : (() => {
    const liveList = backendEvents ?? [];
    const liveIds = new Set(liveList.map((e) => e.id));
    const sourceEvents = [
      ...liveList,
      ...store.events.filter((e) => !liveIds.has(e.id)),
    ];
    const published = sourceEvents.filter((e) => e.status === "published");
    const cities = Array.from(new Set(published.map((e) => e.city))).sort();
    const filtered = published
      .filter(
        (event) =>
          `${event.title} ${event.artist} ${event.genre} ${event.venue} ${event.city}`
            .toLowerCase()
            .includes(query.toLowerCase()) &&
          (city === "all" || event.city === city) &&
          (genre === "all" || event.genre === genre),
      )
      .sort((a, b) => {
        if (sort === "price") return a.priceFrom - b.priceFrom;
        if (sort === "price-desc") return b.priceFrom - a.priceFrom;
        return Date.parse(a.eventDate) - Date.parse(b.eventDate);
      });

    // 3 Pola Baris Rekomendasi dengan de-duplikasi 9 kartu teratas agar tidak monoton
    const rekomendasiEvents = filtered;

    const populerSorted = [...filtered].sort((a, b) => {
      if (b.soldPercentage !== a.soldPercentage) {
        return b.soldPercentage - a.soldPercentage;
      }
      return (
        remainingSeats(a, store.orders) - remainingSeats(b, store.orders)
      );
    });
    const topRekIds = new Set(rekomendasiEvents.slice(0, 9).map((e) => e.id));
    const populerEvents =
      populerSorted.length >= 18
        ? [
            ...populerSorted.filter((e) => !topRekIds.has(e.id)),
            ...populerSorted.filter((e) => topRekIds.has(e.id)),
          ]
        : populerSorted;

    const favoritSorted = [...filtered].sort((a, b) => {
      const favA = favoriteIds.includes(a.id) ? 1 : 0;
      const favB = favoriteIds.includes(b.id) ? 1 : 0;
      if (favA !== favB) return favB - favA;
      const countA = parseFloat(a.interestedCount) || 0;
      const countB = parseFloat(b.interestedCount) || 0;
      return countB - countA;
    });
    const usedIds = new Set([
      ...rekomendasiEvents.slice(0, 9).map((e) => e.id),
      ...populerEvents.slice(0, 9).map((e) => e.id),
    ]);
    const favoritEvents =
      favoritSorted.length >= 27
        ? [
            ...favoritSorted.filter(
              (e) => favoriteIds.includes(e.id) || !usedIds.has(e.id),
            ),
            ...favoritSorted.filter(
              (e) => !favoriteIds.includes(e.id) && usedIds.has(e.id),
            ),
          ]
        : favoritSorted;

    const filterKey = `${query}-${city}-${genre}-${sort}`;

    function resetFilters() {
      setQuery("");
      setCity("all");
      setGenre("all");
      setSort("date");
    }

    function toCarouselItems(list: PlatformEvent[]): CarouselConcertItem[] {
      return list.map((event) => {
        const seats = remainingSeats(event, store.orders);
        const statusTone: "available" | "low" | "vip" =
          seats <= 25
            ? "low"
            : event.badge === "VIP Terbatas"
              ? "vip"
              : "available";
        return {
          id: event.id,
          title: event.title,
          artist: event.artist,
          genre: event.genre,
          city: event.city,
          venue: event.venue,
          day: event.dayMonth.day,
          month: event.dayMonth.month,
          timeRange: event.time,
          priceFrom: event.priceFrom,
          image: event.image,
          imagePos: event.imagePos,
          statusLabel:
            seats <= 0
              ? "Terjual Habis"
              : statusTone === "vip"
                ? "VIP Terbatas"
                : `Sisa ${seats} kursi`,
          statusTone,
          detailHref: `${detailBase}/${event.id}`,
          ctaLabel: "Pilih Tiket",
        };
      });
    }

    return (
      <>
        <EditorialPageHero
          eyebrow="Katalog Konser Musik Indonesia"
          title="Jelajahi Jadwal Konser & Pertunjukan"
          description="Temukan sesi akustik, jazz lounge, pop Indonesia, indie folk, koplo, hingga orkestra pilihan dengan harga transparan dan E-Ticket resmi."
          action={
            <div className="flex flex-wrap gap-2.5">
              {!publicView && (
                <Link
                  href="/user/orders"
                  className="cg-btn cg-btn-sm border border-[#D4A977]/35 bg-[#FAF6F0]/10 text-[#FAF6F0] hover:bg-[#FAF6F0]/20"
                >
                  Pesanan Saya
                </Link>
              )}
              <Link
                href="/user/wishlist"
                className="cg-btn cg-btn-caramel cg-btn-sm"
              >
                Wishlist Favorit
              </Link>
            </div>
          }
          stats={[
            {
              label: "Tiket Konser Aktif",
              value: `${published.length} Acara`,
              hint: "Tersedia untuk pemesanan langsung",
            },
            {
              label: "Genre Musik",
              value: `${INDONESIAN_GENRES.length} Kategori`,
              hint: "Pop, Indie, Jazz, Koplo, Rock, R&B, Orkestra, EDM",
            },
            {
              label: "Sebaran Lokasi",
              value: `${cities.length} Kota`,
              hint: "Venue akustik & gedung heritage pilihan",
            },
          ]}
        />

        {/* Strip Ikon Genre Cepat — menggantikan deretan pill genre dobel */}
        <GenreQuickStrip
          embedded
          activeGenre={genre}
          onSelectGenre={(nextGenre) => setGenre(nextGenre)}
        />

        <section
          id="concerts"
          aria-label="Pencarian dan filter konser"
          className="cg-filter-panel !mb-10 scroll-mt-24"
        >
          <div className="grid gap-3 md:grid-cols-4">
            <label className="relative md:col-span-2">
              <span className="sr-only">Cari konser</span>
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--brown-mocha)]"
              />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari artis, judul konser, venue, atau kota..."
                className={`${inputClass} !bg-[var(--bg-cream-card)] !pl-10`}
              />
            </label>
            <select
              aria-label="Filter kota"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className={`${inputClass} !bg-[var(--bg-cream-card)]`}
            >
              <option value="all">Semua Kota ({cities.length})</option>
              {cities.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <select
              aria-label="Urutkan konser"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className={`${inputClass} !bg-[var(--bg-cream-card)]`}
            >
              <option value="date">Tanggal Terdekat</option>
              <option value="price">Harga Terendah</option>
              <option value="price-desc">Harga Tertinggi</option>
            </select>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--brown-mocha)]">
            <p role="status">
              Menampilkan{" "}
              <strong className="text-[var(--brown-espresso)]">
                {filtered.length}
              </strong>{" "}
              dari{" "}
              <strong className="text-[var(--brown-espresso)]">
                {published.length}
              </strong>{" "}
              konser aktif
              {genre !== "all" ? ` · Genre ${genre}` : ""}
              {city !== "all" ? ` · Kota ${city}` : ""}
            </p>
            {(query || city !== "all" || genre !== "all" || sort !== "date") && (
              <Button
                tone="secondary"
                className="!min-h-8 !px-3 !py-1"
                onClick={resetFilters}
              >
                Reset Filter
              </Button>
            )}
          </div>
        </section>

        {filtered.length === 0 ? (
          <Empty
            title="Belum ada konser yang cocok"
            description="Ubah kata kunci pencarian, pilih kota lain, atau reset filter genre untuk melihat semua jadwal aktif."
            action={
              <Button tone="secondary" onClick={resetFilters}>
                Tampilkan Semua Konser
              </Button>
            }
          />
        ) : (
          <div className="space-y-14">
            {/* Baris 1: Rekomendasi Pilihan (9 kartu / slide) */}
            <ConcertCarouselRow
              key={`cat-rek-${filterKey}`}
              id="rekomendasi"
              accent="star"
              title={
                genre === "all"
                  ? "Rekomendasi Konser Pilihan"
                  : `Rekomendasi ${genre}`
              }
              subtitle="Pilihan pertunjukan musik terbaik dengan jadwal terdekat untuk Anda."
              items={toCarouselItems(rekomendasiEvents)}
              itemsPerSlide={9}
            />

            {/* Pemisah Visual: Banner Promo COKLAT10 (2 Kolom Seimbang) */}
            <div className="cg-promo-banner-card">
              <div className="cg-promo-banner-copy">
                <h2 className="cg-promo-banner-title">
                  Potongan <em>10%</em> untuk Semua Tiket Katalog
                </h2>
                <p className="cg-promo-banner-desc">
                  Salin kode promo di samping dan masukkan saat checkout untuk
                  diskon langsung di seluruh {published.length} konser aktif —
                  tanpa minimum transaksi.
                </p>
              </div>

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
                      navigator.clipboard?.writeText("COKLAT10").catch(() => {});
                      setPromoCopied(true);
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
              </div>
            </div>

            {/* Baris 2: Paling Populer & Sedang Tren (9 kartu + badge #1-#9) */}
            {filtered.length > 1 && (
              <ConcertCarouselRow
                key={`cat-pop-${filterKey}`}
                id="populer"
                accent="flame"
                title={
                  genre === "all"
                    ? "Konser Paling Populer"
                    : `${genre} Paling Populer`
                }
                subtitle="Tiket dengan tingkat penjualan tertinggi yang paling cepat ludes pekan ini."
                items={toCarouselItems(populerEvents)}
                itemsPerSlide={9}
                showRankBadge
              />
            )}

            {/* Pemisah Visual: Promotor Pilihan & Destinasi Kota */}
            <PromoterAndCityStrip
              onSelectGenre={(nextGenre) => {
                setCity("all");
                setGenre(nextGenre);
              }}
              onSelectCity={(nextCity) => {
                setGenre("all");
                setCity(nextCity);
              }}
            />

            {/* Baris 3: Paling Banyak Difavoritkan */}
            {filtered.length > 1 && (
              <ConcertCarouselRow
                key={`cat-fav-${filterKey}`}
                id="difavoritkan"
                accent="heart"
                title={
                  genre === "all"
                    ? "Konser Terfavorit Penonton"
                    : `${genre} Terfavorit`
                }
                subtitle="Pertunjukan yang paling diminati dan paling banyak masuk daftar wishlist."
                items={toCarouselItems(favoritEvents)}
                itemsPerSlide={9}
              />
            )}
          </div>
        )}
      </>
    );
  })();

  if (publicView) {
    return (
      <div className="flex min-h-screen flex-col bg-[var(--bg-cream-primary)] text-[var(--brown-espresso)]">
        <VisitorHeader />
        <main className="cg-container flex-1 space-y-8 py-8 sm:py-10">
          {content}
        </main>
        <SiteFooter />
      </div>
    );
  }

  return <UserShell>{content}</UserShell>;
}
