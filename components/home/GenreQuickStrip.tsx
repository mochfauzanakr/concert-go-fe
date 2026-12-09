"use client";

import type { ComponentType } from "react";
import {
  Disc3,
  Drum,
  Guitar,
  Headphones,
  Mic2,
  Music,
  Radio,
  Sparkles,
  Zap,
} from "lucide-react";
import {
  CURATED_CONCERTS,
  INDONESIAN_GENRES,
  type IndonesianGenre,
} from "@/lib/curatedConcerts";

type IconComponent = ComponentType<{ size?: number; className?: string }>;

const GENRE_META: Record<
  IndonesianGenre,
  { shortLabel: string; Icon: IconComponent }
> = {
  "Pop Indonesia": { shortLabel: "Pop Indo", Icon: Mic2 },
  "Indie & Folk": { shortLabel: "Indie Folk", Icon: Guitar },
  "Jazz & Soul": { shortLabel: "Jazz & Soul", Icon: Disc3 },
  "Dangdut & Koplo": { shortLabel: "Koplo", Icon: Drum },
  "Rock & Alternatif": { shortLabel: "Rock Live", Icon: Zap },
  "R&B & Hip-Hop": { shortLabel: "R&B & Hip-Hop", Icon: Headphones },
  "Orkestra & Etnik Nusantara": { shortLabel: "Orkestra", Icon: Music },
  "EDM & Elektronik": { shortLabel: "EDM Sunset", Icon: Radio },
};

export function GenreQuickStrip({
  activeGenre,
  onSelectGenre,
  embedded = false,
}: {
  activeGenre: string;
  onSelectGenre: (genre: string) => void;
  embedded?: boolean;
}) {
  const countsByGenre = INDONESIAN_GENRES.reduce<Record<string, number>>(
    (acc, g) => {
      acc[g] = CURATED_CONCERTS.filter((c) => c.genre === g).length;
      return acc;
    },
    {},
  );

  function handlePick(targetGenre: string) {
    onSelectGenre(targetGenre);
    document.getElementById("concerts")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  const grid = (
    <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 lg:grid-cols-9">
          <button
            type="button"
            onClick={() => handlePick("all")}
            className={`group flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border px-2 py-2.5 text-center transition ${
              activeGenre === "all"
                ? "border-[var(--brown-espresso)] bg-[var(--brown-espresso)] text-[var(--bg-cream-primary)] shadow-sm"
                : "border-transparent bg-[var(--bg-cream-primary)] text-[var(--brown-espresso)] hover:border-[var(--accent-caramel)]/50 hover:bg-[var(--bg-cream-secondary)]"
            }`}
          >
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-full transition ${
                activeGenre === "all"
                  ? "bg-[var(--accent-caramel)] text-white"
                  : "bg-[var(--bg-cream-secondary)] text-[var(--accent-terracotta)] group-hover:bg-[var(--accent-caramel)] group-hover:text-white"
              }`}
            >
              <Sparkles size={17} />
            </span>
            <span className="line-clamp-1 text-[11px] font-bold leading-tight">
              Semua Genre
            </span>
            <span
              className={`font-mono text-[10px] ${
                activeGenre === "all"
                  ? "text-[var(--accent-gold)]"
                  : "text-[var(--brown-mocha)]"
              }`}
            >
              {CURATED_CONCERTS.length} acara
            </span>
          </button>

          {INDONESIAN_GENRES.map((genre) => {
            const { shortLabel, Icon } = GENRE_META[genre];
            const isActive = activeGenre === genre;
            return (
              <button
                key={genre}
                type="button"
                onClick={() => handlePick(genre)}
                className={`group flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border px-2 py-2.5 text-center transition ${
                  isActive
                    ? "border-[var(--brown-espresso)] bg-[var(--brown-espresso)] text-[var(--bg-cream-primary)] shadow-sm"
                    : "border-transparent bg-[var(--bg-cream-primary)] text-[var(--brown-espresso)] hover:border-[var(--accent-caramel)]/50 hover:bg-[var(--bg-cream-secondary)]"
                }`}
              >
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-full transition ${
                    isActive
                      ? "bg-[var(--accent-caramel)] text-white"
                      : "bg-[var(--bg-cream-secondary)] text-[var(--brown-cocoa)] group-hover:bg-[var(--accent-caramel)] group-hover:text-white"
                  }`}
                >
                  <Icon size={17} />
                </span>
                <span className="line-clamp-1 text-[11px] font-bold leading-tight">
                  {shortLabel}
                </span>
                <span
                  className={`font-mono text-[10px] ${
                    isActive
                      ? "text-[var(--accent-gold)]"
                      : "text-[var(--brown-mocha)]"
                  }`}
                >
                  {countsByGenre[genre] ?? 0} acara
                </span>
              </button>
            );
          })}
        </div>
  );

  if (embedded) {
    return (
      <section
        aria-label="Pintasan kategori genre konser"
        className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-3.5 shadow-2xs"
      >
        {grid}
      </section>
    );
  }

  return (
    <section
      aria-label="Pintasan kategori genre konser"
      className="border-y border-[var(--border-subtle)] bg-[var(--bg-cream-card)]/90 py-4 shadow-[0_6px_24px_rgba(42,28,20,0.03)]"
    >
      <div className="cg-container">{grid}</div>
    </section>
  );
}
