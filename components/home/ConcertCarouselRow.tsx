"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Flame,
  Heart,
  Sparkles,
} from "lucide-react";
import { ConcertCard } from "@/components/events/ConcertCard";

const DEFAULT_ITEMS_PER_SLIDE = 3;

export type CarouselConcertItem = {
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
  ctaLabel?: string;
  onQuickBook?: () => void;
};

export function ConcertCarouselRow({
  id,
  badge,
  accent = "star",
  title,
  subtitle,
  items,
  itemsPerSlide = DEFAULT_ITEMS_PER_SLIDE,
  columns = 3,
  showRankBadge = false,
  viewAllHref,
  viewAllLabel = "Lihat Semua",
  onWishlistToggle,
}: {
  id: string;
  badge?: string;
  accent?: "star" | "flame" | "heart";
  title: string;
  subtitle: string;
  items: CarouselConcertItem[];
  itemsPerSlide?: number;
  columns?: 3 | 4;
  showRankBadge?: boolean;
  viewAllHref?: string;
  viewAllLabel?: string;
  onWishlistToggle?: (wasSaved: boolean, title: string) => void;
}) {
  const [page, setPage] = useState(0);
  const [direction, setDirection] = useState(1);

  const perSlide = Math.max(1, itemsPerSlide);
  const totalPages = Math.max(1, Math.ceil(items.length / perSlide));
  const safePage = Math.min(page, totalPages - 1);
  const startIndex = safePage * perSlide;
  const visible = items.slice(startIndex, startIndex + perSlide);
  const isCompactRow = columns === 4;

  if (items.length === 0) return null;

  function scrollToSection() {
    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  function goPrev(scroll = false) {
    setDirection(-1);
    setPage((prev) => (prev <= 0 ? totalPages - 1 : prev - 1));
    if (scroll) scrollToSection();
  }

  function goNext(scroll = false) {
    setDirection(1);
    setPage((prev) => (prev + 1) % totalPages);
    if (scroll) scrollToSection();
  }

  function goToPage(target: number, scroll = false) {
    setDirection(target >= safePage ? 1 : -1);
    setPage(target);
    if (scroll) scrollToSection();
  }

  const BadgeIcon =
    accent === "flame" ? Flame : accent === "heart" ? Heart : Sparkles;

  return (
    <div id={id} className="scroll-mt-24 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          {badge && (
            <span className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[var(--accent-caramel)]">
              <BadgeIcon size={13} aria-hidden="true" />
              {badge} · {items.length} Konser
            </span>
          )}
          <h3 className="font-serif text-2xl font-bold text-[var(--brown-espresso)] sm:text-[1.75rem]">
            {title}
          </h3>
          <p className="mt-1 text-sm text-[var(--brown-mocha)]">{subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          {viewAllHref && (
            <Link
              href={viewAllHref}
              className="mr-1 inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] px-3.5 py-1.5 text-xs font-bold text-[var(--accent-terracotta)] shadow-2xs transition hover:border-[var(--accent-caramel)] hover:bg-[var(--bg-cream-secondary)]"
            >
              {viewAllLabel}
              <ArrowRight size={13} />
            </Link>
          )}
          {totalPages > 1 && (
            <>
              <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] px-3 py-1 font-mono text-[11px] font-bold text-[var(--brown-mocha)]">
                {safePage + 1} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => goPrev()}
                aria-label={`Slide sebelumnya untuk ${title}`}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] text-[var(--brown-espresso)] shadow-2xs transition hover:border-[var(--accent-caramel)] hover:bg-[var(--brown-espresso)] hover:text-[var(--bg-cream-primary)]"
              >
                <ChevronLeft size={17} />
              </button>
              <button
                type="button"
                onClick={() => goNext()}
                aria-label={`Slide berikutnya untuk ${title}`}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] text-[var(--brown-espresso)] shadow-2xs transition hover:border-[var(--accent-caramel)] hover:bg-[var(--brown-espresso)] hover:text-[var(--bg-cream-primary)]"
              >
                <ChevronRight size={17} />
              </button>
            </>
          )}
        </div>
      </div>

      <div className="relative">
        {totalPages > 1 && (
          <>
            <button
              type="button"
              onClick={() => goPrev()}
              aria-label={`Sebelumnya di ${title}`}
              className="absolute -left-4 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-cream-card)]/95 text-[var(--brown-espresso)] shadow-lg backdrop-blur-xs transition hover:scale-105 hover:border-[var(--accent-caramel)] hover:bg-[var(--accent-caramel)] hover:text-white xl:flex"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              onClick={() => goNext()}
              aria-label={`Selanjutnya di ${title}`}
              className="absolute -right-4 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-cream-card)]/95 text-[var(--brown-espresso)] shadow-lg backdrop-blur-xs transition hover:scale-105 hover:border-[var(--accent-caramel)] hover:bg-[var(--accent-caramel)] hover:text-white xl:flex"
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}

        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={`${id}-${safePage}`}
            custom={direction}
            initial={{ opacity: 0, x: direction > 0 ? 24 : -24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction > 0 ? -24 : 24 }}
            transition={{ duration: 0.24, ease: "easeOut" }}
            className={isCompactRow ? "cg-concerts-grid-4" : "cg-concerts-grid"}
          >
            {visible.map((item, idx) => (
              <ConcertCard
                key={`${id}-${item.id}`}
                id={item.id}
                title={item.title}
                artist={item.artist}
                genre={item.genre}
                city={item.city}
                venue={item.venue}
                day={item.day}
                month={item.month}
                timeRange={item.timeRange}
                priceFrom={item.priceFrom}
                image={item.image}
                imagePos={item.imagePos}
                statusLabel={item.statusLabel}
                statusTone={item.statusTone}
                detailHref={item.detailHref}
                ctaLabel={item.ctaLabel || "Pilih Tiket"}
                rank={showRankBadge ? startIndex + idx + 1 : undefined}
                compact={isCompactRow}
                onQuickBook={item.onQuickBook}
                onWishlistToggle={onWishlistToggle}
              />
            ))}
          </motion.div>
        </AnimatePresence>
      </div>

      {perSlide > 4 && totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
          <p className="text-xs text-[var(--brown-mocha)]">
            Menampilkan{" "}
            <strong className="font-mono text-[var(--brown-espresso)]">
              {startIndex + 1}–{Math.min(startIndex + perSlide, items.length)}
            </strong>{" "}
            dari{" "}
            <strong className="font-mono text-[var(--brown-espresso)]">
              {items.length}
            </strong>{" "}
            konser
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => goPrev(true)}
              aria-label={`Halaman sebelumnya untuk ${title}`}
              className="flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] px-3 text-xs font-semibold text-[var(--brown-espresso)] transition hover:border-[var(--accent-caramel)] hover:bg-[var(--bg-cream-secondary)]"
            >
              <ChevronLeft size={14} />
              Sebelumnya
            </button>
            {Array.from({ length: totalPages }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => goToPage(idx, true)}
                aria-label={`Halaman ${idx + 1} untuk ${title}`}
                aria-current={idx === safePage ? "page" : undefined}
                className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full font-mono text-xs font-bold transition ${
                  idx === safePage
                    ? "bg-[var(--brown-espresso)] text-[var(--bg-cream-primary)] shadow-2xs"
                    : "border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] text-[var(--brown-mocha)] hover:border-[var(--accent-caramel)] hover:text-[var(--brown-espresso)]"
                }`}
              >
                {idx + 1}
              </button>
            ))}
            <button
              type="button"
              onClick={() => goNext(true)}
              aria-label={`Halaman berikutnya untuk ${title}`}
              className="flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] px-3 text-xs font-semibold text-[var(--brown-espresso)] transition hover:border-[var(--accent-caramel)] hover:bg-[var(--bg-cream-secondary)]"
            >
              Berikutnya
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
