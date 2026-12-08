import { getAccessToken } from "@/services/api-client";
import { eventService } from "@/services/event.service";
import { ticketService } from "@/services/ticket.service";
import type {
  CuratedConcert,
  CuratedStageTier,
  IndonesianGenre,
} from "@/lib/curatedConcerts";
import type { Category, TicketTier } from "@/lib/eventsData";
import type { PlatformEvent } from "@/lib/domain/types";
import type {
  BackendEventDetail,
  BackendEventListItem,
  BackendTicketType,
} from "@/types/order.types";
import { isPricingPhaseCurrentlyActive, parseDecimal } from "@/types/order.types";

export function hasBackendSession(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(getAccessToken() || localStorage.getItem("refreshToken"));
}

function mapBackendStatus(
  status: string,
): "published" | "pending" | "rejected" | "cancelled" {
  const upper = (status || "").toUpperCase();
  if (upper === "PUBLISHED") return "published";
  if (upper === "CANCELLED") return "cancelled";
  if (upper === "REJECTED") return "rejected";
  return "pending";
}

function mapCategory(raw: string | undefined): Category {
  return (raw || "").toLowerCase().includes("fest")
    ? "Festival Musik"
    : "Musik & Konser";
}

function mapIndonesianGenre(raw: string | undefined): IndonesianGenre {
  const lower = (raw || "").toLowerCase();
  if (lower.includes("dangdut") || lower.includes("koplo"))
    return "Dangdut & Koplo";
  if (lower.includes("indie") || lower.includes("folk")) return "Indie & Folk";
  if (lower.includes("rock") || lower.includes("alt"))
    return "Rock & Alternatif";
  if (lower.includes("jazz") || lower.includes("soul")) return "Jazz & Soul";
  if (lower.includes("r&b") || lower.includes("hip")) return "R&B & Hip-Hop";
  if (lower.includes("orkestra") || lower.includes("etnik"))
    return "Orkestra & Etnik Nusantara";
  if (lower.includes("edm") || lower.includes("elektronik"))
    return "EDM & Elektronik";
  return "Pop Indonesia";
}

function mapTierStatus(availableCount: number): TicketTier["status"] {
  if (availableCount <= 0) return "Habis";
  if (availableCount <= 15) return "Sisa Sedikit";
  return "Tersedia";
}

function formatDateParts(iso: string) {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return {
      date: "-",
      dayMonth: { day: "01", month: "JAN" },
      time: "19:00 WIB",
    };
  }
  const day = String(parsed.getDate()).padStart(2, "0");
  const month = parsed
    .toLocaleDateString("id-ID", { month: "short", timeZone: "Asia/Jakarta" })
    .replace(".", "")
    .toUpperCase();
  const date = parsed.toLocaleDateString("id-ID", {
    dateStyle: "medium",
    timeZone: "Asia/Jakarta",
  });
  const time = `${parsed.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  })} WIB`;
  return { date, dayMonth: { day, month }, time };
}

function buildTicketTiers(ticketTypes?: BackendTicketType[]): TicketTier[] {
  return (ticketTypes ?? []).map((tt) => {
    const activePhase =
      tt.pricingPhases.find((p) => isPricingPhaseCurrentlyActive(p)) ||
      tt.pricingPhases[0];
    return {
      name: tt.name,
      price: activePhase ? parseDecimal(activePhase.price) : 0,
      status: mapTierStatus(tt.availableCount),
      perks: [
        tt.description ||
          (tt.seatingType === "SEATED"
            ? "Kursi bernomor (pilih kursi saat checkout)"
            : "Area masuk resmi"),
        activePhase ? `Fase aktif: ${activePhase.name}` : "Tiket resmi",
      ],
    };
  });
}

