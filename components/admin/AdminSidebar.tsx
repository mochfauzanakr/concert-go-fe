"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ExternalLink, LogOut, Settings } from "lucide-react";
import { LogoutConfirmModal } from "@/components/auth/LogoutConfirmModal";
import {
  type AdminProfile,
  type NavLeaf,
  NAV_SECTIONS,
} from "./DashboardData";
import { authService } from "@/services/auth.service";
import { clearSessionProfile } from "@/lib/session";

export function AdminSidebar({
  activeNav,
  onSelect,
  open,
  pendingApprovalCount,
  profile,
}: {
  activeNav: string;
  onSelect: (item: NavLeaf) => void;
  open: boolean;
  pendingApprovalCount: number;
  profile: AdminProfile;
}) {
  const router = useRouter();
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await authService.logout();
    } catch {
      // Ignore offline logout
    } finally {
      clearSessionProfile();
      setLoggingOut(false);
      setLogoutModalOpen(false);
      router.push("/?auth=login");
    }
  }

  return (
    <motion.aside
      initial={false}
      animate={{ x: open ? 0 : undefined }}
      className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-[rgba(250,246,240,0.12)] bg-[var(--brown-espresso)] text-[var(--bg-cream-primary)] transition-transform duration-300 lg:translate-x-0 ${
        open ? "translate-x-0" : "-translate-x-full"
      }`}
    >
      {/* Brand */}
      <div className="flex items-center justify-between border-b border-[rgba(250,246,240,0.12)] px-5 py-5">
        <Link href="/admin/dashboard" className="cg-brand cg-brand-light">
          <span className="cg-brand-mark" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/image/Logo.png"
              alt=""
              width={36}
              height={36}
              className="cg-brand-logo-img"
            />
          </span>
          <span className="cg-brand-text">
            <strong style={{ color: "#FAF6F0" }}>Concert-Go</strong>
            <small>Admin Panel</small>
          </span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {NAV_SECTIONS.map((sec) => (
          <div key={sec.section}>
            <p className="px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--accent-gold)]/75">
              {sec.section}
            </p>
            <div className="mt-2 space-y-1">
              {sec.items.map((item) => {
                const isActive =
                  activeNav === item.id ||
                  activeNav === item.href ||
                  (item.href !== "/admin/dashboard" &&
                    activeNav.startsWith(item.href + "/"));
                const badgeCount =
                  item.id === "persetujuan" ? pendingApprovalCount : item.badge;
                const content = (
                  <>
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${
                        isActive
                          ? "bg-[var(--accent-caramel)] text-white"
                          : "bg-white/8 text-[#FAF6F0]/75 group-hover:bg-white/15 group-hover:text-[var(--accent-gold)]"
                      }`}
                    >
                      {item.icon}
                    </span>
                    <span
                      className={`flex-1 text-left text-[13px] font-semibold transition-colors ${
                        isActive
                          ? "text-[#FAF6F0]"
                          : "text-[#FAF6F0]/75 group-hover:text-[#FAF6F0]"
                      }`}
                    >
                      {item.label}
                    </span>
                    {!!badgeCount && badgeCount > 0 && (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--accent-caramel)] px-1.5 text-[10px] font-bold text-white">
                        {badgeCount}
                      </span>
                    )}
                  </>
                );

                return (
                  <Link
                    key={item.id}
                    href={item.href || "/admin/dashboard"}
                    onClick={() => onSelect(item)}
                    className={`group flex w-full cursor-pointer items-center gap-2.5 rounded-2xl px-2.5 py-2 transition-colors ${
                      isActive
                        ? "bg-white/12 ring-1 ring-[rgba(212,169,119,0.35)]"
                        : "hover:bg-white/6"
                    }`}
                  >
                    {content}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Profile Card & Logout */}
      <div className="space-y-2.5 border-t border-[rgba(250,246,240,0.12)] bg-[rgba(0,0,0,0.14)] p-4">
        <div className="flex items-center gap-2.5 rounded-2xl border border-[rgba(250,246,240,0.12)] bg-white/6 p-2.5">
          <Link
            href="/admin/dashboard/profile"
            className="flex min-w-0 flex-1 items-center gap-2.5"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--accent-caramel)] font-serif text-sm font-bold text-white shadow-xs">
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
            </span>
            <span className="min-w-0 flex-1">
              <strong className="block truncate text-xs font-bold text-[#FAF6F0]">
                {profile.name}
              </strong>
              <small className="block truncate text-[10px] font-semibold text-[var(--accent-gold)]">
                {profile.role}
              </small>
              {profile.email && (
                <small className="block truncate font-mono text-[10px] text-[#FAF6F0]/60">
                  {profile.email}
                </small>
              )}
            </span>
          </Link>

          <Link
            href="/admin/dashboard/settings"
            aria-label="Pengaturan Akun Admin"
            title="Pengaturan Akun"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[#FAF6F0]/70 transition hover:bg-white/12 hover:text-[var(--accent-gold)]"
          >
            <Settings size={15} />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Link
            href="/"
            className="flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-[rgba(250,246,240,0.18)] bg-white/6 px-2.5 text-[11px] font-semibold text-[#FAF6F0]/90 transition hover:bg-white/12"
          >
            <ExternalLink size={13} />
            Situs Publik
          </Link>
          <button
            type="button"
            onClick={() => setLogoutModalOpen(true)}
            className="flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[rgba(212,169,119,0.28)] bg-[rgba(154,85,48,0.28)] px-2.5 text-[11px] font-bold text-[#FAF6F0] transition hover:bg-[rgba(154,85,48,0.5)]"
          >
            <LogOut size={13} />
            Keluar
          </button>
        </div>
      </div>

      <LogoutConfirmModal
        open={logoutModalOpen}
        busy={loggingOut}
        userName={profile.name}
        userEmail={profile.email}
        onCancel={() => setLogoutModalOpen(false)}
        onConfirm={() => void handleLogout()}
      />
    </motion.aside>
  );
}
