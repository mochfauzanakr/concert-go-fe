import { CURATED_CONCERTS, type IndonesianGenre } from "@/lib/curatedConcerts";

export type Category = "Musik & Konser" | "Festival Musik";

export type TicketTier = {
  name: string;
  price: number;
  perks: string[];
  status: "Tersedia" | "Sisa Sedikit" | "Habis";
};

export type EventItem = {
  id: string;
  title: string;
  category: Category;
  artist: string;
  venue: string;
  address: string;
  city: string;
  date: string;
  dateISO?: string;
  dayMonth: { day: string; month: string };
  time: string;
  genre: IndonesianGenre | string;
  priceFrom: number;
  blurb: string;
  tone: "espresso" | "clay" | "olive";
  badge?: string;
  image: string;
  imagePos?: string;
  interestedCount: string;
  soldPercentage: number;
  promoter: string;
  lineup: string[];
  ticketTiers: TicketTier[];
  rundown: { time: string; act: string }[];
};

const CURATED_EVENT_ITEMS: EventItem[] = CURATED_CONCERTS.map((c, idx) => {
  const minPrice = Math.min(...c.tiers.map((t) => t.price));
  return {
    id: c.id,
    title: c.title,
    category: "Musik & Konser",
    artist: c.artist,
    venue: c.venue,
    address: c.address,
    city: c.city,
    date: c.displayDate,
    dateISO: c.dateISO,
    dayMonth: { day: c.day, month: c.month },
    time: c.timeRange,
    genre: c.genre,
    priceFrom: minPrice,
    blurb: c.synopsis,
    tone: idx % 3 === 0 ? "espresso" : idx % 3 === 1 ? "clay" : "olive",
    badge: c.statusLabel,
    image: c.image,
    imagePos: c.imagePos,
    interestedCount: `${(2.1 + (idx % 12) * 0.4).toFixed(1)}k peminat`,
    soldPercentage: c.status === "low" ? 89 : c.status === "vip" ? 82 : 68,
    promoter: c.promoter,
    lineup: c.lineup,
    ticketTiers: c.tiers.map((t) => ({
      name: t.name,
      price: t.price,
      perks: [t.zoneDesc, "E-Ticket QR Resmi", "Bebas Antre Loket"],
      status: t.remaining <= 10 ? "Sisa Sedikit" : "Tersedia",
    })),
    rundown: [
      {
        time: c.timeRange.includes("WITA") ? "16:30 WITA" : "17:30 WIB",
        act: "Open Gate & Pemeriksaan E-Ticket QR",
      },
      {
        time: c.timeRange.includes("WITA") ? "17:45 WITA" : "18:45 WIB",
        act: `Opening Set: ${c.lineup[1] || "Guest Acoustic Showcase"}`,
      },
      {
        time: c.timeRange.slice(0, 5) + (c.timeRange.includes("WITA") ? " WITA" : " WIB"),
        act: `Pertunjukan Utama: ${c.artist}`,
      },
      {
        time: c.timeRange.includes("WITA") ? "21:45 WITA" : "22:00 WIB",
        act: "Encore & Penutupan",
      },
    ],
  };
});

