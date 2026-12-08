"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Home, Menu, ShieldCheck, User, X } from "lucide-react";
import { useSessionState } from "@/lib/session-state";
import { ProfileDropdown } from "@/components/layout/ProfileDropdown";
import { NavbarRealtimeClock } from "@/components/layout/NavbarRealtimeClock";

type VisitorHeaderProps = {
  isLanding?: boolean;
  onOpenAuth?: () => void;
  onLoggedOut?: () => void;
  extraRightAction?: ReactNode;
};

const LANDING_ANCHORS = [
  { href: "#concerts", label: "Jelajah Konser" },
  { href: "#venues", label: "Venue Akustik" },
  { href: "#komentar", label: "Komentar" },
];

type Crumb = { label: string; href?: string };

function resolveBreadcrumbs(pathname: string, isLoggedIn: boolean): Crumb[] {
  const catalogHref = isLoggedIn ? "/user/events" : "/events";

  if (pathname === "/events" || pathname === "/user/events") {
    return [
      { label: "Beranda", href: "/" },
      { label: "Katalog Konser" },
    ];
  }
  if (pathname.startsWith("/events/") || pathname.startsWith("/user/events/")) {
    return [
      { label: "Beranda", href: "/" },
      { label: "Katalog Konser", href: catalogHref },
      { label: "Detail Konser" },
    ];
  }
  if (pathname === "/user/tickets") {
    return [
      { label: "Beranda", href: "/" },
      { label: "Dompet" },
      { label: "E-Ticket Saya" },
    ];
  }
  if (pathname.startsWith("/user/tickets/")) {
    return [
      { label: "Beranda", href: "/" },
      { label: "E-Ticket Saya", href: "/user/tickets" },
      { label: "Detail Boarding Pass" },
    ];
  }
  if (pathname === "/user/orders") {
    return [
      { label: "Beranda", href: "/" },
      { label: "Transaksi" },
      { label: "Pesanan Saya" },
    ];
  }
  if (pathname.startsWith("/user/orders/")) {
    return [
      { label: "Beranda", href: "/" },
      { label: "Pesanan Saya", href: "/user/orders" },
      { label: "Detail Invoice" },
    ];
  }
  if (pathname === "/user/wishlist") {
    return [
      { label: "Beranda", href: "/" },
      { label: "Koleksi" },
      { label: "Wishlist Favorit" },
    ];
  }
  if (pathname === "/user/notifications") {
    return [
      { label: "Beranda", href: "/" },
      { label: "Akun", href: "/user/profile" },
      { label: "Notifikasi" },
    ];
  }
  if (pathname === "/user/profile") {
    return [
      { label: "Beranda", href: "/" },
      { label: "Akun" },
      { label: "Profil Saya" },
    ];
  }
  if (pathname === "/user/settings") {
    return [
      { label: "Beranda", href: "/" },
      { label: "Akun", href: "/user/profile" },
      { label: "Pengaturan & Sandi" },
    ];
  }
  if (pathname === "/user/security") {
    return [
      { label: "Beranda", href: "/" },
      { label: "Akun", href: "/user/profile" },
      { label: "Keamanan Perangkat" },
    ];
  }
  if (pathname === "/user/help" || pathname === "/user/feedback") {
    return [
      { label: "Beranda", href: "/" },
      { label: "Layanan" },
      { label: "Pusat Bantuan" },
    ];
  }
  if (pathname === "/reset-password") {
    return [
      { label: "Beranda", href: "/" },
      { label: "Keamanan" },
      { label: "Pulihkan Kata Sandi" },
    ];
  }
  if (pathname === "/verify-email") {
    return [
      { label: "Beranda", href: "/" },
      { label: "Akun" },
      { label: "Verifikasi Email" },
    ];
  }
  if (pathname === "/auth/callback") {
    return [
      { label: "Beranda", href: "/" },
      { label: "Otentikasi" },
      { label: "Login Google" },
    ];
  }
  if (pathname === "/account-access") {
    return [
      { label: "Beranda", href: "/" },
      { label: "Status Akses Akun" },
    ];
  }
  if (pathname === "/invite-user") {
    return [
      { label: "Beranda", href: "/" },
      { label: "Undangan Tim" },
    ];
  }
  return [
    { label: "Beranda", href: "/" },
    { label: "Concert-Go" },
  ];
}

