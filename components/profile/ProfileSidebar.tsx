"use client";

import Link from "next/link";
import { Eye, Palette } from "lucide-react";
import type { UserProfile } from "@/types/user.types";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";

export function LiveBerandaPreview({ profile }: { profile: UserProfile }) {
  const ready = usePlatformReady();
  const ticketsCount = usePlatformStore((s) => s.tickets.length);

  return (
    <div className="overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-5 shadow-xs">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-terracotta)]">
          <Eye size={14} /> Live Preview Profil
        </p>
      </div>

      <p className="mt-2.5 text-xs leading-relaxed text-[var(--brown-mocha)]">
        Simulasi tampilan kartu identitas dan tema panggung pilihan Anda secara
        real-time:
      </p>

      {/* Mini Editorial Card Simulation */}
      <div className="relative mt-3 flex min-h-[156px] flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-subtle)] p-4 shadow-inner">
        {profile.bgCover ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={profile.bgCover}
              alt="Preview Cover"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#2A1C14]/90 via-[#2A1C14]/65 to-[#2A1C14]/75" />
            <div className="relative z-10 text-[#FAF6F0]">
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-caramel)] px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                <Palette size={10} /> Tema Kustom Aktif
              </span>
              <p className="mt-1.5 font-serif text-lg font-bold">
                Halo, {profile.name}
              </p>
              <p className="mt-0.5 line-clamp-2 text-[11px] text-[#FAF6F0]/80">
                {ready ? ticketsCount : 0} E-Ticket aktif · Favorit:{" "}
                {profile.favoriteGenre || "Jazz & Soul"} di{" "}
                {profile.city || "Jakarta"}.
              </p>
            </div>
            <div className="relative z-10 mt-3 flex items-center justify-between">
              <span className="rounded-full bg-[#FAF6F0]/15 px-2.5 py-1 text-[10px] font-semibold text-[#FAF6F0] backdrop-blur-xs">
                Tiket Saya ({ready ? ticketsCount : 0})
              </span>
            </div>
          </>
        ) : (
          <div className="relative z-10 flex h-full flex-col justify-between bg-[var(--bg-cream-secondary)]/50">
            <div>
              <span className="inline-flex rounded-full bg-[var(--brown-espresso)] px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[var(--accent-gold)]">
                Akun Terverifikasi
              </span>
              <p className="mt-1.5 font-serif text-lg font-bold text-[var(--brown-espresso)]">
                Halo, {profile.name}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--brown-mocha)]">
                Tema standar Coklat Krem-an. Anda memiliki{" "}
                {ready ? ticketsCount : 0} E-Ticket aktif.
              </p>
            </div>
            <div className="mt-3">
              <span className="inline-block rounded-full bg-[var(--brown-espresso)] px-3 py-1 text-[10px] font-semibold text-[#FAF6F0]">
                Lihat Tiket Saya
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 border-t border-[var(--border-subtle)] pt-3 text-center">
        <Link
          href="/user/homepage"
          className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent-terracotta)] hover:underline"
        >
          Kunjungi Beranda Sekarang →
        </Link>
      </div>
    </div>
  );
}