export function mapBackendEventListItem(
  item: BackendEventListItem,
  ticketTypes?: BackendTicketType[],
): PlatformEvent {
  const { date, dayMonth, time } = formatDateParts(item.startTime);
  const tiers = buildTicketTiers(ticketTypes);
  const prices = tiers.map((t) => t.price).filter((p) => p > 0);
  const priceFrom = prices.length > 0 ? Math.min(...prices) : 0;
  const capacity =
    (ticketTypes ?? []).reduce(
      (sum, tt) => sum + Math.max(0, tt.availableCount),
      0,
    ) || 100;

  return {
    id: item.id,
    title: item.name,
    category: mapCategory(item.category),
    artist: item.name,
    genre: item.category || "Live Concert",
    city: item.city || "Indonesia",
    venue: item.location || "Venue Resmi",
    address: `${item.location || "Venue Resmi"}, ${item.city || "Indonesia"}`,
    date,
    dateISO: item.startTime,
    dayMonth,
    time,
    priceFrom,
    blurb: `Acara resmi Concert-Go di ${item.location}, ${item.city}.`,
    tone: "espresso",
    badge: "Live Backend",
    image: item.bannerUrl || "/assets/hero-concert.jpg",
    interestedCount: `${capacity} kuota tersedia`,
    soldPercentage: 0,
    promoter: "Concert-Go Partner",
    lineup: [item.name],
    rundown: [{ time, act: "Acara dimulai" }],
    ticketTiers:
      tiers.length > 0
        ? tiers
        : [
            {
              name: "Regular",
              price: priceFrom,
              status: "Tersedia",
              perks: ["E-Ticket QR resmi terenkripsi"],
            },
          ],
    status: mapBackendStatus(item.status),
    eventDate: item.startTime,
    capacity,
    reason: "",
    submittedAt: item.createdAt,
  };
}

export function mapBackendEventDetail(
  detail: BackendEventDetail,
  ticketTypes: BackendTicketType[],
): PlatformEvent {
  const { date, dayMonth, time } = formatDateParts(detail.startTime);
  const tiers = buildTicketTiers(ticketTypes);

  const lowest =
    detail.ticketSummary?.lowestPrice != null
      ? Number(detail.ticketSummary.lowestPrice)
      : tiers.reduce(
          (min, t) =>
            t.price > 0 && (min === 0 || t.price < min) ? t.price : min,
          0,
        );
  const capacity =
    detail.ticketSummary?.totalAvailable ??
    ticketTypes.reduce((sum, tt) => sum + Math.max(0, tt.availableCount), 0);

  const artistNames = detail.artists?.map((a) => a.name).filter(Boolean) || [];

  return {
    id: detail.id,
    title: detail.name,
    category: mapCategory(detail.category),
    artist: artistNames.length > 0 ? artistNames.join(", ") : detail.name,
    genre: detail.category || "Live Concert",
    city: detail.city || "Indonesia",
    venue: detail.location || "Venue Resmi",
    address: `${detail.location || "Venue Resmi"}, ${detail.city || "Indonesia"}`,
    date,
    dateISO: detail.startTime,
    dayMonth,
    time,
    priceFrom: lowest,
    blurb:
      detail.description ||
      `Pertunjukan resmi ${detail.name} di ${detail.location}, ${detail.city}.`,
    tone: "espresso",
    badge: detail.ticketSummary?.soldOut ? "Terjual Habis" : "Live Backend",
    image: detail.bannerUrl || "/assets/hero-concert.jpg",
    interestedCount: `${capacity} kuota tersedia`,
    soldPercentage: detail.ticketSummary?.soldOut ? 100 : 20,
    promoter: detail.leadOrganizer?.orgName || "Concert-Go Partner",
    lineup: artistNames.length > 0 ? artistNames : [detail.name],
    rundown: [
      { time, act: "Open Gate & Mulai Acara" },
      {
        time: formatDateParts(detail.endTime).time,
        act: "Estimasi Selesai",
      },
    ],
    ticketTiers:
      tiers.length > 0
        ? tiers
        : [
            {
              name: "Regular",
              price: lowest,
              status: capacity > 0 ? "Tersedia" : "Habis",
              perks: ["E-Ticket QR resmi terenkripsi"],
            },
          ],
    status: mapBackendStatus(detail.status),
    eventDate: detail.startTime,
    capacity,
    reason: "",
    submittedAt: detail.createdAt,
  };
}

