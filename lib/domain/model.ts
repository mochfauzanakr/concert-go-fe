import {
  EVENTS,
  PENDING_MUSIC_SUBMISSIONS,
  type EventItem,
} from "@/lib/eventsData";
import type {
  AppRole,
  OrderStatus,
  PlatformData,
  PlatformEvent,
  PlatformInvite,
  PlatformOrder,
} from "./types";

export const money = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);

export const dateTime = (value: string) =>
  new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));

export const fullDate = (value: string) =>
  new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));

export const localDateInput = (value: string) =>
  new Date(value)
    .toLocaleString("sv-SE", { timeZone: "Asia/Jakarta" })
    .replace(" ", "T")
    .slice(0, 16);

export const uid = (prefix: string) =>
  `${prefix}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

export const now = () => new Date().toISOString();

export const emailValid = (value: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export const roleInvites: Record<AppRole, AppRole[]> = {
  SUPER_ADMIN: ["ADMIN", "ORGANIZER", "STAFF"],
  ADMIN: ["ORGANIZER", "STAFF"],
  ORGANIZER: ["STAFF"],
  STAFF: [],
  USER: [],
};

export function calculateOrderPricing(
  unitPrice: number,
  qty: number,
  promoCode?: string,
) {
  const subtotal = unitPrice * qty;
  const fee = Math.round(subtotal * 0.05);
  const normalizedPromo = promoCode?.trim().toUpperCase() || "";
  const validPromo = normalizedPromo === "COKLAT10" ? "COKLAT10" : undefined;
  const discount = validPromo ? Math.round(subtotal * 0.1) : 0;
  const total = Math.max(0, subtotal + fee - discount);
  return { subtotal, fee, discount, promoCode: validPromo, total };
}

export function orderStatus(order: PlatformOrder): OrderStatus {
  return order.status === "pending" && Date.parse(order.expiresAt) <= Date.now()
    ? "expired"
    : order.status;
}

export function inviteStatus(invite: PlatformInvite) {
  return invite.status === "pending" &&
    Date.parse(invite.expiresAt) <= Date.now()
    ? "expired"
    : invite.status;
}

function eventStart(event: EventItem, day: string) {
  const time = event.time.match(/\d{2}:\d{2}/)?.[0] || "19:00";
  const offset = event.time.includes("WITA") ? "+08:00" : "+07:00";
  return `${day}T${time}:00${offset}`;
}

export function eventById(
  events: PlatformEvent[],
  id: string,
): PlatformEvent | undefined {
  const local = events.find((event) => event.id === id);
  if (local) return local;
  const original = EVENTS.find((event) => event.id === id);
  return original
    ? {
        ...original,
        status: "published",
        eventDate: eventStart(original, original.dateISO || "2026-12-19"),
        date: original.date || "19 Des 2026",
        capacity: 300,
        reason: "",
        submittedAt: "2026-11-20T09:00:00+07:00",
      }
    : undefined;
}

export function remainingSeats(
  event: PlatformEvent,
  orders: PlatformOrder[],
  tier?: string,
) {
  const reserved = orders
    .filter(
      (order) =>
        order.eventId === event.id &&
        (!tier || order.tier === tier) &&
        ["pending", "paid"].includes(orderStatus(order)),
    )
    .reduce((total, order) => total + order.qty, 0);
  const tierCount = Math.max(1, event.ticketTiers.length);
  return Math.max(
    0,
    (tier ? Math.floor(event.capacity / tierCount) : event.capacity) - reserved,
  );
}

export function validateCheckout(
  event: PlatformEvent,
  orders: PlatformOrder[],
  tierName: string,
  qty: number,
  name: string,
  email: string,
) {
  if (event.status !== "published")
    throw new Error("Acara ini belum tersedia untuk pemesanan.");
  const tier = event.ticketTiers.find((item) => item.name === tierName);
  if (!tier || tier.status === "Habis")
    throw new Error("Kategori tiket tidak tersedia.");
  if (!Number.isInteger(qty) || qty < 1 || qty > 4)
    throw new Error("Pilih 1 sampai 4 tiket per pesanan.");
  if (qty > remainingSeats(event, orders, tierName))
    throw new Error("Jumlah tiket melebihi kuota yang tersedia.");
  if (name.trim().length < 2 || !emailValid(email.trim()))
    throw new Error("Isi nama lengkap dan alamat email yang valid.");
  return tier;
}

export function createInitialPlatformData(): PlatformData {
  const stamp = now();
  const pendingIds = new Set(PENDING_MUSIC_SUBMISSIONS.map((e) => e.id));
  const events = EVENTS.map((event, index): PlatformEvent => ({
    ...event,
    status: pendingIds.has(event.id) ? "pending" : "published",
    eventDate: eventStart(
      event,
      event.dateISO ||
        `2026-12-${String(19 + Math.min(index, 11)).padStart(2, "0")}`,
    ),
    date: event.date || `${19 + Math.min(index, 11)} Des 2026`,
    capacity: 300,
    reason: "",
    submittedAt: stamp,
  }));

  const first = events[0];
  const second = events[1];
  const firstPricing = calculateOrderPricing(
    first.ticketTiers[0].price,
    2,
    "COKLAT10",
  );
  const secondPricing = calculateOrderPricing(second.ticketTiers[0].price, 1);

  const orders: PlatformOrder[] = [
    {
      id: "CG-2026-1001",
      eventId: first.id,
      tier: first.ticketTiers[0].name,
      qty: 2,
      unitPrice: first.ticketTiers[0].price,
      fee: firstPricing.fee,
      discount: firstPricing.discount,
      promoCode: "COKLAT10",
      total: firstPricing.total,
      name: "Nadia Kusuma",
      email: "nadia@concertgo.id",
      method: "QRIS",
      status: "paid",
      createdAt: stamp,
      expiresAt: stamp,
      paidAt: stamp,
    },
    {
      id: "CG-2026-1002",
      eventId: second.id,
      tier: second.ticketTiers[0].name,
      qty: 1,
      unitPrice: second.ticketTiers[0].price,
      fee: secondPricing.fee,
      discount: 0,
      total: secondPricing.total,
      name: "Nadia Kusuma",
      email: "nadia@concertgo.id",
      method: "BCA Virtual Account",
      status: "pending",
      createdAt: stamp,
      expiresAt: new Date(Date.now() + 30 * 60000).toISOString(),
      paidAt: null,
    },
  ];

  return {
    events,
    orders,
    users: [
      {
        id: "usr-nadia",
        name: "Nadia Kusuma",
        email: "nadia@concertgo.id",
        role: "USER",
        status: "active",
        joinedAt: "2026-09-01T09:00:00+07:00",
        lastActive: stamp,
      },
      {
        id: "usr-admin",
        name: "Nadia Putri",
        email: "admin@concertgo.id",
        role: "SUPER_ADMIN",
        status: "active",
        joinedAt: "2026-08-12T09:00:00+07:00",
        lastActive: stamp,
      },
      {
        id: "usr-organizer",
        name: "Aditya Wijaya",
        email: "aditya@concertgo.id",
        role: "ORGANIZER",
        status: "active",
        joinedAt: "2026-09-14T10:30:00+07:00",
        lastActive: stamp,
      },
      {
        id: "usr-staff",
        name: "Dina Lestari",
        email: "dina@concertgo.id",
        role: "STAFF",
        status: "active",
        joinedAt: "2026-10-02T08:15:00+07:00",
        lastActive: stamp,
      },
      {
        id: "usr-bima",
        name: "Bima Saputra",
        email: "bima@concertgo.id",
        role: "USER",
        status: "suspended",
        joinedAt: "2026-10-18T14:20:00+07:00",
        lastActive: stamp,
      },
    ],
    invites: [
      {
        id: "INV-2026-01",
        email: "promotor.senja@concertgo.id",
        role: "ORGANIZER",
        token: "cg-invite-senja-01",
        status: "pending",
        expiresAt: new Date(Date.now() + 86400000).toISOString(),
        sentAt: stamp,
      },
    ],
    tickets: [0, 1].map((index) => ({
      id: `TKT-2026-491${index}`,
      orderId: orders[0].id,
      eventId: first.id,
      code: `CG-2026-491${index}-VIP`,
      holder: "Nadia Kusuma",
      tier: first.ticketTiers[0].name,
      usedAt: null,
    })),
    notifications: [
      {
        id: "ntf-1",
        title: "E-Ticket Anda sudah terbit",
        body: `Pembayaran pesanan ${orders[0].id} berhasil. Dua E-Ticket QR siap digunakan di gerbang venue.`,
        category: "order",
        href: `/user/orders/${orders[0].id}`,
        read: false,
        createdAt: stamp,
      },
      {
        id: "ntf-2",
        title: "Selesaikan pembayaran pesanan",
        body: `Pesanan ${orders[1].id} menunggu pembayaran dalam 30 menit sebelum reservasi dilepas.`,
        category: "order",
        href: `/user/orders/${orders[1].id}`,
        read: false,
        createdAt: stamp,
      },
      {
        id: "ntf-3",
        title: "Selamat datang di Concert-Go",
        body: "Jelajahi jadwal konser pilihan, simpan favorit ke wishlist, dan gunakan kode COKLAT10 untuk potongan 10%.",
        category: "account",
        href: "/user/events",
        read: true,
        createdAt: stamp,
      },
    ],
    logs: [
      {
        id: "log-1",
        actor: "Sistem Concert-Go",
        action: "Inisialisasi katalog",
        target: "Kurasi Musim 2026–2027",
        detail:
          "36 konser musik terkurasi aktif dan 3 pengajuan menunggu persetujuan.",
        createdAt: stamp,
      },
    ],
    support: [
      {
        id: "HELP-2026-01",
        subject: "Cara menemukan E-Ticket QR setelah pembayaran",
        category: "Tiket",
        orderId: orders[0].id,
        status: "open",
        createdAt: stamp,
        messages: [
          {
            id: "msg-1",
            author: "user",
            text: "Pembayaran saya sudah berhasil lewat QRIS. Di mana saya bisa membuka kode QR E-Ticket untuk ditunjukkan di pintu masuk?",
            createdAt: stamp,
          },
        ],
      },
    ],
    sessions: [
      {
        id: "session-current",
        device: "Chrome · Windows",
        location: "Jakarta, Indonesia",
        lastActive: stamp,
        current: true,
        revoked: false,
      },
      {
        id: "session-phone",
        device: "Safari · iPhone",
        location: "Bandung, Indonesia",
        lastActive: stamp,
        current: false,
        revoked: false,
      },
      {
        id: "session-tablet",
        device: "Chrome · Android",
        location: "Jakarta, Indonesia",
        lastActive: stamp,
        current: false,
        revoked: false,
      },
    ],
  };
}
