"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { LogOut, X } from "lucide-react";

export function LogoutConfirmModal({
  open,
  busy = false,
  userName,
  userEmail,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  busy?: boolean;
  userName?: string;
  userEmail?: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !busy) {
        onCancel();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, busy, onCancel]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-confirm-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !busy) onCancel();
          }}
          className="fixed inset-0 z-[120] flex items-center justify-center bg-[#2A1C14]/65 p-4 backdrop-blur-xs"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.18 }}
            className="relative w-full max-w-md rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-primary)] p-6 text-[var(--brown-espresso)] shadow-2xl sm:p-7"
          >
            <button
              type="button"
              disabled={busy}
              onClick={onCancel}
              aria-label="Tutup dialog keluar"
              className="absolute right-4 top-4 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] text-[var(--brown-mocha)] transition hover:border-[var(--accent-caramel)] hover:text-[var(--brown-espresso)] disabled:opacity-50"
            >
              <X size={15} />
            </button>

            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--status-low-bg)] text-[var(--accent-terracotta)]">
              <LogOut size={22} />
            </div>

            <h2
              id="logout-confirm-title"
              className="font-serif text-2xl font-bold text-[var(--brown-espresso)]"
            >
              Keluar dari Akun?
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-[var(--brown-cocoa)]">
              Anda akan keluar dari sesi saat ini dan diarahkan kembali ke pop-up
              masuk akun.
            </p>

            {(userName || userEmail) && (
              <div className="mt-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] px-4 py-3 text-xs">
                {userName && (
                  <strong className="block text-sm font-bold text-[var(--brown-espresso)]">
                    {userName}
                  </strong>
                )}
                {userEmail && (
                  <span className="font-mono text-[var(--brown-mocha)]">
                    {userEmail}
                  </span>
                )}
              </div>
            )}

            <div className="mt-6 flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={onCancel}
                className="cg-btn cg-btn-secondary cg-btn-sm"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={onConfirm}
                className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--accent-terracotta)] px-5 text-xs font-bold text-[#FAF6F0] shadow-xs transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <LogOut size={14} />
                {busy ? "Sedang Keluar..." : "Ya, Keluar"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
