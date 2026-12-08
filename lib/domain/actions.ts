import {
  calculateOrderPricing,
  emailValid,
  eventById,
  inviteStatus,
  now,
  orderStatus,
  roleInvites,
  uid,
  validateCheckout,
} from "./model";
import type {
  PlatformActions,
  PlatformEvent,
  PlatformOrder,
  StoreGet,
  StoreSet,
} from "./types";

function makeLog(
  action: string,
  target: string,
  detail: string,
  actor = "Admin Concert-Go",
) {
  return { id: uid("LOG"), actor, action, target, detail, createdAt: now() };
}

function makeNotice(
  title: string,
  body: string,
  href: string,
  category: "order" | "event" | "account" = "order",
) {
  return {
    id: uid("NTF"),
    title,
    body,
    href,
    category,
    read: false,
    createdAt: now(),
  };
}

export function createPlatformActions(
  set: StoreSet,
  get: StoreGet,
): Omit<PlatformActions, "resetData"> {
  return {
    setUserStatus(id, reason) {
      const user = get().users.find((item) => item.id === id);
      if (!user) throw new Error("Pengguna tidak ditemukan.");
      if (reason.trim().length < 5)
        throw new Error("Tuliskan alasan minimal 5 karakter.");
      const status = user.status === "active" ? "suspended" : "active";
      set((state) => ({
        users: state.users.map((item) =>
          item.id === id ? { ...item, status } : item,
        ),
        logs: [
          makeLog(
            status === "active" ? "Akun diaktifkan" : "Akun disuspend",
            user.email,
            reason.trim(),
          ),
          ...state.logs,
        ],
      }));
    },

    setUserRole(id, role) {
      const user = get().users.find((item) => item.id === id);
      if (!user) throw new Error("Pengguna tidak ditemukan.");
      set((state) => ({
        users: state.users.map((item) =>
          item.id === id ? { ...item, role } : item,
        ),
        logs: [
          makeLog("Peran pengguna diperbarui", user.email, `Role diubah menjadi ${role}`),
          ...state.logs,
        ],
      }));
    },

    invite(rawEmail, role, actor) {
      const email = rawEmail.trim().toLowerCase();
      if (!emailValid(email)) throw new Error("Alamat email tidak valid.");
      if (!roleInvites[actor].includes(role))
        throw new Error(
          "Peran pengundang tidak memiliki izin untuk peran tujuan ini.",
        );
      if (get().users.some((user) => user.email.toLowerCase() === email))
        throw new Error("Email sudah terdaftar sebagai pengguna.");
      if (
        get().invites.some(
          (item) => item.email === email && inviteStatus(item) === "pending",
        )
      )
        throw new Error("Masih ada undangan aktif untuk email ini.");
      const token = `cg-inv-${crypto.randomUUID().slice(0, 12)}`;
      set((state) => ({
        invites: [
          {
            id: uid("INV"),
            email,
            role,
            token,
            status: "pending",
            expiresAt: new Date(Date.now() + 86400000).toISOString(),
            sentAt: now(),
          },
          ...state.invites,
        ],
        logs: [
          makeLog("Undangan dikirim", email, `Peran ${role} oleh ${actor}`),
          ...state.logs,
        ],
      }));
      return token;
    },

    resendInvite(id) {
      const invite = get().invites.find((item) => item.id === id);
      if (
        !invite ||
        invite.status === "accepted" ||
        invite.status === "cancelled"
      )
        throw new Error("Undangan ini tidak dapat dikirim ulang.");
      if (get().users.some((user) => user.email === invite.email))
        throw new Error("Pengguna sudah terdaftar.");
      set((state) => ({
        invites: state.invites.map((item) =>
          item.id === id
            ? {
                ...item,
                token: `cg-inv-${crypto.randomUUID().slice(0, 12)}`,
                expiresAt: new Date(Date.now() + 86400000).toISOString(),
                sentAt: now(),
              }
            : item,
        ),
        logs: [
          makeLog(
            "Undangan dikirim ulang",
            invite.email,
            "Tautan lama dinonaktifkan; masa berlaku diperbarui 24 jam.",
          ),
          ...state.logs,
        ],
      }));
    },

    cancelInvite(id) {
      const invite = get().invites.find((item) => item.id === id);
      if (!invite || invite.status !== "pending")
        throw new Error("Undangan tidak dapat dibatalkan.");
      set((state) => ({
        invites: state.invites.map((item) =>
          item.id === id ? { ...item, status: "cancelled" } : item,
        ),
        logs: [
          makeLog(
            "Undangan dibatalkan",
            invite.email,
            "Tautan aktivasi dinonaktifkan.",
          ),
          ...state.logs,
        ],
      }));
    },

    acceptInvite(token, name) {
      const invite = get().invites.find((item) => item.token === token);
      if (!invite || inviteStatus(invite) !== "pending")
        throw new Error("Undangan sudah tidak berlaku atau telah digunakan.");
      if (name.trim().length < 2) throw new Error("Nama minimal 2 karakter.");
      if (get().users.some((user) => user.email === invite.email))
        throw new Error("Email sudah terdaftar.");
      set((state) => ({
        users: [
          {
            id: uid("USR"),
            name: name.trim(),
            email: invite.email,
            role: invite.role,
            status: "active",
            joinedAt: now(),
            lastActive: now(),
          },
          ...state.users,
        ],
        invites: state.invites.map((item) =>
          item.id === invite.id ? { ...item, status: "accepted" } : item,
        ),
        logs: [
          makeLog(
            "Undangan diterima",
            invite.email,
            `Akun ${invite.role} berhasil diaktifkan.`,
            name.trim(),
          ),
          ...state.logs,
        ],
      }));
    },

    createEvent(input) {
      if (input.title.trim().length < 4 || input.artist.trim().length < 2)
        throw new Error("Judul acara dan nama musisi wajib diisi.");
      if (input.venue.trim().length < 3 || !Number.isFinite(Date.parse(input.eventDate)))
        throw new Error("Tanggal dan lokasi venue harus valid.");
      const id = uid("EVT").toLowerCase();
      const dateObj = new Date(
        input.eventDate.length === 16 ? `${input.eventDate}:00+07:00` : input.eventDate,
      );
      const day = String(dateObj.getDate()).padStart(2, "0");
      const month = dateObj
        .toLocaleDateString("id-ID", { month: "short", timeZone: "Asia/Jakarta" })
        .toUpperCase();
      const basePrice = Math.max(50000, Math.round(input.priceFrom));
      const created: PlatformEvent = {
        id,
        title: input.title.trim(),
        category: "Musik & Konser",
        artist: input.artist.trim(),
        genre: input.genre.trim() || "Pop Indonesia",
        city: input.city.trim() || "Jakarta",
        venue: input.venue.trim(),
        address: input.address.trim() || `${input.venue.trim()}, ${input.city.trim()}`,
        date: dateObj.toLocaleDateString("id-ID", {
          dateStyle: "medium",
          timeZone: "Asia/Jakarta",
        }),
        dayMonth: { day, month },
        time: `${dateObj.toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "Asia/Jakarta",
        })} WIB`,
        priceFrom: basePrice,
        blurb: input.blurb.trim() || `Pertunjukan langsung ${input.artist.trim()} di ${input.venue.trim()}.`,
        tone: "espresso",
        badge: input.publishDirectly ? "Baru" : "Menunggu",
        image: "/assets/hero-concert.jpg",
        interestedCount: "1.2k peminat",
        soldPercentage: 12,
        promoter: input.promoter.trim() || "Concert-Go Partner",
        lineup: [input.artist.trim()],
        ticketTiers: [
          {
            name: "Espresso VIP Lounge",
            price: Math.round(basePrice * 1.9),
            perks: ["Baris depan panggung", "E-Ticket QR Resmi", "Jalur masuk prioritas"],
            status: "Tersedia",
          },
          {
            name: "Caramel Festival Pit",
            price: Math.round(basePrice * 1.35),
            perks: ["Area utama akustik optimal", "E-Ticket QR Resmi"],
            status: "Tersedia",
          },
          {
            name: "Cream Balcony Seated",
            price: basePrice,
            perks: ["Kursi bernomor balkon", "E-Ticket QR Resmi"],
            status: "Tersedia",
          },
        ],
        rundown: [
          { time: "18:00 WIB", act: "Open Gate & Pindai E-Ticket QR" },
          { time: "19:30 WIB", act: `Pertunjukan Utama: ${input.artist.trim()}` },
        ],
        status: input.publishDirectly ? "published" : "pending",
        eventDate: dateObj.toISOString(),
        capacity: Math.max(50, Math.round(input.capacity || 300)),
        reason: "",
        submittedAt: now(),
      };
      set((state) => ({
        events: [created, ...state.events],
        logs: [
          makeLog(
            input.publishDirectly ? "Acara diterbitkan" : "Pengajuan acara dibuat",
            created.title,
            `${created.venue}, ${created.city}`,
            created.promoter,
          ),
          ...state.logs,
        ],
      }));
      return id;
    },

    decideEvent(id, approve, reason) {
      const event = get().events.find((item) => item.id === id);
      if (!event || event.status !== "pending")
        throw new Error("Pengajuan ini sudah diproses.");
      if (!approve && reason.trim().length < 10)
        throw new Error("Tuliskan alasan penolakan minimal 10 karakter.");
      set((state) => ({
        events: state.events.map((item) =>
          item.id === id
            ? {
                ...item,
                status: approve ? "published" : "rejected",
                reason: approve ? "" : reason.trim(),
              }
            : item,
        ),
        logs: [
          makeLog(
            approve ? "Acara disetujui" : "Acara ditolak",
            event.title,
            approve ? "Acara aktif di katalog publik." : reason.trim(),
          ),
          ...state.logs,
        ],
      }));
    },

    updateEvent(id, date, venue) {
      const event = eventById(get().events, id);
      if (
        !event ||
        !date ||
        !Number.isFinite(Date.parse(date)) ||
        venue.trim().length < 3
      )
        throw new Error("Tanggal dan lokasi acara harus valid.");
      const time = new Date(date.length === 16 ? `${date}:00+07:00` : date);
      const updated: PlatformEvent = {
        ...event,
        eventDate: time.toISOString(),
        date: time.toLocaleDateString("id-ID", {
          dateStyle: "medium",
          timeZone: "Asia/Jakarta",
        }),
        time:
          time.toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "Asia/Jakarta",
          }) + " WIB",
        venue: venue.trim(),
      };
      set((state) => ({
        events: state.events.some((item) => item.id === id)
          ? state.events.map((item) => (item.id === id ? updated : item))
          : [updated, ...state.events],
        notifications: [
          makeNotice(
            "Informasi acara diperbarui",
            `Jadwal atau lokasi ${event.title} telah diperbarui. Periksa detail acara sebelum berangkat.`,
            `/user/events/${id}`,
            "event",
          ),
          ...state.notifications,
        ],
        logs: [
          makeLog(
            "Informasi acara diperbarui",
            event.title,
            `${updated.date} · ${updated.venue}`,
          ),
          ...state.logs,
        ],
      }));
    },

    cancelEvent(id, reason) {
      const event = get().events.find((item) => item.id === id);
      if (!event || event.status !== "published")
        throw new Error("Hanya acara tayang yang dapat dibatalkan.");
      if (reason.trim().length < 10)
        throw new Error("Alasan pembatalan minimal 10 karakter.");
      set((state) => ({
        events: state.events.map((item) =>
          item.id === id
            ? { ...item, status: "cancelled", reason: reason.trim() }
            : item,
        ),
        notifications: [
          makeNotice(
            "Acara dibatalkan",
            `${event.title}: ${reason.trim()}. Hubungi pusat bantuan untuk proses pengembalian dana.`,
            `/user/events/${id}`,
            "event",
          ),
          ...state.notifications,
        ],
        logs: [
          makeLog("Acara dibatalkan", event.title, reason.trim()),
          ...state.logs,
        ],
      }));
    },

    createOrder(input) {
      const cleanEmail = input.email.trim().toLowerCase();
      const matchedUser = get().users.find(
        (user) => user.email.toLowerCase() === cleanEmail,
      );
      if (matchedUser?.status === "suspended") {
        throw new Error(
          "Akun Anda sedang dinonaktifkan. Hubungi tim bantuan sebelum membuat pesanan baru.",
        );
      }
      const event = eventById(get().events, input.eventId);
      if (!event) throw new Error("Acara tidak ditemukan.");
      const tier = validateCheckout(
        event,
        get().orders,
        input.tier,
        input.qty,
        input.name,
        cleanEmail,
      );
      const id = uid("CG-2026");
      const pricing = calculateOrderPricing(
        tier.price,
        input.qty,
        input.promoCode,
      );
      const stamp = now();
      const paid = Boolean(input.instantPay);
      const cleanSeats = (input.seats || [])
        .map((s) => s.trim())
        .filter(Boolean);
      const order: PlatformOrder = {
        id,
        eventId: input.eventId,
        tier: tier.name,
        qty: input.qty,
        seats: cleanSeats.length > 0 ? cleanSeats : undefined,
        unitPrice: tier.price,
        fee: pricing.fee,
        discount: pricing.discount,
        promoCode: pricing.promoCode,
        total: pricing.total,
        name: input.name.trim(),
        email: cleanEmail,
        method: input.method,
        status: paid ? "paid" : "pending",
        createdAt: stamp,
        expiresAt: paid
          ? stamp
          : new Date(Date.now() + 30 * 60000).toISOString(),
        paidAt: paid ? stamp : null,
      };
      const issuedTickets = paid
        ? Array.from({ length: input.qty }, (_, idx) => ({
            id: uid("TKT"),
            orderId: id,
            eventId: order.eventId,
            code: uid("CG-TKT"),
            holder: order.name,
            tier: order.tier,
            seatLabel: order.seats?.[idx],
            usedAt: null,
          }))
        : [];

      set((state) => ({
        orders: [order, ...state.orders],
        tickets: [...issuedTickets, ...state.tickets],
        notifications: [
          makeNotice(
            paid ? "Pembayaran berhasil & E-Ticket terbit" : "Pesanan berhasil dibuat",
            paid
              ? `${order.qty} E-Ticket QR untuk ${event.title} sudah aktif di dompet Tiket Saya.`
              : `${id} menunggu pembayaran. Kursi ditahan selama 30 menit.`,
            `/user/orders/${id}`,
          ),
          ...state.notifications,
        ],
        logs: [
          makeLog(
            paid ? "Pesanan dibayar" : "Pesanan dibuat",
            id,
            `${input.qty} tiket ${event.title} (${order.method})`,
            order.name,
          ),
          ...state.logs,
        ],
      }));
      return id;
    },

    updateOrderPayment(id, patch) {
      set((state) => ({
        orders: state.orders.map((item) =>
          item.id === id
            ? {
                ...item,
                ...(patch.method !== undefined ? { method: patch.method } : {}),
                ...(patch.paymentUrl !== undefined
                  ? { paymentUrl: patch.paymentUrl }
                  : {}),
                ...(patch.snapToken !== undefined
                  ? { snapToken: patch.snapToken }
                  : {}),
                ...(patch.midtransOrderId !== undefined
                  ? { midtransOrderId: patch.midtransOrderId }
                  : {}),
                ...(patch.paymentAttempt !== undefined
                  ? { paymentAttempt: patch.paymentAttempt }
                  : {}),
              }
            : item,
        ),
      }));
    },

    payOrder(id) {
      const order = get().orders.find((item) => item.id === id);
      if (!order || orderStatus(order) !== "pending")
        throw new Error("Pesanan tidak dapat dibayar atau sudah kedaluwarsa.");
      const event = eventById(get().events, order.eventId);
      if (!event || event.status !== "published")
        throw new Error("Acara tidak tersedia.");
      const tickets = Array.from({ length: order.qty }, (_, idx) => ({
        id: uid("TKT"),
        orderId: id,
        eventId: order.eventId,
        code: uid("CG-TKT"),
        holder: order.name,
        tier: order.tier,
        seatLabel: order.seats?.[idx],
        usedAt: null,
      }));
      set((state) => ({
        orders: state.orders.map((item) =>
          item.id === id ? { ...item, status: "paid", paidAt: now() } : item,
        ),
        tickets: [...tickets, ...state.tickets],
        notifications: [
          makeNotice(
            "Pembayaran berhasil",
            `${order.qty} E-Ticket QR untuk ${event.title} sudah siap digunakan.`,
            `/user/orders/${id}`,
          ),
          ...state.notifications,
        ],
        logs: [
          makeLog(
            "Pembayaran dikonfirmasi",
            id,
            `${order.qty} E-Ticket diterbitkan (${order.method}).`,
            order.name,
          ),
          ...state.logs,
        ],
      }));
    },

    cancelOrder(id) {
      const order = get().orders.find((item) => item.id === id);
      if (!order || orderStatus(order) !== "pending")
        throw new Error(
          "Hanya pesanan menunggu pembayaran yang dapat dibatalkan.",
        );
      set((state) => ({
        orders: state.orders.map((item) =>
          item.id === id ? { ...item, status: "cancelled" } : item,
        ),
        notifications: [
          makeNotice(
            "Pesanan dibatalkan",
            `${id} telah dibatalkan. Kuota tiket kembali tersedia.`,
            `/user/orders/${id}`,
          ),
          ...state.notifications,
        ],
        logs: [
          makeLog("Pesanan dibatalkan", id, "Reservasi tiket dilepas.", order.name),
          ...state.logs,
        ],
      }));
    },

    scanTicket(rawCode, eventId, actor = "Petugas Gate") {
      const code = rawCode.trim();
      const ticket = get().tickets.find(
        (item) => item.code.toLowerCase() === code.toLowerCase(),
      );
      if (!ticket) throw new Error("Kode tiket tidak ditemukan.");
      if (ticket.eventId !== eventId)
        throw new Error("Tiket ini berlaku untuk acara yang berbeda.");
      if (ticket.usedAt)
        throw new Error(
          "Tiket sudah pernah digunakan. Pemindaian ulang ditolak.",
        );
      const order = get().orders.find((item) => item.id === ticket.orderId);
      if (
        !order ||
        orderStatus(order) !== "paid" ||
        eventById(get().events, eventId)?.status !== "published"
      )
        throw new Error("Tiket tidak aktif atau acara tidak tayang.");
      set((state) => ({
        tickets: state.tickets.map((item) =>
          item.id === ticket.id ? { ...item, usedAt: now() } : item,
        ),
        logs: [
          makeLog(
            "Check-in gerbang",
            ticket.code,
            `${ticket.holder} · ${ticket.tier}`,
            actor,
          ),
          ...state.logs,
        ],
      }));
      return ticket.holder;
    },

    markRead(id) {
      set((state) => ({
        notifications: state.notifications.map((item) =>
          !id || item.id === id ? { ...item, read: true } : item,
        ),
      }));
    },

    createSupport(subject, category, orderId, message, actor = "Pengguna") {
      if (subject.trim().length < 5 || message.trim().length < 10)
        throw new Error(
          "Judul minimal 5 karakter dan pesan minimal 10 karakter.",
        );
      if (orderId && !get().orders.some((item) => item.id === orderId))
        throw new Error("Nomor pesanan tidak ditemukan.");
      const id = uid("HELP");
      set((state) => ({
        support: [
          {
            id,
            subject: subject.trim(),
            category,
            orderId,
            status: "open",
            createdAt: now(),
            messages: [
              {
                id: uid("MSG"),
                author: "user",
                text: message.trim(),
                createdAt: now(),
              },
            ],
          },
          ...state.support,
        ],
        logs: [
          makeLog("Tiket bantuan dibuat", id, subject.trim(), actor),
          ...state.logs,
        ],
      }));
      return id;
    },

    replySupport(id, text, author, actorName) {
      const ticket = get().support.find((item) => item.id === id);
      if (!ticket || text.trim().length < 2)
        throw new Error("Tulis pesan minimal 2 karakter.");
      if (ticket.status === "resolved")
        throw new Error("Buka kembali percakapan sebelum mengirim balasan.");
      set((state) => ({
        support: state.support.map((item) =>
          item.id === id
            ? {
                ...item,
                status: author === "admin" ? "in_progress" : item.status,
                messages: [
                  ...item.messages,
                  {
                    id: uid("MSG"),
                    author,
                    text: text.trim(),
                    createdAt: now(),
                  },
                ],
              }
            : item,
        ),
        notifications:
          author === "admin"
            ? [
                makeNotice(
                  "Tim bantuan membalas pesan Anda",
                  ticket.subject,
                  "/user/help",
                  "account",
                ),
                ...state.notifications,
              ]
            : state.notifications,
        logs: [
          makeLog(
            "Balasan bantuan dikirim",
            id,
            ticket.subject,
            actorName || (author === "admin" ? "Admin Concert-Go" : "Pengguna"),
          ),
          ...state.logs,
        ],
      }));
    },

    setSupportStatus(id, status) {
      const ticket = get().support.find((item) => item.id === id);
      if (!ticket) throw new Error("Percakapan tidak ditemukan.");
      set((state) => ({
        support: state.support.map((item) =>
          item.id === id ? { ...item, status } : item,
        ),
        logs: [makeLog("Status bantuan diperbarui", id, status), ...state.logs],
      }));
    },

    revokeSession(id) {
      const targets = get().sessions.filter(
        (item) => !item.current && !item.revoked && (!id || item.id === id),
      );
      if (!targets.length)
        throw new Error("Tidak ada sesi perangkat lain yang aktif.");
      set((state) => ({
        sessions: state.sessions.map((item) =>
          targets.some((target) => target.id === item.id)
            ? { ...item, revoked: true }
            : item,
        ),
        notifications: [
          makeNotice(
            "Sesi perangkat diakhiri",
            `${targets.length} sesi di perangkat lain telah dikeluarkan demi keamanan akun.`,
            "/user/security",
            "account",
          ),
          ...state.notifications,
        ],
        logs: [
          makeLog(
            "Sesi perangkat diakhiri",
            "Keamanan akun",
            `${targets.length} sesi dikeluarkan`,
            "Pengguna",
          ),
          ...state.logs,
        ],
      }));
    },
  };
}
