import Link from "next/link";
import { Compass, Home, Music2 } from "lucide-react";
import { VisitorHeader } from "@/components/layout/VisitorHeader";
import SiteFooter from "@/components/SiteFooter";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-cream-primary)] text-[var(--brown-espresso)]">
      <VisitorHeader />
      <main className="cg-container flex flex-1 items-center justify-center py-16">
        <section className="w-full max-w-xl rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-8 text-center shadow-lg sm:p-12">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--brown-espresso)] text-[var(--accent-gold)] shadow-sm">
            <Music2 size={28} />
          </div>
          <span className="cg-section-kicker">Halaman Tidak Ditemukan · 404</span>
          <h1 className="mt-1 font-serif text-3xl font-bold text-[var(--brown-espresso)] sm:text-4xl">
            Panggung yang Anda Cari Tidak Tersedia
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[var(--brown-mocha)]">
            Tautan mungkin telah berubah atau konser sudah berakhir. Anda dapat
            kembali ke beranda atau menjelajahi 36 jadwal konser aktif lainnya.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/" className="cg-btn cg-btn-primary cg-btn-lg">
              <Home size={16} /> Kembali ke Beranda
            </Link>
            <Link href="/events" className="cg-btn cg-btn-secondary cg-btn-lg">
              <Compass size={16} /> Jelajahi 36 Konser
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
