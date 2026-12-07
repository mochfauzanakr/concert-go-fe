"use client";

import { INDONESIAN_GENRES } from "@/lib/curatedConcerts";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import { Badge, Heading, Loading } from "@/components/ui/PlatformUI";

export default function AdminCategoriesPage() {
  const ready = usePlatformReady();
  const events = usePlatformStore((s) => s.events);

  if (!ready) return <Loading />;

  return (
    <div className="space-y-6">
      <Heading
        eyebrow="Taksonomi Kurasi"
        title="Kategori & Genre Musik"
        description="Daftar genre musik Indonesia yang aktif pada filter pencarian dan kurasi konser Concert-Go."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {INDONESIAN_GENRES.map((genre, idx) => {
          const count = events.filter((e) => e.genre === genre).length;
          return (
            <article
              key={genre}
              className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-5 shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-[var(--accent-terracotta)]">
                  GENRE-0{idx + 1}
                </span>
                <Badge tone="success">Aktif</Badge>
              </div>
              <h2 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
                {genre}
              </h2>
              <p className="text-xs text-[var(--brown-mocha)]">
                <strong>{count}</strong> konser terhubung dalam katalog aktif.
              </p>
            </article>
          );
        })}
      </div>
    </div>
  );
}
