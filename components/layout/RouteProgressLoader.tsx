"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

const MIN_VISIBLE_MS = 340;
const FADE_OUT_MS = 220;

export function RouteProgressLoader() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams?.toString() ?? ""}`;

  const [phase, setPhase] = useState<"idle" | "loading" | "finishing">("idle");
  const [progress, setProgress] = useState(0);

  const prevRouteRef = useRef(routeKey);
  const startedAtRef = useRef<number>(0);
  const activeRef = useRef(false);
  const tickTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const finishDelayRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (tickTimerRef.current) clearInterval(tickTimerRef.current);
    if (finishDelayRef.current) clearTimeout(finishDelayRef.current);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
    tickTimerRef.current = null;
    finishDelayRef.current = null;
    hideTimerRef.current = null;
    safetyTimerRef.current = null;
  }, []);

  const completeTransition = useCallback(() => {
    clearTimers();
    activeRef.current = false;
    setProgress(100);
    setPhase("finishing");

    hideTimerRef.current = setTimeout(() => {
      setPhase("idle");
      setProgress(0);
    }, FADE_OUT_MS);
  }, [clearTimers]);

  const scheduleFinish = useCallback(() => {
    const elapsed = Date.now() - startedAtRef.current;
    const waitMs = Math.max(0, MIN_VISIBLE_MS - elapsed);

    if (finishDelayRef.current) clearTimeout(finishDelayRef.current);
    finishDelayRef.current = setTimeout(() => {
      completeTransition();
    }, waitMs);
  }, [completeTransition]);

  const startLoading = useCallback(() => {
    clearTimers();
    activeRef.current = true;
    startedAtRef.current = Date.now();
    setPhase("loading");
    setProgress(28);

    tickTimerRef.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 88) return prev;
        const step = prev < 55 ? 14 : prev < 78 ? 7 : 2;
        return Math.min(88, prev + step);
      });
    }, 100);

    // Pengaman agar loader tidak pernah macet bila navigasi batal
    safetyTimerRef.current = setTimeout(() => {
      completeTransition();
    }, 5000);
  }, [clearTimers, completeTransition]);

  // Saat pathname / query benar-benar berubah (termasuk via router.push)
  useEffect(() => {
    if (prevRouteRef.current !== routeKey) {
      prevRouteRef.current = routeKey;
      const t = setTimeout(() => {
        if (!activeRef.current) {
          startLoading();
        }
        scheduleFinish();
      }, 0);
      return () => clearTimeout(t);
    }
  }, [routeKey, startLoading, scheduleFinish]);

  // Deteksi klik tautan internal & Back/Forward browser
  useEffect(() => {
    function handleDocumentClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;

      if (
        anchor.target === "_blank" ||
        anchor.hasAttribute("download") ||
        anchor.getAttribute("rel")?.includes("external")
      ) {
        return;
      }

      const rawHref = anchor.getAttribute("href");
      if (
        !rawHref ||
        rawHref.startsWith("#") ||
        rawHref.startsWith("mailto:") ||
        rawHref.startsWith("tel:")
      ) {
        return;
      }

      try {
        const nextUrl = new URL(anchor.href, window.location.href);
        const currentUrl = new URL(window.location.href);

        if (nextUrl.origin !== currentUrl.origin) return;

        // Abaikan jika hanya scroll hash di halaman yang sama
        if (
          nextUrl.pathname === currentUrl.pathname &&
          nextUrl.search === currentUrl.search
        ) {
          return;
        }

        startLoading();
      } catch {
        // Abaikan URL tidak valid
      }
    }

    function handlePopState() {
      startLoading();
    }

    document.addEventListener("click", handleDocumentClick, true);
    window.addEventListener("popstate", handlePopState);
    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
      window.removeEventListener("popstate", handlePopState);
      clearTimers();
    };
  }, [startLoading, clearTimers]);

  if (phase === "idle") return null;

  const isFinishing = phase === "finishing";

  return (
    <div
      aria-live="polite"
      aria-busy={!isFinishing}
      className={`pointer-events-none fixed inset-0 z-[130] transition-opacity duration-200 ${
        isFinishing ? "opacity-0" : "opacity-100"
      }`}
    >
      {/* Top Progress Bar */}
      <div className="fixed inset-x-0 top-0 h-[3.5px] bg-[#2A1C14]/10">
        <div
          className="h-full bg-gradient-to-r from-[#9A5530] via-[#B87A4B] to-[#D4A977] shadow-[0_0_12px_rgba(184,122,75,0.75)] transition-[width] duration-150 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Subtle Cream Veil + Centered Compact Loader */}
      <div className="flex h-full w-full items-center justify-center bg-[#FAF6F0]/55 backdrop-blur-[2px]">
        <div className="flex items-center gap-2.5 rounded-full border border-[#D4A977]/45 bg-[#2A1C14]/95 px-4 py-2.5 text-xs font-semibold text-[#FAF6F0] shadow-xl">
          <Loader2
            size={15}
            className="animate-spin text-[#D4A977]"
            aria-hidden="true"
          />
          <span>Memuat halaman...</span>
        </div>
      </div>
    </div>
  );
}
