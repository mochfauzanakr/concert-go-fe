"use client";

import { useState, useRef, useEffect } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, Search, Bell, ClipboardList, MessageSquare } from "lucide-react";
import { NAV_SECTIONS } from "./DashboardData";
import { NavbarRealtimeClock } from "@/components/layout/NavbarRealtimeClock";

export function AdminTopbar({
  onOpenSidebar,
  pendingVerifCount,
  pendingApprovalCount,
}: {
  onOpenSidebar: () => void;
  pendingVerifCount: number;
  pendingApprovalCount: number;
}) {
  const [query, setQuery] = useState("");
  const pathname = usePathname();

  let currentPageTitle = "Ringkasan Operasional";
  for (const sec of NAV_SECTIONS) {
    const found = sec.items.find(
      (item) =>
        item.href === pathname ||
        (item.href !== "/admin/dashboard" && pathname.startsWith(item.href + "/")),
    );
    if (found) {
      currentPageTitle =
        found.id === "ringkasan" ? "Ringkasan Operasional" : found.label;
      break;
    }
  }

  return (
    <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-cream-primary)]/92 px-5 py-3.5 backdrop-blur-md sm:px-8">
      <button
        type="button"
        onClick={onOpenSidebar}
        aria-label="Buka menu navigasi"
        className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] text-[var(--brown-espresso)] lg:hidden"
      >
        <Menu className="h-4 w-4" />
      </button>

      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--accent-caramel)]">
          Panel Admin Concert-Go
        </p>
        <h1 className="font-serif text-lg font-bold leading-tight text-[var(--brown-espresso)] sm:text-xl">
          {currentPageTitle}
        </h1>
      </div>

      <div className="ml-3 hidden max-w-md flex-1 items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] px-4 py-2 md:flex">
        <Search className="h-4 w-4 text-[var(--brown-mocha)]" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari acara, promotor, atau kode booking..."
          className="w-full bg-transparent text-xs text-[var(--brown-espresso)] placeholder:text-[var(--brown-mocha)] focus:outline-hidden"
        />
      </div>

      <div className="ml-auto flex items-center gap-2.5">
        <NavbarRealtimeClock className="hidden sm:inline-flex" />
        <NotificationMenu
          pendingVerifCount={pendingVerifCount}
          pendingApprovalCount={pendingApprovalCount}
        />
      </div>
    </header>
  );
}

function NotificationMenu({
  pendingVerifCount,
  pendingApprovalCount,
}: {
  pendingVerifCount: number;
  pendingApprovalCount: number;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const total = pendingVerifCount + pendingApprovalCount;

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Notifikasi"
        className="relative flex h-9.5 w-9.5 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] text-[var(--brown-cocoa)] transition-colors hover:border-[var(--accent-caramel)] hover:text-[var(--accent-terracotta)]"
      >
        <Bell className="h-4 w-4" />
        {total > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent-terracotta)] px-1 text-[9px] font-bold text-white ring-2 ring-[var(--bg-cream-primary)]">
            {total}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-2.5 shadow-xl"
          >
            <div className="px-2.5 py-2">
              <p className="text-xs font-bold text-[var(--brown-espresso)]">
                Antrean Perlu Tinjauan
              </p>
            </div>
            <div className="space-y-1">
              {pendingApprovalCount > 0 && (
                <Link
                  href="/admin/dashboard/events/approval"
                  onClick={() => setOpen(false)}
                  className="flex items-start gap-2.5 rounded-xl px-2.5 py-2 hover:bg-[var(--bg-cream-secondary)]"
                >
                  <ClipboardList className="mt-0.5 h-4 w-4 text-[var(--accent-caramel)]" />
                  <p className="text-xs text-[var(--brown-cocoa)]">
                    <strong className="text-[var(--brown-espresso)]">
                      {pendingApprovalCount} acara baru
                    </strong>{" "}
                    menunggu persetujuan kurasi.
                  </p>
                </Link>
              )}
              {pendingVerifCount > 0 && (
                <Link
                  href="/admin/dashboard/system/help"
                  onClick={() => setOpen(false)}
                  className="flex items-start gap-2.5 rounded-xl px-2.5 py-2 hover:bg-[var(--bg-cream-secondary)]"
                >
                  <MessageSquare className="mt-0.5 h-4 w-4 text-[var(--accent-caramel)]" />
                  <p className="text-xs text-[var(--brown-cocoa)]">
                    <strong className="text-[var(--brown-espresso)]">
                      {pendingVerifCount} tiket bantuan
                    </strong>{" "}
                    belum terselesaikan.
                  </p>
                </Link>
              )}
              {total === 0 && (
                <p className="px-2.5 py-4 text-center text-xs text-[var(--brown-mocha)]">
                  Semua antrean telah ditangani.
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
