"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import Link from "next/link";
import {
  Check,
  CreditCard,
  Headphones,
  Mail,
  ShieldCheck,
  Ticket,
} from "lucide-react";

const PAYMENT_BADGES = [
  "QRIS",
  "BCA VA",
  "Mandiri VA",
  "BNI VA",
  "GoPay",
  "OVO",
  "Visa",
  "Mastercard",
];

export default function SiteFooter() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  function handleSubscribe(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setEmail("");
    setSubscribed(true);
    setTimeout(() => setSubscribed(false), 4000);
  }

  return (
    <footer className="cg-site-footer">
      {/* Top Trust Signal Strip inside Footer */}
      <div className="cg-container mb-8 border-b border-[#FAF6F0]/12 pb-6">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-2xl border border-[#FAF6F0]/10 bg-[#FAF6F0]/[0.04] px-4 py-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D4A977]/15 text-[#D4A977]">
              <ShieldCheck size={18} />
            </span>
            <div>
              <p className="text-xs font-bold text-[#FAF6F0]">
                Transaksi Terenkripsi TLS
              </p>
              <p className="text-[11px] text-[#FAF6F0]/65">
                Pembayaran resmi &amp; verifikasi instan
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-[#FAF6F0]/10 bg-[#FAF6F0]/[0.04] px-4 py-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D4A977]/15 text-[#D4A977]">
              <Ticket size={18} />
            </span>
            <div>
              <p className="text-xs font-bold text-[#FAF6F0]">
                100% E-Ticket Resmi
              </p>
              <p className="text-[11px] text-[#FAF6F0]/65">
                Kode QR Boarding Pass siap pindai di gerbang
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-[#FAF6F0]/10 bg-[#FAF6F0]/[0.04] px-4 py-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D4A977]/15 text-[#D4A977]">
              <Headphones size={18} />
            </span>
            <div>
              <p className="text-xs font-bold text-[#FAF6F0]">
                Layanan Pengunjung
              </p>
              <p className="text-[11px] text-[#FAF6F0]/65">
                Bantuan tiket, jadwal &amp; refund transparan
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main 4-Column Footer Grid */}
      <div className="cg-container cg-footer-grid">
        <div>
          <Link href="/" className="cg-brand cg-brand-light">
            <span className="cg-brand-mark" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/image/Logo.png"
                alt=""
                width={38}
                height={38}
                className="cg-brand-logo-img"
              />
            </span>
            <span className="cg-brand-text">
              <strong className="text-[#FAF6F0]">Concert-Go</strong>
              <small>Intimate Live Curation</small>
            </span>
          </Link>
          <p className="mt-4 max-w-[34ch] text-sm leading-relaxed text-[#FAF6F0]/75">
            Merangkai momen pertunjukan musik intim di seluruh Indonesia dengan
            pengalaman pemesanan tiket yang hangat, transparan, dan terpercaya.
          </p>
        </div>

        <div className="flex flex-col gap-2 text-sm text-[#FAF6F0]/80">
          <h4 className="mb-1.5 font-serif text-base font-bold text-[var(--accent-gold)]">
            Jelajah &amp; Akun
          </h4>
          <Link href="/#concerts" className="transition hover:text-[#D4A977]">
            Jelajah Konser
          </Link>
          <Link href="/events" className="transition hover:text-[#D4A977]">
            Katalog Lengkap (36 Acara)
          </Link>
          <Link href="/#venues" className="transition hover:text-[#D4A977]">
            Venue Akustik Pilihan
          </Link>
          <Link href="/#komentar" className="transition hover:text-[#D4A977]">
            Komentar &amp; Rating
          </Link>
          <Link href="/user/tickets" className="transition hover:text-[#D4A977]">
            Dompet E-Ticket
          </Link>
          <Link href="/user/help" className="transition hover:text-[#D4A977]">
            Pusat Bantuan &amp; FAQ
          </Link>
        </div>

        <div>
          <h4 className="mb-3 flex items-center gap-1.5 font-serif text-base font-bold text-[var(--accent-gold)]">
            <CreditCard size={15} />
            Metode Pembayaran
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {PAYMENT_BADGES.map((method) => (
              <span
                key={method}
                className="rounded-lg border border-[#FAF6F0]/18 bg-[#FAF6F0]/[0.08] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#FAF6F0]/90"
              >
                {method}
              </span>
            ))}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-[#FAF6F0]/65">
            Konfirmasi pembayaran otomatis tanpa biaya tersembunyi. Gunakan kode{" "}
            <strong className="font-mono text-[#D4A977]">COKLAT10</strong> untuk
            diskon 10%.
          </p>
        </div>

        <div>
          <h4 className="mb-2 flex items-center gap-1.5 font-serif text-base font-bold text-[var(--accent-gold)]">
            <Mail size={15} />
            Buletin Kurasi Mingguan
          </h4>
          <p className="mb-3 text-xs leading-relaxed text-[#FAF6F0]/75">
            Dapatkan jadwal konser intim terbaru &amp; akses pre-sale eksklusif
            langsung ke kotak masuk Anda.
          </p>
          <form onSubmit={handleSubscribe} className="flex gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              aria-label="Email buletin"
              className="min-w-0 flex-1 rounded-full border border-[#FAF6F0]/25 bg-[#FAF6F0]/[0.08] px-4 py-2 text-xs text-white placeholder:text-[#FAF6F0]/50 focus:border-[#D4A977] focus:outline-none"
            />
            <button type="submit" className="cg-btn cg-btn-caramel cg-btn-sm">
              Langganan
            </button>
          </form>
          {subscribed && (
            <p
              role="status"
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-gold)]"
            >
              <Check size={13} />
              Terima kasih! Kurasi mingguan siap dikirim ke email Anda.
            </p>
          )}
        </div>
      </div>

      {/* Bottom Copyright Bar */}
      <div className="cg-container flex flex-wrap items-center justify-between gap-3 pt-6 text-xs text-[#FAF6F0]/65">
        <span>
          © 2026 Concert-Go Indonesia. Kurasi &amp; Tiket Konser Musik Resmi.
        </span>
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/user/help" className="transition hover:text-[#D4A977]">
            Syarat &amp; Ketentuan
          </Link>
          <Link
            href="/user/security"
            className="transition hover:text-[#D4A977]"
          >
            Keamanan Akun
          </Link>
          <Link href="/events" className="transition hover:text-[#D4A977]">
            Semua Jadwal
          </Link>
        </div>
      </div>
    </footer>
  );
}
