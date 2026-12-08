"use client";

import { useRef } from "react";
import Link from "next/link";
import {
  Camera,
  CheckCircle2,
  Heart,
  ImagePlus,
  MapPin,
  Music2,
  ShoppingBag,
  Ticket,
  Trash2,
} from "lucide-react";
import { type UserProfile, compressImageFile } from "@/lib/userProfile";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import { useFavoritesStore } from "@/lib/store";
import { orderStatus } from "@/lib/domain/model";

export function ProfileHeroCard({
  profile,
  onUpdate,
  onRemoveAvatar,
  onRemoveBackground,
  onSwitchTab,
}: {
  profile: UserProfile;
  onUpdate: (updates: Partial<UserProfile>) => void;
  onRemoveAvatar: () => void;
  onRemoveBackground: () => void;
  onSwitchTab: (tab: "info" | "background" | "avatar" | "genre") => void;
}) {
  const avatarFileRef = useRef<HTMLInputElement>(null);
  const bgFileRef = useRef<HTMLInputElement>(null);

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, {
        maxWidth: 360,
        maxHeight: 360,
        quality: 0.85,
      });
      onUpdate({ avatar: compressed });
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        onUpdate({ avatar: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
    e.target.value = "";
  }

  async function handleBgUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, {
        maxWidth: 1920,
        maxHeight: 1080,
        quality: 0.88,
      });
      onUpdate({ bgCover: compressed });
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        onUpdate({ bgCover: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
    e.target.value = "";
  }

  return (
    <section className="overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] shadow-md">
      {/* Cover Background Area */}
      <div className="relative h-52 w-full overflow-hidden bg-[var(--brown-espresso)] sm:h-64">
        {profile.bgCover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={profile.bgCover}
            alt="Cover Profil"
            className="h-full w-full object-cover object-center transition-transform duration-700 hover:scale-105"
          />
        ) : (
          <div className="h-full w-full bg-[linear-gradient(135deg,#2A1C14_0%,#42291C_55%,#24160F_100%)]">
            <div className="cg-page-hero-pattern" />
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#2A1C14]/85 via-[#2A1C14]/30 to-transparent" />

        {/* Cover Upload / Customize Actions */}
        <div className="absolute right-5 top-4 z-10 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => bgFileRef.current?.click()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D4A977]/40 bg-[#2A1C14]/70 px-3.5 py-1.5 text-xs font-semibold text-[#FAF6F0] backdrop-blur-md transition hover:bg-[#2A1C14]"
          >
            <ImagePlus size={14} className="text-[#D4A977]" />
            Ganti Cover
          </button>
          <input
            ref={bgFileRef}
            type="file"
            accept="image/*"
            onChange={handleBgUpload}
            className="hidden"
          />
          {profile.bgCover && (
            <button
              type="button"
              onClick={onRemoveBackground}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/20 bg-[#2A1C14]/70 px-3 py-1.5 text-xs font-semibold text-[#FAF6F0]/85 backdrop-blur-md transition hover:bg-[#9A5530] hover:text-white"
            >
              <Trash2 size={13} /> Reset Cover
            </button>
          )}
        </div>
      </div>

      {/* Info Profil & Avatar Overlap */}
      <div className="relative px-6 pb-6 pt-2 sm:px-8">
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-end">
          {/* Avatar Lingkaran */}
          <div className="relative -mt-16 shrink-0 sm:-mt-20">
            <div className="relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-4 border-[var(--bg-cream-card)] bg-[linear-gradient(135deg,#B87A4B_0%,#9A5530_55%,#2A1C14_100%)] font-serif text-3xl font-bold text-[#FAF6F0] shadow-xl sm:h-36 sm:w-36">
              {profile.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.avatar}
                  alt={profile.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                profile.initial
              )}
            </div>

            <button
              type="button"
              onClick={() => avatarFileRef.current?.click()}
              title="Unggah Foto Profil Baru"
              aria-label="Unggah Foto Profil Baru"
              className="absolute bottom-1 right-1 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-2 border-[var(--bg-cream-card)] bg-[var(--brown-espresso)] text-[#D4A977] shadow-lg transition-transform hover:scale-110 hover:bg-[var(--accent-terracotta)] hover:text-white"
            >
              <Camera size={16} />
            </button>
            <input
              ref={avatarFileRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarUpload}
              className="hidden"
            />
          </div>

          {/* Identitas User */}
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <h1 className="font-serif text-2xl font-bold text-[var(--brown-espresso)] md:text-3xl">
                {profile.name}
              </h1>
              <span className="rounded-full border border-[rgba(184,122,75,0.3)] bg-[#F4E7D5] px-2.5 py-0.5 text-xs font-bold text-[#8A5126]">
                {profile.badge}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-sage-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--status-sage)]">
                <CheckCircle2 size={12} /> Terverifikasi
              </span>
            </div>

            <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-medium text-[var(--brown-mocha)] sm:justify-start sm:text-sm">
              <span className="font-mono">
                @{profile.username || "penonton"}
              </span>
              {profile.city && (
                <span className="inline-flex items-center gap-1">
                  <MapPin size={13} className="text-[var(--accent-caramel)]" />
                  {profile.city}
                </span>
              )}
              {profile.favoriteGenre && (
                <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent-terracotta)]">
                  <Music2 size={13} />
                  {profile.favoriteGenre}
                </span>
              )}
            </div>

            {profile.bio && (
              <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[var(--brown-cocoa)] sm:text-sm">
                &ldquo;{profile.bio}&rdquo;
              </p>
            )}
          </div>

          {/* Opsi Avatar & Beranda Actions */}
          <div className="flex shrink-0 flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => onSwitchTab("avatar")}
              className="cg-btn cg-btn-secondary cg-btn-sm"
            >
              Pilih Avatar
            </button>

            {profile.avatar && (
              <button
                type="button"
                onClick={onRemoveAvatar}
                className="demo-button demo-button-danger !min-h-9 !px-3.5 !py-1.5 !text-xs"
              >
                Hapus Foto
              </button>
            )}

            <Link
              href="/user/homepage"
              className="cg-btn cg-btn-primary cg-btn-sm"
            >
              Lihat di Beranda →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function StatsAndLoyaltyRow() {
  const ready = usePlatformReady();
  const tickets = usePlatformStore((s) => s.tickets);
  const orders = usePlatformStore((s) => s.orders);
  const favCount = useFavoritesStore((s) => s.favoriteIds.length);

  const activeTickets = ready ? tickets.filter((t) => !t.usedAt).length : 0;
  const paidOrders = ready
    ? orders.filter((o) => orderStatus(o) === "paid").length
    : 0;
  const pendingOrders = ready
    ? orders.filter((o) => orderStatus(o) === "pending").length
    : 0;

  const stats = [
    {
      label: "E-Ticket Terverifikasi",
      value: `${ready ? tickets.length : 0} Tiket`,
      sub: `${activeTickets} Siap Pindai di Gerbang`,
      href: "/user/tickets",
      icon: Ticket,
      iconBg: "bg-[#F4E7D5] text-[var(--accent-terracotta)]",
    },
    {
      label: "Riwayat Pesanan",
      value: `${ready ? orders.length : 0} Transaksi`,
      sub: `${paidOrders} Lunas · ${pendingOrders} Menunggu Bayar`,
      href: "/user/orders",
      icon: ShoppingBag,
      iconBg: "bg-[var(--bg-cream-secondary)] text-[var(--brown-espresso)]",
    },
    {
      label: "Konser di Wishlist",
      value: `${ready ? favCount : 0} Acara`,
      sub: "Tersimpan dari 36 katalog konser",
      href: "/user/wishlist",
      icon: Heart,
      iconBg: "bg-[var(--status-sage-bg)] text-[var(--status-sage)]",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {stats.map((s) => {
        const Icon = s.icon;
        return (
          <Link
            key={s.label}
            href={s.href}
            className="flex items-center gap-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-[var(--accent-caramel)] hover:shadow-md"
          >
            <span
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${s.iconBg}`}
            >
              <Icon size={22} />
            </span>
            <div>
              <p className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
                {s.value}
              </p>
              <p className="text-xs font-bold text-[var(--brown-cocoa)]">
                {s.label}
              </p>
              <p className="text-[11px] text-[var(--brown-mocha)]">{s.sub}</p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