export function mapBackendEventToCuratedConcert(
  item: BackendEventListItem,
  ticketTypes: BackendTicketType[],
  detail?: BackendEventDetail | null,
): CuratedConcert {
  const startParts = formatDateParts(detail?.startTime || item.startTime);
  const endParts = formatDateParts(detail?.endTime || item.endTime);
  const tierIds: Array<CuratedStageTier["id"]> = ["vip", "fest", "balc"];

  const mappedTiers: CuratedStageTier[] = ticketTypes.map((tt, idx) => {
    const activePhase =
      tt.pricingPhases.find((p) => isPricingPhaseCurrentlyActive(p)) ||
      tt.pricingPhases[0];
    return {
      id: tierIds[idx % tierIds.length],
      name: tt.name,
      zoneDesc:
        tt.description ||
        (tt.seatingType === "SEATED"
          ? "Kursi bernomor (pilih kursi saat checkout)"
          : "Area berdiri / bebas"),
      price: activePhase ? parseDecimal(activePhase.price) : 0,
      remaining: Math.max(0, tt.availableCount),
    };
  });

  const totalRemaining = mappedTiers.reduce((s, t) => s + t.remaining, 0);
  const hasVip = mappedTiers.some((t) =>
    t.name.toLowerCase().includes("vip"),
  );
  const status: CuratedConcert["status"] =
    totalRemaining <= 20 ? "low" : hasVip ? "vip" : "available";
  const statusLabel: CuratedConcert["statusLabel"] =
    status === "low"
      ? "Hampir Habis"
      : status === "vip"
        ? "VIP Terbatas"
        : "Tersedia";

  const artistNames =
    detail?.artists?.map((a) => a.name).filter(Boolean) || [];

  return {
    id: item.id,
    title: detail?.name || item.name,
    artist:
      artistNames.length > 0 ? artistNames.join(", ") : detail?.name || item.name,
    genre: mapIndonesianGenre(detail?.category || item.category),
    city: detail?.city || item.city || "Indonesia",
    venue: detail?.location || item.location || "Venue Resmi",
    address: `${detail?.location || item.location || "Venue Resmi"}, ${detail?.city || item.city || "Indonesia"}`,
    dateISO: detail?.startTime || item.startTime,
    day: startParts.dayMonth.day,
    month: startParts.dayMonth.month,
    displayDate: startParts.date,
    timeRange: `${startParts.time.replace(" WIB", "")} – ${endParts.time}`,
    image: detail?.bannerUrl || item.bannerUrl || "/assets/hero-concert.jpg",
    imagePos: "center center",
    status,
    statusLabel,
    featured: true,
    synopsis:
      detail?.description ||
      `Acara resmi Concert-Go di ${item.location}, ${item.city}.`,
    promoter: detail?.leadOrganizer?.orgName || "Concert-Go Partner",
    lineup: artistNames.length > 0 ? artistNames : [item.name],
    tiers:
      mappedTiers.length > 0
        ? mappedTiers
        : [
            {
              id: "fest",
              name: "Regular",
              zoneDesc: "Tiket resmi Concert-Go",
              price: detail?.ticketSummary?.lowestPrice ?? 0,
              remaining: detail?.ticketSummary?.totalAvailable ?? 0,
            },
          ],
  };
}

export async function loadLiveBackendCatalog(): Promise<{
  connected: boolean;
  platform: PlatformEvent[];
  curated: CuratedConcert[];
}> {
  try {
    const res = await eventService.getEvents({ limit: 50 });
    const list = Array.isArray(res.data) ? res.data : [];
    const enriched = await Promise.all(
      list.map(async (item) => {
        const [detailRes, ttRes] = await Promise.all([
          eventService.getEventById(item.id).catch(() => null),
          ticketService.getEventTicketTypes(item.id).catch(() => null),
        ]);
        const tts = Array.isArray(ttRes?.data) ? ttRes.data : [];
        const detail = detailRes?.data ?? null;
        return {
          platform: detail
            ? mapBackendEventDetail(detail, tts)
            : mapBackendEventListItem(item, tts),
          curated: mapBackendEventToCuratedConcert(item, tts, detail),
        };
      }),
    );
    return {
      connected: true,
      platform: enriched.map((e) => e.platform),
      curated: enriched.map((e) => e.curated),
    };
  } catch {
    return { connected: false, platform: [], curated: [] };
  }
}
