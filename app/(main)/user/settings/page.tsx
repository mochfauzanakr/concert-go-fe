"use client";

import Link from "next/link";
import { Check, Lock, Shield } from "lucide-react";
import AccountSettings from "@/components/account/AccountSettings";
import { UserShell } from "@/components/ui/PlatformUI";
import { EditorialPageHero } from "@/components/ui/EditorialPageHero";

export default function SettingsPage() {
  return (
    <UserShell>
      <EditorialPageHero
        eyebrow="Preferensi & Proteksi"
        title="Pengaturan & Kata Sandi"
        description="Perbarui kata sandi secara berkala untuk menjaga keamanan dompet E-Ticket QR dan riwayat pesanan konser Anda."
        action={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/user/profile"
              className="cg-btn cg-btn-sm border border-[#D4A977]/35 bg-[#FAF6F0]/10 text-[#FAF6F0] hover:bg-[#FAF6F0]/20"
            >
              Edit Profil
            </Link>
            <Link
              href="/user/security"
              className="cg-btn cg-btn-caramel cg-btn-sm"
            >
              <Shield size={15} /> Sesi Perangkat
            </Link>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="rounded-3xl border border-[rgba(184,122,75,0.28)] bg-[var(--bg-cream-secondary)]/80 p-5 text-xs text-[var(--brown-cocoa)]">
            <p className="flex items-center gap-2 font-bold text-[var(--brown-espresso)]">
              <Lock size={15} className="text-[var(--accent-terracotta)]" />
              Panduan Kata Sandi Aman
            </p>
            <ul className="mt-2.5 space-y-1.5">
              <li className="flex items-center gap-2">
                <Check size={13} className="shrink-0 text-[var(--status-sage)]" />
                Minimal 8 karakter dengan kombinasi huruf &amp; angka.
              </li>
              <li className="flex items-center gap-2">
                <Check size={13} className="shrink-0 text-[var(--status-sage)]" />
                Hindari memakai tanggal lahir atau nama akun.
              </li>
              <li className="flex items-center gap-2">
                <Check size={13} className="shrink-0 text-[var(--status-sage)]" />
                Gunakan kata sandi unik khusus untuk Concert-Go.
              </li>
            </ul>
          </div>
        </div>

        <div className="lg:col-span-8">
          <AccountSettings />
        </div>
      </div>
    </UserShell>
  );
}