// 3 pengajuan konser musik Indonesia untuk antrean approval back office (Admin & Organizer)
export const PENDING_MUSIC_SUBMISSIONS: EventItem[] = [
  {
    id: "senja-orchestra",
    title: "Senja Symphony: Harmoni Akustik Jakarta",
    category: "Musik & Konser",
    artist: "Kala Senja & Chamber Strings",
    venue: "Teater Jakarta TIM",
    address: "Jl. Cikini Raya No.73, Menteng, Jakarta Pusat",
    city: "Jakarta",
    date: "04 Apr 2027",
    dateISO: "2027-04-04",
    dayMonth: { day: "04", month: "APR" },
    time: "19:30 – 22:00 WIB",
    genre: "Orkestra & Etnik Nusantara",
    priceFrom: 390000,
    blurb:
      "Sesi orkestra kamar bernuansa senja dengan 35 pemain gesek dan tiup kayu dalam tata panggung minimalis hangat.",
    tone: "espresso",
    badge: "Menunggu Review",
    image: "/assets/concert-orchestra.jpg",
    imagePos: "center center",
    interestedCount: "1.8k peminat",
    soldPercentage: 0,
    promoter: "Kala Harmony Live",
    lineup: ["Kala Senja", "Chamber Strings Jakarta", "Suling Nusantara"],
    ticketTiers: [
      {
        name: "Espresso VIP Lounge",
        price: 820000,
        perks: ["Baris depan panggung", "Buku program kurasi", "E-Ticket QR Resmi"],
        status: "Tersedia",
      },
      {
        name: "Caramel Stalls",
        price: 540000,
        perks: ["Area utama auditorium", "E-Ticket QR Resmi"],
        status: "Tersedia",
      },
      {
        name: "Cream Balcony",
        price: 390000,
        perks: ["Kursi bernomor balkon", "E-Ticket QR Resmi"],
        status: "Tersedia",
      },
    ],
    rundown: [
      { time: "18:00 WIB", act: "Open Gate & Penukaran Gelang" },
      { time: "19:30 WIB", act: "Pertunjukan Utama: Kala Senja & Chamber Strings" },
    ],
  },
  {
    id: "kota-tua-jazz",
    title: "Kota Tua Jazz & Soul Courtyard",
    category: "Musik & Konser",
    artist: "Ardan Quartet feat. Nadia Ayu",
    venue: "Museum Fatahillah Courtyard",
    address: "Kawasan Kota Tua, Jakarta Barat",
    city: "Jakarta",
    date: "08 Apr 2027",
    dateISO: "2027-04-08",
    dayMonth: { day: "08", month: "APR" },
    time: "19:00 – 21:45 WIB",
    genre: "Jazz & Soul",
    priceFrom: 320000,
    blurb:
      "Malam jazz klasik dan soul kontemporer di pelataran bangunan cagar budaya Kota Tua dengan pencahayaan lentera hangat.",
    tone: "clay",
    badge: "Menunggu Review",
    image: "/assets/concert-jazz.jpg",
    imagePos: "center center",
    interestedCount: "1.4k peminat",
    soldPercentage: 0,
    promoter: "Heritage Jazz Movement",
    lineup: ["Ardan Quartet", "Nadia Ayu", "Batavia Brass Trio"],
    ticketTiers: [
      {
        name: "Espresso VIP Table",
        price: 680000,
        perks: ["Meja terdepan", "Sajian kopi kurasi", "E-Ticket QR Resmi"],
        status: "Tersedia",
      },
      {
        name: "Caramel Courtyard",
        price: 450000,
        perks: ["Area pelataran utama", "E-Ticket QR Resmi"],
        status: "Tersedia",
      },
      {
        name: "Cream Terrace",
        price: 320000,
        perks: ["Area duduk teras", "E-Ticket QR Resmi"],
        status: "Tersedia",
      },
    ],
    rundown: [
      { time: "17:45 WIB", act: "Open Gate & Pindai QR" },
      { time: "19:00 WIB", act: "Ardan Quartet feat. Nadia Ayu" },
    ],
  },
  {
    id: "bandung-folk-echo",
    title: "Gema Hutan Pinus: Bandung Folk Gathering",
    category: "Festival Musik",
    artist: "Larasati & Hutan Bernyanyi Collective",
    venue: "Taman Hutan Raya Djuanda",
    address: "Jl. Ir. H. Juanda No.99, Cimenyan, Bandung",
    city: "Bandung",
    date: "12 Apr 2027",
    dateISO: "2027-04-12",
    dayMonth: { day: "12", month: "APR" },
    time: "17:30 – 21:00 WIB",
    genre: "Indie & Folk",
    priceFrom: 280000,
    blurb:
      "Pertunjukan folk akustik di antara pepohonan pinus Dago Pakar yang sejuk dengan konsep panggung ramah lingkungan.",
    tone: "olive",
    badge: "Menunggu Review",
    image: "/assets/concert-indie-folk.jpg",
    imagePos: "center center",
    interestedCount: "2.0k peminat",
    soldPercentage: 0,
    promoter: "Rimba Echo Creative",
    lineup: ["Larasati", "Hutan Bernyanyi Collective", "Bandung Acoustic Duo"],
    ticketTiers: [
      {
        name: "Espresso Pine Deck",
        price: 590000,
        perks: ["Dek kayu terdepan", "Selimut piknik kurasi", "E-Ticket QR Resmi"],
        status: "Tersedia",
      },
      {
        name: "Caramel Forest Pit",
        price: 380000,
        perks: ["Area panggung utama", "E-Ticket QR Resmi"],
        status: "Tersedia",
      },
      {
        name: "Cream Lawn",
        price: 280000,
        perks: ["Area lesehan rumput", "E-Ticket QR Resmi"],
        status: "Tersedia",
      },
    ],
    rundown: [
      { time: "16:30 WIB", act: "Open Gate & Jelajah Area Hutan" },
      { time: "17:30 WIB", act: "Opening Acoustic & Main Show" },
    ],
  },
];

export const EVENTS: EventItem[] = [
  ...CURATED_EVENT_ITEMS,
  ...PENDING_MUSIC_SUBMISSIONS,
];
