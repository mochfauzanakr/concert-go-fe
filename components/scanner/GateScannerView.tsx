"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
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
import { authService } from "@/services/auth.service";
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
  const ready = usePlatformReady();
  const store = usePlatformStore();
  const user = useSessionState((s) => s.user);
  const published = store.events.filter((e) => e.status === "published");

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

  const activeEventId = eventId || published[0]?.id || "";
  const activeEvent = published.find((e) => e.id === activeEventId);

  const eventTickets = store.tickets.filter((t) => t.eventId === activeEventId);
  const checkedInCount = eventTickets.filter((t) => Boolean(t.usedAt)).length;
  const remainingCount = eventTickets.length - checkedInCount;

  function runScan(rawCode: string) {
    if (!activeEventId) return;
    try {
      const holder = store.scanTicket(
        rawCode,
        activeEventId,
        user?.name || "Petugas Gate",
      );
      setScanResult({
        ok: true,
        title: `Check-In Valid — ${holder}`,
        detail: `Kode ${rawCode.trim()} diverifikasi dan ditandai masuk pada ${dateTime(new Date().toISOString())}.`,
      });
      setCode("");
    } catch (err) {
      setScanResult({
        ok: false,
        title: "Tiket Ditolak",
        detail:
          err instanceof Error ? err.message : "Kode tiket tidak valid.",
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
        "Perangkat atau browser ini tidak mendukung akses kamera. Gunakan input kode seri manual.",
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
        "Izin kamera ditolak atau kamera tidak tersedia. Gunakan input kode seri manual di samping.",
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
            runScan(decoded.data);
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
              onClick={async () => {
                clearSessionProfile();
                await authService.logout().catch(() => {});
                window.location.assign("/admin/login");
              }}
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
              eyebrow="Operasional Gerbang Venue"
              title="Pemindai QR E-Ticket"
              description="Pilih konser yang bertugas hari ini, lalu pindai kode QR penonton atau masukkan kode seri E-Ticket untuk validasi masuk."
            />

            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard
                label="Total E-Ticket Terbit"
                value={eventTickets.length}
                note={activeEvent?.venue}
              />
              <StatCard
                label="Sudah Check-In"
                value={checkedInCount}
                note="Penonton telah masuk venue"
                accent
              />
              <StatCard
                label="Menunggu Check-In"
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
                <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-xs space-y-5">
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
                          secara otomatis atau masukkan kode tiket di bawah.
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
                      runScan(code);
                    }}
                    className="space-y-3 border-t border-[var(--border-subtle)] pt-5"
                  >
                    <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
                      <span>Validasi Manual Kode Seri E-Ticket</span>
                      <div className="flex flex-col gap-2.5 sm:flex-row">
                        <input
                          required
                          value={code}
                          onChange={(e) => setCode(e.target.value)}
                          placeholder="Contoh: CG-2026-4910-VIP"
                          className={`${inputClass} font-mono uppercase`}
                        />
                        <Button type="submit" className="shrink-0">
                          Validasi Tiket
                        </Button>
                      </div>
                    </label>
                  </form>
                </div>
              </div>

              {/* Right: Ticket List for Selected Event */}
              <div className="space-y-4 lg:col-span-5">
                <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-xs">
                  <h2 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
                    Daftar E-Ticket Konser Ini
                  </h2>
                  <p className="mt-1 text-xs text-[var(--brown-mocha)]">
                    Klik kode tiket untuk memverifikasi check-in dengan cepat.
                  </p>

                  {eventTickets.length === 0 ? (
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
                              onClick={() => runScan(t.code)}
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
    </div>
  );
}
