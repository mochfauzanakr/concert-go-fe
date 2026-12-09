"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { useFavoritesStore } from "@/lib/store";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import { money, remainingSeats } from "@/lib/domain/model";
import {
  ActionLink,
  Empty,
  Loading,
  Message,
  UserShell,
  inputClass,
  useFeedback,
} from "@/components/ui/PlatformUI";
import { EditorialPageHero } from "@/components/ui/EditorialPageHero";
import { ConcertCard } from "@/components/events/ConcertCard";

export default function WishlistPage() {
  const ready = usePlatformReady();
  const store = usePlatformStore();
  const { favoriteIds } = useFavoritesStore();
  const fb = useFeedback();
  const [genre, setGenre] = useState("Semua");
  const [query, setQuery] = useState("");

  const published = useMemo(
    () => store.events.filter((ev) => ev.status === "published"),
    [store.events],
  );

  const wishlisted = useMemo(
    () => published.filter((ev) => favoriteIds.includes(ev.id)),
    [published, favoriteIds],
  );

  const recommended = useMemo(
    () => published.filter((ev) => !favoriteIds.includes(ev.id)).slice(0, 3),
    [published, favoriteIds],
  );

  const genres = useMemo(
    () => ["Semua", ...Array.from(new Set(wishlisted.map((e) => e.genre)))],
    [wishlisted],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return wishlisted.filter((e) => {
      const matchGenre = genre === "Semua" || e.genre === genre;
      const matchQuery =
        !q ||
        `${e.title} ${e.artist} ${e.city} ${e.venue}`
          .toLowerCase()
          .includes(q);
      return matchGenre && matchQuery;
    });
  }, [wishlisted, genre, query]);

  const lowestPrice = wishlisted.length
    ? Math.min(...wishlisted.map((e) => e.priceFrom))
    : 0;
  const savedCities = Array.from(new Set(wishlisted.map((e) => e.city))).length;

  return (
    <UserShell>
      <EditorialPageHero
        eyebrow="Koleksi Pribadi"
        title="Wishlist Konser Favorit"
        description="Pantau ketersediaan kursi dari pertunjukan yang Anda simpan dan lanjutkan pemesanan kapan saja sebelum kuota habis."
        action={
          <Link
            href="/user/events"
            className="cg-btn cg-btn-caramel cg-btn-sm"
          >
            + Jelajahi 36 Konser
          </Link>
        }
        stats={[
          {
            label: "Konser Disimpan",
            value: `${wishlisted.length} Acara`,
            hint: "Tersinkron otomatis di perangkat ini",
          },
          {
            label: "Sebaran Kota",
            value: `${savedCities} Kota`,
            hint: "Dari daftar favorit Anda",
          },
          {
            label: "Harga Terendah",
            value: lowestPrice > 0 ? money(lowestPrice) : "—",
            hint: "Mulai dari tier termurah",
          },
        ]}
      />

      <Message feedback={fb.feedback} onClose={fb.clear} />

      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <label className="relative flex-1">
            <span className="sr-only">Cari dalam wishlist</span>
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--brown-mocha)]"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari konser, artis, atau kota dalam wishlist..."
              className={`${inputClass} !pl-10`}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            {genres.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGenre(g)}
                className={`cg-pill-btn ${genre === g ? "active" : ""}`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      </div>

      {!ready ? (
        <Loading />
      ) : filtered.length === 0 ? (
        <Empty
          title={
            query || genre !== "Semua"
              ? "Tidak ada acara yang cocok"
              : "Wishlist Anda masih kosong"
          }
          description={
            query || genre !== "Semua"
              ? "Coba ubah kata kunci pencarian atau pilih semua genre."
              : "Tekan ikon hati pada kartu konser di katalog untuk menyimpannya ke daftar favorit Anda."
          }
          action={
            <ActionLink href="/user/events">Mulai Jelajahi Konser</ActionLink>
          }
        />
      ) : (
        <div className="cg-concerts-grid">
          {filtered.map((ev) => {
            const seats = remainingSeats(ev, store.orders);
            return (
              <ConcertCard
                key={ev.id}
                id={ev.id}
                title={ev.title}
                artist={ev.artist}
                genre={ev.genre}
                city={ev.city}
                venue={ev.venue}
                day={ev.dayMonth.day}
                month={ev.dayMonth.month}
                timeRange={ev.time}
                priceFrom={ev.priceFrom}
                image={ev.image}
                imagePos={ev.imagePos}
                statusLabel={seats > 0 ? `Sisa ${seats} kursi` : "Terjual Habis"}
                statusTone={seats <= 25 ? "low" : "available"}
                detailHref={`/user/events/${ev.id}`}
                ctaHref={`/user/checkout?event=${ev.id}`}
                ctaLabel="Beli Tiket"
                onWishlistToggle={(wasSaved, title) =>
                  fb.ok(
                    wasSaved
                      ? `"${title}" dihapus dari wishlist.`
                      : `"${title}" disimpan ke wishlist.`,
                  )
                }
              />
            );
          })}
        </div>
      )}

      {ready && recommended.length > 0 && (
        <section className="space-y-5 border-t border-[var(--border-subtle)] pt-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-serif text-2xl font-bold text-[var(--brown-espresso)]">
              Inspirasi Konser Lainnya
            </h2>
            <Link
              href="/user/events"
              className="text-sm font-bold text-[var(--accent-terracotta)] hover:underline"
            >
              Lihat semua 36 konser →
            </Link>
          </div>
          <div className="cg-concerts-grid">
            {recommended.map((ev) => {
              const seats = remainingSeats(ev, store.orders);
              return (
                <ConcertCard
                  key={ev.id}
                  id={ev.id}
                  title={ev.title}
                  artist={ev.artist}
                  genre={ev.genre}
                  city={ev.city}
                  venue={ev.venue}
                  day={ev.dayMonth.day}
                  month={ev.dayMonth.month}
                  timeRange={ev.time}
                  priceFrom={ev.priceFrom}
                  image={ev.image}
                  imagePos={ev.imagePos}
                  statusLabel={`Sisa ${seats} kursi`}
                  detailHref={`/user/events/${ev.id}`}
                  onWishlistToggle={(wasSaved, title) =>
                    fb.ok(
                      wasSaved
                        ? `"${title}" dihapus dari wishlist.`
                        : `"${title}" ditambahkan ke wishlist.`,
                    )
                  }
                />
              );
            })}
          </div>
        </section>
      )}
    </UserShell>
  );
}
