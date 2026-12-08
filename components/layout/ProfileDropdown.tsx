"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bell,
  ChevronDown,
  Compass,
  Heart,
  HelpCircle,
  Home,
  LayoutDashboard,
  LogOut,
  Settings,
  Shield,
  ShoppingBag,
  Ticket,
} from "lucide-react";
import { useSessionState } from "@/lib/session-state";
import {
  clearSessionProfile,
  isBackOfficeRole,
  landingPathForRole,
} from "@/lib/session";
import { roleBadge, useUserProfile } from "@/lib/userProfile";
import { useAdminProfile } from "@/lib/adminProfile";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import { authService } from "@/services/auth.service";
import { LogoutConfirmModal } from "@/components/auth/LogoutConfirmModal";

export function ProfileDropdown({
  onLoggedOut,
}: {
  onLoggedOut?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const sessionUser = useSessionState((s) => s.user);
  const frontProfile = useUserProfile((s) => s.profile);
  const backProfile = useAdminProfile((s) => s.profile);
  const ready = usePlatformReady();
  const ticketsCount = usePlatformStore((s) => s.tickets.length);
  const unreadCount = usePlatformStore(
    (s) => s.notifications.filter((n) => !n.read).length,
  );

  const [open, setOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  if (!sessionUser) return null;

  const backOffice = isBackOfficeRole(sessionUser.roleId);
  const activeProfile = backOffice ? backProfile : frontProfile;
  const displayName = sessionUser.name || activeProfile.name || "Pengguna";
  const displayEmail = sessionUser.email || activeProfile.email || "";
  const displayAvatar = activeProfile.avatar || sessionUser.avatarUrl || null;
  const displayInitial =
    displayName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("") || "CG";
  const badge = roleBadge(sessionUser.roleId);

  async function handleConfirmLogout() {
    setLoggingOut(true);
    try {
      await authService.logout().catch(() => {});
      clearSessionProfile();
    } finally {
      setLoggingOut(false);
      setLogoutModalOpen(false);
    }
    onLoggedOut?.();
    if (pathname === "/" && onLoggedOut) {
      return;
    }
    router.push("/?auth=login");
  }

  const navGroups = [
    {
      title: "Navigasi",
      items: [
        { href: "/", label: "Beranda Utama", icon: Home },
        { href: "/user/events", label: "Katalog Konser", icon: Compass },
      ],
    },
    {
      title: "Tiket & Aktivitas",
      items: [
        {
          href: "/user/tickets",
          label: "E-Ticket Saya",
          icon: Ticket,
          count: ready ? ticketsCount : 0,
        },
        { href: "/user/orders", label: "Pesanan Saya", icon: ShoppingBag },
        { href: "/user/wishlist", label: "Wishlist Favorit", icon: Heart },
        {
          href: "/user/notifications",
          label: "Notifikasi",
          icon: Bell,
          count: ready ? unreadCount : 0,
          alert: true,
        },
      ],
    },
    {
      title: "Akun & Bantuan",
      items: [
        { href: "/user/settings", label: "Pengaturan & Sandi", icon: Settings },
        { href: "/user/security", label: "Keamanan Perangkat", icon: Shield },
        { href: "/user/help", label: "Pusat Bantuan", icon: HelpCircle },
      ],
    },
  ];

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Menu akun pengguna"
        className="flex cursor-pointer items-center gap-2.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] py-1.5 pl-1.5 pr-3 shadow-2xs transition-all hover:border-[var(--accent-caramel)]"
      >
        <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-[var(--brown-espresso)] font-serif text-xs font-bold text-[var(--accent-gold)]">
          <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full">
            {displayAvatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={displayAvatar}
                alt={displayName}
                className="h-full w-full object-cover"
              />
            ) : (
              displayInitial
            )}
          </span>
          {ready && unreadCount > 0 && (
            <span
              aria-label={`${unreadCount} notifikasi belum dibaca`}
              className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--bg-cream-card)] bg-[var(--accent-terracotta)]"
            />
          )}
        </span>
        <span className="hidden text-left sm:block">
          <strong className="block text-xs font-bold leading-none text-[var(--brown-espresso)]">
            {displayName.split(" ")[0]}
          </strong>
          <small className="block text-[10px] font-semibold leading-tight text-[var(--accent-terracotta)]">
            {badge}
          </small>
        </span>
        <ChevronDown
          size={14}
          className={`text-[var(--brown-mocha)] transition-transform duration-200 ${
            open ? "rotate-180 text-[var(--accent-terracotta)]" : ""
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 z-50 mt-2.5 max-h-[78dvh] w-[min(19rem,calc(100vw-1.5rem))] overflow-y-auto rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-primary)] p-2.5 shadow-2xl"
          >
            {/* Account Summary Card (klik untuk membuka Profil) */}
            <Link
              href={backOffice ? "/admin/dashboard/profile" : "/user/profile"}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 rounded-2xl border p-3 transition ${
                pathname === "/user/profile" ||
                pathname === "/admin/dashboard/profile"
                  ? "border-[var(--accent-caramel)] bg-[var(--bg-cream-secondary)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-cream-card)] hover:border-[var(--accent-caramel)]"
              }`}
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--brown-espresso)] font-serif text-sm font-bold text-[var(--accent-gold)]">
                {displayAvatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={displayAvatar}
                    alt={displayName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  displayInitial
                )}
              </span>
              <span className="min-w-0 flex-1">
                <strong className="block truncate text-sm font-bold text-[var(--brown-espresso)]">
                  {displayName}
                </strong>
                <small className="block truncate font-mono text-[11px] text-[var(--brown-mocha)]">
                  {displayEmail}
                </small>
              </span>
              <span
                aria-hidden="true"
                className="text-xs font-bold text-[var(--accent-terracotta)]"
              >
                →
              </span>
            </Link>

            {backOffice && (
              <div className="mt-2">
                <Link
                  href={landingPathForRole(sessionUser.roleId)}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between rounded-xl bg-[var(--brown-espresso)] px-3 py-2.5 text-xs font-bold text-[var(--bg-cream-primary)] transition hover:bg-[var(--brown-cocoa)]"
                >
                  <span className="flex items-center gap-2">
                    <LayoutDashboard size={15} className="text-[var(--accent-gold)]" />
                    Buka Portal {badge}
                  </span>
                  <span>→</span>
                </Link>
              </div>
            )}

            <div className="mt-2 max-h-[60vh] space-y-2 overflow-y-auto pr-0.5">
              {navGroups.map((group) => (
                <div
                  key={group.title}
                  className="border-t border-[var(--border-subtle)]/70 pt-2 first:border-none first:pt-0"
                >
                  <p className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--brown-mocha)]">
                    {group.title}
                  </p>
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active =
                        item.href === "/"
                          ? pathname === "/" || pathname === "/user/homepage"
                          : pathname === item.href ||
                            pathname.startsWith(`${item.href}/`);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          role="menuitem"
                          onClick={() => setOpen(false)}
                          className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                            active
                              ? "bg-[var(--brown-espresso)] font-bold text-[var(--bg-cream-primary)]"
                              : "text-[var(--brown-cocoa)] hover:bg-[var(--bg-cream-secondary)] hover:text-[var(--brown-espresso)]"
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <Icon size={15} />
                            {item.label}
                          </span>
                          {typeof item.count === "number" && item.count > 0 && (
                            <span
                              className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                                active
                                  ? "bg-[var(--accent-caramel)] text-white"
                                  : item.alert
                                    ? "bg-[var(--accent-terracotta)] text-white"
                                    : "bg-[var(--bg-cream-secondary)] text-[var(--brown-espresso)]"
                              }`}
                            >
                              {item.count}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-2 border-t border-[var(--border-subtle)] pt-2">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  setLogoutModalOpen(true);
                }}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-[var(--accent-terracotta)] transition-colors hover:bg-[var(--status-low-bg)]"
              >
                <LogOut size={15} /> Keluar dari Akun
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <LogoutConfirmModal
        open={logoutModalOpen}
        busy={loggingOut}
        userName={displayName}
        userEmail={displayEmail}
        onCancel={() => setLogoutModalOpen(false)}
        onConfirm={() => void handleConfirmLogout()}
      />
    </div>
  );
}
