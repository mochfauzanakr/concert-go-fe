"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Clock, LocateFixed, MapPin } from "lucide-react";

const CLOCK_STORAGE_KEY = "concertgo-clock-location-v1";

type ClockLocationPref =
  | { mode: "auto" }
  | { mode: "manual"; timeZone: string; label: string }
  | { mode: "gps"; timeZone: string; label: string };

const PRESET_LOCATIONS = [
  { timeZone: "Asia/Jakarta", label: "Jakarta (WIB)" },
  { timeZone: "Asia/Makassar", label: "Bali / Makassar (WITA)" },
  { timeZone: "Asia/Jayapura", label: "Jayapura (WIT)" },
  { timeZone: "Asia/Kuala_Lumpur", label: "Malaysia (MYT)" },
  { timeZone: "Asia/Singapore", label: "Singapura (SGT)" },
  { timeZone: "Asia/Tokyo", label: "Tokyo (JST)" },
  { timeZone: "Europe/London", label: "London (GMT/BST)" },
  { timeZone: "America/New_York", label: "New York (EST/EDT)" },
] as const;

const FIXED_ZONE_ABBR: Record<string, string> = {
  "Asia/Jakarta": "WIB",
  "Asia/Pontianak": "WIB",
  "Asia/Makassar": "WITA",
  "Asia/Ujung_Pandang": "WITA",
  "Asia/Jayapura": "WIT",
  "Asia/Kuala_Lumpur": "MYT",
  "Asia/Kuching": "MYT",
  "Asia/Singapore": "SGT",
  "Asia/Tokyo": "JST",
  "Asia/Seoul": "KST",
  "Asia/Bangkok": "ICT",
  "Asia/Ho_Chi_Minh": "ICT",
  "Asia/Manila": "PHT",
  "Asia/Hong_Kong": "HKT",
  "Asia/Shanghai": "CST",
  "Asia/Dubai": "GST",
};

function getBrowserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Jakarta";
  } catch {
    return "Asia/Jakarta";
  }
}

function getCityFromTimeZone(timeZone: string): string {
  if (timeZone === "Asia/Jakarta" || timeZone === "Asia/Pontianak") {
    return "Jakarta";
  }
  if (timeZone === "Asia/Makassar" || timeZone === "Asia/Ujung_Pandang") {
    return "Makassar / Bali";
  }
  if (timeZone === "Asia/Jayapura") {
    return "Jayapura";
  }
  if (timeZone === "Asia/Kuala_Lumpur" || timeZone === "Asia/Kuching") {
    return "Malaysia";
  }
  if (timeZone === "Asia/Singapore") {
    return "Singapura";
  }
  const parts = timeZone.split("/");
  const rawCity = parts[parts.length - 1] || timeZone;
  return rawCity.replace(/_/g, " ");
}

function getShortZoneLabel(date: Date, timeZone: string): string {
  if (FIXED_ZONE_ABBR[timeZone]) {
    return FIXED_ZONE_ABBR[timeZone];
  }

  try {
    const locale = timeZone === "Europe/London" ? "en-GB" : "en-US";
    const parts = new Intl.DateTimeFormat(locale, {
      timeZone,
      timeZoneName: "short",
    }).formatToParts(date);
    return parts.find((p) => p.type === "timeZoneName")?.value || "";
  } catch {
    return "";
  }
}

