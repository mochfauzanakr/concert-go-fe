"use client";

import { ArrowRight, BadgeCheck } from "lucide-react";
import {
  CURATED_CITY_SPOTLIGHTS,
  CURATED_CONCERTS,
  CURATED_PROMOTERS,
  type CuratedPromoter,
} from "@/lib/curatedConcerts";

const TONE_AVATAR: Record<CuratedPromoter["tone"], string> = {
  espresso: "bg-[#2A1C14] text-[#D4A977] ring-[#D4A977]/35",
  caramel: "bg-[#B87A4B] text-[#FFFDF9] ring-[#B87A4B]/30",
  terracotta: "bg-[#9A5530] text-[#FAF6F0] ring-[#9A5530]/30",
  sage: "bg-[#4F6B4E] text-[#FAF6F0] ring-[#4F6B4E]/30",
};

export function PromoterAndCityStrip({
  onSelectGenre,
  onSelectCity,
}: {
  onSelectGenre: (genre: string, label?: string) => void;
  onSelectCity: (city: string) => void;
}) {
  return (
    <div className="space-y-12 py-2">
      {/* Blok A: Promotor & Kurator Resmi */}
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-secondary)]/70 p-6 sm:p-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h3 className="font-serif text-2xl font-bold text-[var(--brown-espresso)] sm:text-[1.75rem]">
              Promotor &amp; Kurator Pilihan
            </h3>
            <p className="mt-1 text-sm text-[var(--brown-mocha)]">
              Penyelenggara pertunjukan terverifikasi dengan standar akustik dan
              tata panggung terbaik di Indonesia.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
          {CURATED_PROMOTERS.map((promoter) => (
            <article
              key={promoter.id}
              className="group flex flex-col items-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-4 text-center shadow-2xs transition hover:-translate-y-1 hover:border-[var(--accent-caramel)]/60 hover:shadow-md"
            >
              <div className="relative">
                <div
                  className={`flex h-14 w-14 items-center justify-center rounded-full font-serif text-lg font-bold tracking-wide ring-4 ${TONE_AVATAR[promoter.tone]}`}
                >
                  {promoter.initials}
                </div>
                <span
                  title="Promotor Terverifikasi"
                  className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--bg-cream-card)] text-[var(--status-sage)] shadow-xs"
                >
                  <BadgeCheck size={15} />
                </span>
              </div>

              <h4 className="mt-3 line-clamp-1 font-serif text-sm font-bold text-[var(--brown-espresso)]">
                {promoter.name}
              </h4>
              <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[var(--brown-mocha)]">
                {promoter.tagline}
              </p>

              <p className="mt-2.5 text-[11px] font-medium text-[var(--brown-mocha)]">
                {promoter.showsCount} konser · {promoter.city}
              </p>

              <button
                type="button"
                onClick={() => {
                  onSelectGenre(promoter.specialty, promoter.name);
                  document.getElementById("concerts")?.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                  });
                }}
                className="mt-3.5 inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-cream-primary)] px-3 py-1.5 text-[11px] font-bold text-[var(--brown-espresso)] transition group-hover:border-[var(--brown-espresso)] group-hover:bg-[var(--brown-espresso)] group-hover:text-[var(--bg-cream-primary)]"
              >
                Lihat {promoter.specialty.split(" ")[0]}
                <ArrowRight size={12} />
              </button>
            </article>
          ))}
        </div>
      </div>

      {/* Blok B: Jelajah Berdasarkan Kota */}
      <div>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="font-serif text-2xl font-bold text-[var(--brown-espresso)] sm:text-[1.75rem]">
              Jelajah Konser Berdasarkan Kota
            </h3>
          </div>
          <p className="text-sm text-[var(--brown-mocha)]">
            Pilih kota tujuanmu untuk langsung menyaring jadwal pertunjukan
            aktif.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
          {CURATED_CITY_SPOTLIGHTS.map((spot) => {
            const count = CURATED_CONCERTS.filter(
              (c) => c.city === spot.city,
            ).length;
            return (
              <button
                key={spot.city}
                type="button"
                onClick={() => {
                  onSelectCity(spot.city);
                  document.getElementById("concerts")?.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                  });
                }}
                className="group relative aspect-[16/11] w-full cursor-pointer overflow-hidden rounded-2xl border border-[var(--border-subtle)] text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={spot.image}
                  alt={`Konser di ${spot.city}`}
                  style={{ objectPosition: spot.imagePos }}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#2A1C14]/90 via-[#2A1C14]/35 to-transparent" />

                <span className="absolute right-3 top-3 inline-flex items-center rounded-full bg-[#FAF6F0]/90 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#2A1C14] backdrop-blur-xs">
                  {count} Konser
                </span>

                <div className="absolute inset-x-0 bottom-0 p-3.5 text-[#FAF6F0]">
                  <h4 className="font-serif text-lg font-bold leading-tight">
                    {spot.city}
                  </h4>
                  <p className="mt-0.5 line-clamp-1 text-[11px] text-[#FAF6F0]/80">
                    {spot.vibe}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