function CheckoutStepsIndicator() {
  return (
    <nav
      aria-label="Tahapan checkout"
      className="hidden items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] px-4 py-1.5 text-xs shadow-2xs md:flex"
    >
      <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--brown-mocha)]">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--bg-cream-secondary)] font-mono text-[10px] font-bold text-[var(--brown-espresso)]">
          1
        </span>
        Tiket
      </span>
      <ChevronRight size={13} className="text-[var(--brown-latte)]" />
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brown-espresso)] px-2.5 py-0.5 font-bold text-[var(--bg-cream-primary)]">
        <span className="font-mono text-[10px] text-[var(--accent-gold)]">
          2
        </span>
        Pembayaran
      </span>
      <ChevronRight size={13} className="text-[var(--brown-latte)]" />
      <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--brown-mocha)]">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--bg-cream-secondary)] font-mono text-[10px] font-bold text-[var(--brown-mocha)]">
          3
        </span>
        E-Ticket
      </span>
      <span
        aria-hidden="true"
        className="mx-1 h-3.5 w-px bg-[var(--border-subtle)]"
      />
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--status-sage)]">
        <ShieldCheck size={13} /> Aman
      </span>
    </nav>
  );
}

function BreadcrumbPill({
  pathname,
  isLoggedIn,
}: {
  pathname: string;
  isLoggedIn: boolean;
}) {
  const crumbs = resolveBreadcrumbs(pathname, isLoggedIn);

  return (
    <nav
      aria-label="Breadcrumb halaman"
      className="hidden items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] px-4 py-1.5 text-xs shadow-2xs md:flex"
    >
      {crumbs.map((crumb, idx) => {
        const isLast = idx === crumbs.length - 1;
        return (
          <span
            key={`${crumb.label}-${idx}`}
            className="inline-flex items-center gap-1.5"
          >
            {idx > 0 && (
              <ChevronRight
                size={13}
                className="text-[var(--brown-latte)]"
                aria-hidden="true"
              />
            )}
            {crumb.href && !isLast ? (
              <Link
                href={crumb.href}
                className="inline-flex items-center gap-1 font-semibold text-[var(--brown-mocha)] transition hover:text-[var(--accent-terracotta)]"
              >
                {idx === 0 && <Home size={12} aria-hidden="true" />}
                {crumb.label}
              </Link>
            ) : (
              <span
                aria-current={isLast ? "page" : undefined}
                className={
                  isLast
                    ? "font-bold text-[var(--brown-espresso)]"
                    : "font-medium text-[var(--brown-latte)]"
                }
              >
                {crumb.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}

export function VisitorHeader({
  isLanding = false,
  onOpenAuth,
  onLoggedOut,
  extraRightAction,
}: VisitorHeaderProps) {
  const pathname = usePathname();
  const sessionUser = useSessionState((s) => s.user);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isCatalogOrDetail =
    pathname === "/events" ||
    pathname.startsWith("/events/") ||
    pathname === "/user/events" ||
    pathname.startsWith("/user/events/");
  const isCheckout = pathname === "/user/checkout";

  return (
    <header className="cg-site-header">
      <div className="cg-container cg-header-inner">
        {/* Brand Logo: scroll ke atas jika di Beranda, kembali ke '/' jika di halaman lain */}
        {isLanding ? (
          <a
            href="#top"
            className="cg-brand"
            aria-label="Concert-Go Beranda"
            onClick={() => setMobileOpen(false)}
          >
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
              <strong>Concert-Go</strong>
              <small>Intimate Live Curation</small>
            </span>
          </a>
        ) : (
          <Link
            href="/"
            className="cg-brand"
            aria-label="Concert-Go Beranda"
            onClick={() => setMobileOpen(false)}
          >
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
              <strong>Concert-Go</strong>
              <small>Intimate Live Curation</small>
            </span>
          </Link>
        )}

        {/* Slot Tengah Seragam:
            - Beranda -> 3 anchor scroll-to-section
            - Checkout -> Indikator 3 langkah pembayaran
            - Semua sub-halaman lainnya (termasuk Katalog & Detail Konser) -> Breadcrumb Pill */}
        {isLanding ? (
          <nav className="cg-main-nav" aria-label="Navigasi bagian beranda">
            {LANDING_ANCHORS.map((item) => (
              <a key={item.href} href={item.href} className="cg-nav-link">
                {item.label}
              </a>
            ))}
          </nav>
        ) : isCheckout ? (
          <CheckoutStepsIndicator />
        ) : (
          <BreadcrumbPill
            pathname={pathname}
            isLoggedIn={Boolean(sessionUser)}
          />
        )}

        {/* Aksi Kanan: bebas duplikasi dengan ProfileDropdown & tanpa jebakan login bagi guest */}
        <div className="cg-header-actions">
          <NavbarRealtimeClock className="hidden sm:inline-flex" />
          {extraRightAction}

          {sessionUser ? (
            <ProfileDropdown onLoggedOut={onLoggedOut} />
          ) : (
            <>
              {!isLanding && !isCatalogOrDetail && (
                <Link
                  href="/events"
                  className="cg-btn cg-btn-ghost cg-btn-sm cg-hide-mobile"
                >
                  Katalog Konser
                </Link>
              )}

              {onOpenAuth ? (
                <button
                  type="button"
                  className="cg-btn cg-btn-secondary cg-btn-sm"
                  onClick={onOpenAuth}
                >
                  <User size={15} aria-hidden="true" />
                  <span>Masuk / Daftar</span>
                </button>
              ) : (
                <Link
                  href="/?auth=login"
                  className="cg-btn cg-btn-primary cg-btn-sm"
                >
                  <User size={15} aria-hidden="true" />
                  <span>Masuk / Daftar</span>
                </Link>
              )}

              {isLanding && (
                <a
                  href="#concerts"
                  className="cg-btn cg-btn-primary cg-btn-sm cg-hide-mobile"
                >
                  Pesan Tiket
                </a>
              )}
            </>
          )}

          {/* Menu mobile HANYA diperlukan di Beranda untuk 3 anchor section */}
          {isLanding && (
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-label={
                mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"
              }
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] text-[var(--brown-espresso)] transition hover:border-[var(--accent-caramel)] md:hidden"
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          )}
        </div>
      </div>

      {/* Strip Utilitas Mobile (HP < 640px): Jam Real-Time & Navigasi Ringkas */}
      <div className="border-t border-[var(--border-subtle)]/70 bg-[var(--bg-cream-primary)]/95 sm:hidden">
        <div className="cg-container flex items-center justify-between gap-2 py-1.5">
          <NavbarRealtimeClock align="left" showDate={false} />
          {isLanding ? (
            <Link
              href={sessionUser ? "/user/events" : "/events"}
              className="truncate text-[11px] font-bold text-[var(--accent-terracotta)]"
            >
              Katalog Konser →
            </Link>
          ) : (
            <Link
              href="/"
              className="inline-flex min-w-0 items-center gap-1 truncate text-[11px] font-semibold text-[var(--brown-mocha)]"
            >
              <Home size={11} className="shrink-0" aria-hidden="true" />
              <span className="truncate">
                {resolveBreadcrumbs(pathname, Boolean(sessionUser)).at(-1)
                  ?.label || "Beranda"}
              </span>
            </Link>
          )}
        </div>
      </div>

      {/* Drawer Mobile Khusus Beranda */}
      {isLanding && mobileOpen && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-cream-primary)] md:hidden">
          <nav
            aria-label="Navigasi bagian beranda mobile"
            className="cg-container flex flex-col gap-1 py-3"
          >
            {LANDING_ANCHORS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[var(--brown-cocoa)] transition hover:bg-[var(--bg-cream-secondary)] hover:text-[var(--brown-espresso)]"
              >
                {item.label}
              </a>
            ))}
            {!sessionUser && (
              <a
                href="#concerts"
                onClick={() => setMobileOpen(false)}
                className="cg-btn cg-btn-primary cg-btn-sm mt-2 w-full"
              >
                Pesan Tiket
              </a>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