function resolveLocationFromCoords(
  latitude: number,
  longitude: number,
): { timeZone: string; label: string } {
  const inSingapore =
    latitude >= 1.15 &&
    latitude <= 1.48 &&
    longitude >= 103.6 &&
    longitude <= 104.1;
  if (inSingapore) {
    return { timeZone: "Asia/Singapore", label: "Singapura (GPS)" };
  }

  const inPeninsularMalaysia =
    latitude >= 1.25 &&
    latitude <= 6.8 &&
    longitude >= 99.6 &&
    longitude <= 104.6;
  const inEastMalaysia =
    latitude >= 0.9 &&
    latitude <= 7.4 &&
    longitude >= 109.5 &&
    longitude <= 119.3 &&
    latitude > 2.2;
  if (inPeninsularMalaysia || inEastMalaysia) {
    return { timeZone: "Asia/Kuala_Lumpur", label: "Malaysia (GPS)" };
  }

  const inIndonesia =
    latitude >= -11.5 &&
    latitude <= 6.5 &&
    longitude >= 94.5 &&
    longitude <= 141.5;

  if (inIndonesia) {
    if (longitude < 114.6) {
      return { timeZone: "Asia/Jakarta", label: "Indonesia Barat (GPS)" };
    }
    if (longitude < 126.5) {
      return { timeZone: "Asia/Makassar", label: "Indonesia Tengah (GPS)" };
    }
    return { timeZone: "Asia/Jayapura", label: "Indonesia Timur (GPS)" };
  }

  const browserTz = getBrowserTimeZone();
  const approxOffsetHours = Math.max(
    -12,
    Math.min(14, Math.round(longitude / 15)),
  );
  try {
    const now = new Date();
    const tzDate = new Date(
      now.toLocaleString("en-US", { timeZone: browserTz }),
    );
    const utcDate = new Date(now.toLocaleString("en-US", { timeZone: "UTC" }));
    const browserOffsetHours = Math.round(
      (tzDate.getTime() - utcDate.getTime()) / 3600000,
    );
    if (Math.abs(browserOffsetHours - approxOffsetHours) <= 1) {
      return {
        timeZone: browserTz,
        label: `${getCityFromTimeZone(browserTz)} (GPS)`,
      };
    }
  } catch {
    // Fallback to Etc/GMT offset below.
  }

  const etcSign = approxOffsetHours >= 0 ? "-" : "+";
  const etcTz =
    approxOffsetHours === 0
      ? "UTC"
      : `Etc/GMT${etcSign}${Math.abs(approxOffsetHours)}`;
  const utcLabel =
    approxOffsetHours === 0
      ? "UTC"
      : `UTC${approxOffsetHours > 0 ? `+${approxOffsetHours}` : approxOffsetHours}`;
  return { timeZone: etcTz, label: `${utcLabel} (GPS)` };
}

