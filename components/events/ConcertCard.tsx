"use client";

import Link from "next/link";
import { Clock, Heart, MapPin } from "lucide-react";
import { useFavoritesStore } from "@/lib/store";
import { formatIDR } from "@/lib/curatedConcerts";

export type ConcertCardProps = {
  id: string;
  title: string;
  artist: string;
  genre: string;
  city: string;
  venue: string;
  day: string;
  month: string;
  timeRange: string;
  priceFrom: number;
  image: string;
  imagePos?: string;
  statusLabel?: string;
  statusTone?: "available" | "low" | "vip";
  detailHref: string;
  ctaHref?: string;
  ctaLabel?: string;
  rank?: number;
  compact?: boolean;
  onQuickBook?: () => void;
  onWishlistToggle?: (wasSaved: boolean, title: string) => void;
};

export function ConcertCard({
  id,
  title,
  artist,
  genre,
  city,
  venue,
  day,
  month,
  timeRange,
  priceFrom,
  image,
  imagePos = "center center",
  statusLabel,
  statusTone = "available",
  detailHref,
  ctaHref,
  ctaLabel = "Pilih Tiket",
  rank,
  compact = false,
  onQuickBook,
  onWishlistToggle,
}: ConcertCardProps) {
  const { favoriteIds, toggleFavorite } = useFavoritesStore();
  const isFav = favoriteIds.includes(id);

  const badgeClass =
    statusTone === "low"
      ? "cg-status-low"
      : statusTone === "vip"
        ? "cg-status-vip"
        : "cg-status-available";

  return (
    <article className="cg-concert-card group">
      <div
        className={`cg-concert-media ${compact ? "!aspect-[16/10]" : ""}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image}
          alt={title}
          style={{ objectPosition: imagePos }}
          loading="lazy"
          onError={(event) => {
            const img = event.currentTarget;
            if (img.dataset.fallback !== "true") {
              img.dataset.fallback = "true";
              img.src = "/assets/hero-concert.jpg";
            }
          }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#2A1C14]/70 via-transparent to-transparent" />

        <div className="cg-date-stamp">
          <strong>{day}</strong>
          <span>{month}</span>
        </div>

        <button
          type="button"
          aria-label={isFav ? "Hapus dari wishlist" : "Simpan ke wishlist"}
          onClick={() => {
            toggleFavorite(id);
            onWishlistToggle?.(isFav, title);
          }}
          className={`absolute right-3 top-3 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border backdrop-blur-sm transition ${
            isFav
              ? "border-transparent bg-[var(--accent-terracotta)] text-white shadow-sm"
              : "border-white/25 bg-[#2A1C14]/55 text-white hover:bg-[#2A1C14]"
          }`}
        >
          <Heart size={14} fill={isFav ? "currentColor" : "none"} />
        </button>

        {statusLabel && statusTone !== "available" && (
          <div className="absolute bottom-2.5 left-3 z-10">
            <span className={`cg-status-badge ${badgeClass} shadow-xs`}>
              {statusLabel}
            </span>
          </div>
        )}

        {typeof rank === "number" && (
          <div className="absolute bottom-2.5 right-3 z-10">
            <span className="inline-flex items-center rounded-full border border-[#D4A977]/60 bg-[#2A1C14]/90 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#D4A977] shadow-sm backdrop-blur-xs">
              #{rank}
            </span>
          </div>
        )}
      </div>

      <div
        className={`cg-concert-body ${compact ? "!gap-2 !p-4" : ""}`}
      >
        <div className="cg-concert-genre">{genre}</div>
        <h3
          className={`cg-concert-title ${
            compact ? "!line-clamp-2 !text-[1.05rem] !leading-snug" : ""
          }`}
        >
          <Link
            href={detailHref}
            className="transition-colors hover:text-[var(--accent-terracotta)]"
          >
            {title}
          </Link>
        </h3>
        <p className={`cg-concert-artist ${compact ? "!text-xs" : ""}`}>
          {artist}
        </p>

        <div className={`cg-concert-meta ${compact ? "!gap-1 !text-xs" : ""}`}>
          <span className="flex items-center gap-1.5">
            <MapPin
              size={13}
              className="shrink-0 text-[var(--accent-caramel)]"
              aria-hidden="true"
            />
            <span className="truncate">
              {venue}, {city}
            </span>
          </span>
          <span className="flex items-center gap-1.5">
            <Clock
              size={13}
              className="shrink-0 text-[var(--accent-caramel)]"
              aria-hidden="true"
            />
            <span>{timeRange}</span>
          </span>
        </div>

        <div
          className={`cg-concert-footer ${
            compact ? "!mt-auto !pt-3 !gap-2" : ""
          }`}
        >
          <div className="min-w-0">
            <small className="block text-[10px] text-[var(--brown-mocha)]">
              Mulai dari
            </small>
            <div
              className={`cg-price-mono ${compact ? "!text-[0.95rem]" : ""}`}
            >
              {formatIDR(priceFrom)}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {onQuickBook ? (
              <>
                {!compact && (
                  <Link
                    href={detailHref}
                    className="cg-btn cg-btn-ghost cg-btn-sm !px-3"
                  >
                    Detail
                  </Link>
                )}
                <button
                  type="button"
                  className={`cg-btn cg-btn-primary cg-btn-sm ${
                    compact ? "!px-3.5 !py-1.5 !text-xs" : ""
                  }`}
                  onClick={onQuickBook}
                >
                  {ctaLabel}
                </button>
              </>
            ) : (
              <Link
                href={ctaHref || detailHref}
                className={`cg-btn cg-btn-primary cg-btn-sm ${
                  compact ? "!px-3.5 !py-1.5 !text-xs" : ""
                }`}
              >
                {ctaLabel}
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
