"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import jsQR from "jsqr";
import {
  Camera,
  CameraOff,
  CheckCircle2,
  LogOut,
  QrCode,
  ShieldAlert,
} from "lucide-react";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import { dateTime } from "@/lib/domain/model";
import { useSessionState } from "@/lib/session-state";
import { clearSessionProfile } from "@/lib/session";
import {
  hasBackendSession,
  mapBackendEventListItem,
} from "@/lib/backend-events";
import { authService } from "@/services/auth.service";
import { LogoutConfirmModal } from "@/components/auth/LogoutConfirmModal";
import { eventService } from "@/services/event.service";
import { orderService } from "@/services/order.service";
import { isUuid, type CheckInResponse } from "@/types/order.types";
import type { PlatformEvent } from "@/lib/domain/types";
import {
  Badge,
  Button,
  Heading,
  Loading,
  StatCard,
  inputClass,
} from "@/components/ui/PlatformUI";
import SiteFooter from "@/components/SiteFooter";

export function GateScannerView() {
  const router = useRouter();
  const ready = usePlatformReady();
  const store = usePlatformStore();
  const user = useSessionState((s) => s.user);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [backendEvents, setBackendEvents] = useState<PlatformEvent[] | null>(
    null,
  );
  const [backendCheckIns, setBackendCheckIns] = useState<CheckInResponse[]>([]);
  const [checkingIn, setCheckingIn] = useState(false);

  const [eventId, setEventId] = useState("");
  const [code, setCode] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [scanResult, setScanResult] = useState<{
    ok: boolean;
    title: string;
    detail: string;
  } | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    let active = true;
    async function loadEvents() {
      try {
        const requests = [eventService.getEvents({ limit: 50 })];
        if (hasBackendSession() && user?.roleId === 3) {
          requests.push(
            eventService.getOrganizerEvents({ limit: 50 }).catch(() => ({
              message: "",
              data: [],
              reqId: "",
              status: "T" as const,
            })),
          );
        }
        const results = await Promise.all(requests);
        if (!active) return;
        const map = new Map<string, PlatformEvent>();
        for (const res of results) {
          if (Array.isArray(res.data)) {
            for (const item of res.data) {
              const mapped = mapBackendEventListItem(item);
              if (mapped.status === "published") {
                map.set(mapped.id, mapped);
              }
            }
          }
        }
        setBackendEvents(Array.from(map.values()));
      } catch {
        // Fallback to local store events when backend is unavailable.
      }
    }
    void loadEvents();
    return () => {
      active = false;
    };
  }, [user?.roleId]);

  const liveEvents = backendEvents ?? [];
  const liveIds = new Set(liveEvents.map((e) => e.id));
  const published = [
    ...liveEvents,
    ...store.events.filter(
      (e) => e.status === "published" && !liveIds.has(e.id),
    ),
  ];

  const activeEventId = eventId || published[0]?.id || "";
  const activeEvent = published.find((e) => e.id === activeEventId);
  const isBackendEvent = isUuid(activeEventId);

  const eventTickets = store.tickets.filter((t) => t.eventId === activeEventId);
  const eventBackendLogs = backendCheckIns.filter(
    (entry) => entry.eventId === activeEventId,
  );
  const checkedInCount = isBackendEvent
    ? eventBackendLogs.length
    : eventTickets.filter((t) => Boolean(t.usedAt)).length;
  const remainingCount = isBackendEvent
    ? Math.max(0, (activeEvent?.capacity || 0) - checkedInCount)
    : eventTickets.length - checkedInCount;

  async function runScan(rawCode: string) {
    const trimmed = rawCode.trim();
    if (!activeEventId || !trimmed) return;

    if (isBackendEvent) {
      if (!hasBackendSession()) {
        setScanResult({
          ok: false,
          title: "Sesi Backend Diperlukan",
          detail:
            "Masuk menggunakan akun ORGANIZER atau STAFF backend untuk melakukan validasi QR check-in.",
        });
        return;
      }
      setCheckingIn(true);
      try {
        const res = await orderService.checkInTicket(activeEventId, trimmed);
        const data = res.data;
        if (!data) {
          throw new Error("Respons check-in dari backend tidak valid.");
        }
        setBackendCheckIns((prev) => [
          data,
          ...prev.filter((item) => item.ticketId !== data.ticketId),
        ]);
        const seatPart = data.seatLabel ? ` · Kursi ${data.seatLabel}` : "";
        setScanResult({
          ok: true,
          title: `Check-In Valid — ${data.buyerEmail}`,
          detail: `Tiket ${data.ticketCode} (${data.ticketTypeName}${seatPart} · Order ${data.orderCode}) diverifikasi masuk pada ${dateTime(data.checkedInAt)}.`,
        });
        setCode("");
      } catch (err) {
        setScanResult({
          ok: false,
          title: "Tiket Ditolak",
          detail:
            err instanceof Error
              ? err.message
              : "QR token tiket tidak valid atau sudah digunakan.",
        });
      } finally {
        setCheckingIn(false);
      }
      return;
    }

    try {
      const holder = store.scanTicket(
        trimmed,
        activeEventId,
        user?.name || "Petugas Gate",
      );
      setScanResult({
        ok: true,
        title: `Check-In Valid — ${holder}`,
        detail: `Kode ${trimmed} diverifikasi dan ditandai masuk pada ${dateTime(new Date().toISOString())}.`,
      });
      setCode("");
    } catch (err) {
      setScanResult({
        ok: false,
        title: "Tiket Ditolak",
        detail: err instanceof Error ? err.message : "Kode tiket tidak valid.",
      });
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraActive(false);
  }

  async function startCamera() {
    setCameraError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        "Perangkat atau browser ini tidak mendukung akses kamera. Gunakan input QR token / kode seri manual.",
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setCameraActive(true);
    } catch {
      setCameraError(
        "Izin kamera ditolak atau kamera tidak tersedia. Gunakan input QR token / kode seri manual di samping.",
      );
    }
  }

  useEffect(() => {
    if (!cameraActive) return;
    const video = videoRef.current;
    if (video && streamRef.current) {
      video.srcObject = streamRef.current;
      void video.play().catch(() => {});
    }

    let raf = 0;
    const scanFrame = () => {
      const vid = videoRef.current;
      const canvas = canvasRef.current;
      if (vid && canvas && vid.readyState === vid.HAVE_ENOUGH_DATA) {
        canvas.width = vid.videoWidth;
        canvas.height = vid.videoHeight;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
          const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const decoded = jsQR(img.data, img.width, img.height);
          if (decoded?.data) {
            void runScan(decoded.data);
            stopCamera();
            return;
          }
        }
      }
      raf = requestAnimationFrame(scanFrame);
    };

    raf = requestAnimationFrame(scanFrame);
    return () => {
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraActive, activeEventId]);

  useEffect(() => () => stopCamera(), []);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-cream-primary)] text-[var(--brown-espresso)]">
      <header className="cg-site-header">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="cg-brand">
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
              <small>Gate Check-In Scanner</small>
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Badge tone="info">{user?.name || "Petugas Gate"}</Badge>
            <button
              type="button"
              onClick={() => setLogoutModalOpen(true)}
              className="cg-btn cg-btn-secondary cg-btn-sm"
            >
              <LogOut size={14} /> Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-8 sm:px-6 sm:py-10">
        {!ready ? (
          <Loading />
        ) : (
          <>
            <Heading
              eyebrow={
                isBackendEvent
                  ? "Operasional Gerbang · Terhubung Backend"
                  : "Operasional Gerbang Venue"
              }
              title="Pemindai QR E-Ticket"
              description="Pilih konser yang bertugas hari ini, lalu pindai kode QR penonton atau masukkan QR token E-Ticket untuk validasi masuk."
            />

            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard
                label={
                  isBackendEvent
                    ? "Mode Validasi"
                    : "Total E-Ticket Terbit"
                }
                value={isBackendEvent ? "Live API" : eventTickets.length}
                note={activeEvent?.venue}
              />
              <StatCard
                label="Sudah Check-In"
                value={checkedInCount}
                note={
                  isBackendEvent
                    ? "Terverifikasi pada sesi scanner ini"
                    : "Penonton telah masuk venue"
                }
                accent
              />
              <StatCard
                label={isBackendEvent ? "Estimasi Sisa Kuota" : "Menunggu Check-In"}
                value={remainingCount}
                note="Tiket aktif belum dipindai"
              />
            </div>

            {scanResult && (
              <div
                role={scanResult.ok ? "status" : "alert"}
                className={`flex items-start gap-3.5 rounded-3xl border p-5 shadow-xs ${
                  scanResult.ok
                    ? "border-[rgba(90,110,76,0.35)] bg-[var(--status-sage-bg)] text-[var(--status-sage)]"
                    : "border-[rgba(154,85,48,0.35)] bg-[var(--status-low-bg)] text-[var(--accent-terracotta)]"
                }`}
              >
                {scanResult.ok ? (
                  <CheckCircle2 size={24} className="mt-0.5 shrink-0" />
                ) : (
                  <ShieldAlert size={24} className="mt-0.5 shrink-0" />
                )}
                <div>
                  <h2 className="font-serif text-xl font-bold">
                    {scanResult.title}
                  </h2>
                  <p className="mt-1 text-sm">{scanResult.detail}</p>
                </div>
              </div>
            )}

            <div className="grid gap-6 lg:grid-cols-12">
              {/* Left: Scanner & Manual Code */}
              <div className="space-y-6 lg:col-span-7">
                <div className="space-y-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-xs">
                  <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
                    <span>Pilih Konser Aktif</span>
                    <select
                      aria-label="Pilih konser aktif"
                      value={activeEventId}
                      onChange={(e) => {
                        setEventId(e.target.value);
                        setScanResult(null);
                      }}
                      className={inputClass}
                    >
                      {published.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          {isUuid(ev.id) ? "[Live] " : ""}
                          {ev.title} — {ev.venue} ({ev.city})
                        </option>
                      ))}
                    </select>
                  </label>

                  {/* Camera Preview Frame */}
                  <div className="overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--brown-espresso)] text-[var(--bg-cream-primary)]">
                    {cameraActive ? (
                      <div className="relative">
                        <video
                          ref={videoRef}
                          playsInline
                          muted
                          className="aspect-video w-full object-cover"
                        />
                        <canvas ref={canvasRef} className="hidden" />
                        <div className="absolute bottom-3 right-3">
                          <Button tone="danger" onClick={stopCamera}>
                            <CameraOff size={15} /> Matikan Kamera
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-3 px-6 py-10 text-center">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-[var(--accent-gold)]">
                          <QrCode size={28} />
                        </div>
                        <p className="font-serif text-lg font-bold">
                          Kamera Pemindai QR Siap
                        </p>
                        <p className="max-w-sm text-xs text-[#FAF6F0]/75">
                          Aktifkan kamera perangkat untuk memindai QR E-Ticket
                          secara otomatis atau tempel QR token di bawah.
                        </p>
                        {cameraError && (
                          <p className="text-xs font-semibold text-[var(--accent-gold)]">
                            {cameraError}
                          </p>
                        )}
                        <Button tone="caramel" onClick={startCamera}>
                          <Camera size={15} /> Aktifkan Kamera QR
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Manual Input */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void runScan(code);
                    }}
                    className="space-y-3 border-t border-[var(--border-subtle)] pt-5"
                  >
                    <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
                      <span>
                        {isBackendEvent
                          ? "Validasi Manual QR Token E-Ticket (Base64url)"
                          : "Validasi Manual Kode Seri E-Ticket"}
                      </span>
                      <div className="flex flex-col gap-2.5 sm:flex-row">
                        <input
                          required
                          value={code}
                          onChange={(e) => setCode(e.target.value)}
                          placeholder={
                            isBackendEvent
                              ? "Tempel QR Token terenkripsi dari E-Ticket..."
                              : "Contoh: CG-2026-4910-VIP"
                          }
                          className={`${inputClass} font-mono`}
                        />
                        <Button
                          type="submit"
                          disabled={checkingIn}
                          className="shrink-0"
                        >
                          {checkingIn ? "Memverifikasi..." : "Validasi Tiket"}
                        </Button>
                      </div>
                    </label>
                  </form>
                </div>
              </div>

              {/* Right: Ticket List / Backend Check-In Log */}
              <div className="space-y-4 lg:col-span-5">
                <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-xs">
                  <h2 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
                    {isBackendEvent
                      ? "Riwayat Check-In Gerbang (Live)"
                      : "Daftar E-Ticket Konser Ini"}
                  </h2>
                  <p className="mt-1 text-xs text-[var(--brown-mocha)]">
                    {isBackendEvent
                      ? "Menampilkan tiket yang berhasil divalidasi melalui endpoint backend pada sesi ini."
                      : "Klik kode tiket untuk memverifikasi check-in dengan cepat."}
                  </p>

                  {isBackendEvent ? (
                    eventBackendLogs.length === 0 ? (
                      <p className="mt-5 rounded-2xl bg-[var(--bg-cream-secondary)] p-4 text-sm text-[var(--brown-mocha)]">
                        Belum ada tiket yang dipindai untuk konser ini pada sesi
                        gerbang saat ini.
                      </p>
                    ) : (
                      <div className="mt-4 space-y-2.5">
                        {eventBackendLogs.map((entry) => (
                          <div
                            key={entry.ticketId}
                            className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-primary)] p-3.5"
                          >
                            <div className="min-w-0">
                              <p className="font-mono text-xs font-bold text-[var(--accent-terracotta)]">
                                {entry.ticketCode}
                              </p>
                              <p className="truncate text-sm font-bold text-[var(--brown-espresso)]">
                                {entry.buyerEmail}
                              </p>
                              <p className="text-[11px] text-[var(--brown-mocha)]">
                                {entry.ticketTypeName}
                                {entry.seatLabel
                                  ? ` · Kursi ${entry.seatLabel}`
                                  : ""}{" "}
                                · Masuk {dateTime(entry.checkedInAt)}
                              </p>
                            </div>
                            <Badge tone="success">Sudah Masuk</Badge>
                          </div>
                        ))}
                      </div>
                    )
                  ) : eventTickets.length === 0 ? (
                    <p className="mt-5 rounded-2xl bg-[var(--bg-cream-secondary)] p-4 text-sm text-[var(--brown-mocha)]">
                      Belum ada tiket terbit untuk konser yang dipilih.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-2.5">
                      {eventTickets.map((t) => (
                        <div
                          key={t.id}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-primary)] p-3.5"
                        >
                          <div className="min-w-0">
                            <p className="font-mono text-xs font-bold text-[var(--accent-terracotta)]">
                              {t.code}
                            </p>
                            <p className="truncate text-sm font-bold text-[var(--brown-espresso)]">
                              {t.holder}
                            </p>
                            <p className="text-[11px] text-[var(--brown-mocha)]">
                              {t.tier}
                              {t.usedAt ? ` · Masuk ${dateTime(t.usedAt)}` : ""}
                            </p>
                          </div>
                          {t.usedAt ? (
                            <Badge tone="success">Sudah Masuk</Badge>
                          ) : (
                            <Button
                              tone="secondary"
                              className="!min-h-8 !px-3 !text-xs"
                              onClick={() => void runScan(t.code)}
                            >
                              Check-In
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      <SiteFooter />

      <LogoutConfirmModal
        open={logoutModalOpen}
        busy={loggingOut}
        userName={user?.name}
        userEmail={user?.email}
        onCancel={() => setLogoutModalOpen(false)}
        onConfirm={async () => {
          setLoggingOut(true);
          await authService.logout().catch(() => {});
          clearSessionProfile();
          setLoggingOut(false);
          setLogoutModalOpen(false);
          router.push("/?auth=login");
        }}
      />
    </div>
  );
}