function formatClock(date: Date, timeZone: string) {
  const timeParts = new Intl.DateTimeFormat("id-ID", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const hh = timeParts.find((p) => p.type === "hour")?.value || "00";
  const mm = timeParts.find((p) => p.type === "minute")?.value || "00";
  const ss = timeParts.find((p) => p.type === "second")?.value || "00";
  const tz = getShortZoneLabel(date, timeZone);

  const shortDate = new Intl.DateTimeFormat("id-ID", {
    timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(date);

  const fullTitle = new Intl.DateTimeFormat("id-ID", {
    timeZone,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date);

  return {
    time: `${hh}:${mm}:${ss}`,
    tz,
    shortDate,
    fullTitle: tz ? `${fullTitle} ${tz}` : fullTitle,
  };
}

function readStoredPref(): ClockLocationPref {
  try {
    const raw = window.localStorage.getItem(CLOCK_STORAGE_KEY);
    if (!raw) return { mode: "auto" };
    const parsed = JSON.parse(raw) as ClockLocationPref;
    if (
      parsed &&
      (parsed.mode === "auto" ||
        ((parsed.mode === "manual" || parsed.mode === "gps") &&
          typeof parsed.timeZone === "string" &&
          typeof parsed.label === "string"))
    ) {
      return parsed;
    }
  } catch {
    // Ignore invalid storage values.
  }
  return { mode: "auto" };
}

export function NavbarRealtimeClock({
  className = "",
  showDate = true,
  align = "right",
}: {
  className?: string;
  showDate?: boolean;
  align?: "left" | "right";
}) {
  const [now, setNow] = useState<Date | null>(null);
  const [browserTz, setBrowserTz] = useState<string>("Asia/Jakarta");
  const [pref, setPref] = useState<ClockLocationPref>({ mode: "auto" });
  const [open, setOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string>("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setBrowserTz(getBrowserTimeZone());
    setPref(readStoredPref());
    setNow(new Date());

    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);

    const onStorage = (event: StorageEvent) => {
      if (event.key === CLOCK_STORAGE_KEY) {
        setPref(readStoredPref());
      }
    };
    window.addEventListener("storage", onStorage);

    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function savePref(next: ClockLocationPref) {
    setPref(next);
    try {
      window.localStorage.setItem(CLOCK_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors.
    }
  }

  function handleDetectGps() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoMessage("Browser tidak mendukung deteksi lokasi GPS.");
      return;
    }
    setLocating(true);
    setGeoMessage("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const resolved = resolveLocationFromCoords(
          pos.coords.latitude,
          pos.coords.longitude,
        );
        savePref({
          mode: "gps",
          timeZone: resolved.timeZone,
          label: resolved.label,
        });
        setLocating(false);
        setGeoMessage(`Waktu disinkronkan ke ${resolved.label}.`);
      },
      () => {
        setLocating(false);
        setGeoMessage(
          "Izin lokasi ditolak. Menggunakan zona waktu perangkat otomatis.",
        );
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 },
    );
  }

  const activeTimeZone = pref.mode === "auto" ? browserTz : pref.timeZone;
  const activeLocationLabel =
    pref.mode === "auto" ? getCityFromTimeZone(browserTz) : pref.label;
  const formatted = now ? formatClock(now, activeTimeZone) : null;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setGeoMessage("");
        }}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] px-3 py-1.5 text-xs text-[var(--brown-cocoa)] shadow-2xs transition hover:border-[var(--accent-caramel)]"
        title={
          formatted
            ? `${formatted.fullTitle} • ${activeLocationLabel} (klik untuk sesuaikan lokasi)`
            : "Waktu lokal real-time"
        }
        aria-label={
          formatted
            ? `Waktu saat ini ${formatted.fullTitle} di ${activeLocationLabel}`
            : "Memuat waktu saat ini"
        }
        suppressHydrationWarning
      >
        <Clock
          size={13}
          className="shrink-0 text-[var(--accent-caramel)]"
          aria-hidden="true"
        />
        {showDate && formatted && (
          <span className="hidden whitespace-nowrap font-medium text-[var(--brown-mocha)] xl:inline">
            {formatted.shortDate} ·
          </span>
        )}
        <span className="font-mono text-[11px] font-bold tracking-tight text-[var(--brown-espresso)] tabular-nums">
          {formatted ? formatted.time : "--:--:--"}
        </span>
        {formatted?.tz && (
          <span className="text-[10px] font-bold tracking-wide text-[var(--brown-mocha)]">
            {formatted.tz}
          </span>
        )}
        <ChevronDown
          size={12}
          className={`shrink-0 text-[var(--brown-latte)] transition-transform ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          className={`absolute ${
            align === "left" ? "left-0" : "right-0"
          } z-50 mt-2 w-[min(18rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-3 text-left shadow-xl`}
        >
          <div className="mb-2.5 flex items-start justify-between gap-2 border-b border-dashed border-[var(--border-subtle)] pb-2.5">
            <div>
              <p className="text-[10px] font-bold tracking-wider text-[var(--accent-caramel)] uppercase">
                Zona Waktu Real-Time
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-xs font-bold text-[var(--brown-espresso)]">
                <MapPin size={12} className="text-[var(--accent-caramel)]" />
                {activeLocationLabel}
              </p>
              {formatted && (
                <p className="mt-0.5 font-mono text-[11px] text-[var(--brown-mocha)]">
                  {formatted.shortDate} · {formatted.time} {formatted.tz}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={locating}
            onClick={handleDetectGps}
            className="mb-2 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--brown-espresso)] px-3 py-2 text-xs font-semibold text-[var(--bg-cream-primary)] transition hover:bg-[var(--brown-cocoa)] disabled:opacity-60"
          >
            <LocateFixed
              size={13}
              className={locating ? "animate-spin" : ""}
            />
            {locating ? "Mendeteksi Posisi..." : "Sesuaikan dengan Lokasi GPS"}
          </button>

          {geoMessage && (
            <p className="mb-2 rounded-lg bg-[var(--bg-cream-secondary)] px-2.5 py-1.5 text-[11px] text-[var(--brown-cocoa)]">
              {geoMessage}
            </p>
          )}

          <div className="space-y-0.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                savePref({ mode: "auto" });
                setOpen(false);
              }}
              className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-xs transition ${
                pref.mode === "auto"
                  ? "bg-[var(--bg-cream-secondary)] font-bold text-[var(--brown-espresso)]"
                  : "text-[var(--brown-cocoa)] hover:bg-[var(--bg-cream-secondary)]/70"
              }`}
            >
              <span>Otomatis ({getCityFromTimeZone(browserTz)})</span>
              {pref.mode === "auto" && (
                <Check size={13} className="text-[var(--accent-caramel)]" />
              )}
            </button>

            {PRESET_LOCATIONS.map((preset) => {
              const selected =
                pref.mode === "manual" && pref.timeZone === preset.timeZone;
              return (
                <button
                  key={preset.timeZone}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    savePref({
                      mode: "manual",
                      timeZone: preset.timeZone,
                      label: preset.label,
                    });
                    setOpen(false);
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-2.5 py-1.5 text-xs transition ${
                    selected
                      ? "bg-[var(--bg-cream-secondary)] font-bold text-[var(--brown-espresso)]"
                      : "text-[var(--brown-cocoa)] hover:bg-[var(--bg-cream-secondary)]/70"
                  }`}
                >
                  <span>{preset.label}</span>
                  {selected && (
                    <Check size={13} className="text-[var(--accent-caramel)]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
