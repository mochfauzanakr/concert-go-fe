"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Calendar,
  CreditCard,
  Landmark,
  MapPin,
  QrCode,
  ShieldCheck,
  Sparkles,
  Tag,
} from "lucide-react";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import {
  calculateOrderPricing,
  eventById,
  fullDate,
  money,
  remainingSeats,
} from "@/lib/domain/model";
import { useSessionState } from "@/lib/session-state";
import {
  ActionLink,
  Button,
  Empty,
  EventImage,
  Loading,
  Message,
  UserShell,
  inputClass,
  useFeedback,
} from "@/components/ui/PlatformUI";
import { EditorialPageHero } from "@/components/ui/EditorialPageHero";

const PAYMENT_METHODS = [
  {
    id: "QRIS",
    label: "QRIS Instan",
    desc: "Scan langsung via e-wallet / m-banking",
    icon: QrCode,
  },
  {
    id: "BCA Virtual Account",
    label: "Virtual Account",
    desc: "BCA, Mandiri, BNI, BRI otomatis",
    icon: Landmark,
  },
  {
    id: "Kartu Kredit",
    label: "Kartu Kredit",
    desc: "Visa & Mastercard terenkripsi",
    icon: CreditCard,
  },
];

export function CheckoutView() {
  const ready = usePlatformReady();
  const store = usePlatformStore();
  const sessionUser = useSessionState((s) => s.user);
  const router = useRouter();
  const params = useSearchParams();
  const fb = useFeedback();

  const eventId = params.get("event") || store.events[0]?.id || "";
  const event = eventById(store.events, eventId);
  const requestedTier = params.get("tier") || "";
  const requestedQty = Number(params.get("qty") || 1);

  const [tier, setTier] = useState(
    requestedTier || event?.ticketTiers[0]?.name || "",
  );
  const [qty, setQty] = useState(
    Number.isFinite(requestedQty)
      ? Math.min(4, Math.max(1, requestedQty))
      : 1,
  );
  const [name, setName] = useState("Nadia Kusuma");
  const [email, setEmail] = useState("nadia@concertgo.id");
  const [method, setMethod] = useState("QRIS");
  const [promoInput, setPromoInput] = useState("");
  const [promoApplied, setPromoApplied] = useState(false);

  useEffect(() => {
    if (sessionUser) {
      setName(sessionUser.name);
      setEmail(sessionUser.email);
    }
  }, [sessionUser]);

  if (!ready) {
    return (
      <UserShell>
        <Loading />
      </UserShell>
    );
  }

  if (!event) {
    return (
      <UserShell>
        <Empty
          title="Acara belum dipilih"
          description="Pilih konser terlebih dahulu dari katalog sebelum melanjutkan checkout."
          action={<ActionLink href="/user/events">Buka Katalog Konser</ActionLink>}
        />
      </UserShell>
    );
  }

  const chosenTier =
    event.ticketTiers.find((t) => t.name === tier) || event.ticketTiers[0];
  const seats = remainingSeats(event, store.orders, chosenTier?.name);
  const pricing = calculateOrderPricing(
    chosenTier?.price || 0,
    qty,
    promoApplied ? "COKLAT10" : undefined,
  );

  function applyPromo(codeOverride?: string) {
    const code = (codeOverride ?? promoInput).trim().toUpperCase();
    if (code === "COKLAT10") {
      setPromoApplied(true);
      setPromoInput("COKLAT10");
      fb.ok("Kode promo COKLAT10 aktif — potongan 10% diterapkan.");
    } else {
      setPromoApplied(false);
      fb.fail(
        new Error(
          "Kode promo tidak dikenali. Gunakan COKLAT10 untuk diskon 10%.",
        ),
      );
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    fb.clear();
    try {
      const orderId = store.createOrder({
        eventId: event!.id,
        tier: chosenTier.name,
        qty,
        name,
        email,
        method,
        promoCode: promoApplied ? "COKLAT10" : undefined,
      });
      router.push(`/user/orders/${orderId}`);
    } catch (error) {
      fb.fail(error);
    }
  }

  return (
    <UserShell>
      <EditorialPageHero
        eyebrow="Checkout Transparan"
        title="Selesaikan Pemesanan Tiket"
        description={`Reservasi kursi untuk ${event.title} ditahan otomatis selama 30 menit setelah pesanan dibuat.`}
        back={{
          href: `/user/events/${event.id}`,
          label: "Kembali ke Detail Konser",
        }}
      >
        <ol className="grid gap-2.5 border-t border-[#FAF6F0]/15 pt-4 text-xs sm:grid-cols-3">
          <li className="flex items-center gap-2.5 rounded-xl bg-[#FAF6F0]/10 px-3.5 py-2.5 text-[#FAF6F0]">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#D4A977] font-mono text-[11px] font-bold text-[#2A1C14]">
              1
            </span>
            <span>Pilih Zona &amp; Jumlah Tiket</span>
          </li>
          <li className="flex items-center gap-2.5 rounded-xl border border-[#D4A977]/45 bg-[#D4A977]/20 px-3.5 py-2.5 font-semibold text-[#FAF6F0]">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FAF6F0] font-mono text-[11px] font-bold text-[#2A1C14]">
              2
            </span>
            <span>Isi Data &amp; Metode Bayar</span>
          </li>
          <li className="flex items-center gap-2.5 rounded-xl bg-[#FAF6F0]/[0.06] px-3.5 py-2.5 text-[#FAF6F0]/75">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#FAF6F0]/30 font-mono text-[11px] font-bold">
              3
            </span>
            <span>Konfirmasi &amp; E-Ticket QR Terbit</span>
          </li>
        </ol>
      </EditorialPageHero>

      <Message feedback={fb.feedback} onClose={fb.clear} />

      <form onSubmit={submit} className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-xs sm:p-7 lg:col-span-7">
          <div className="space-y-4">
            <h2 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
              1. Kategori &amp; Jumlah Tiket
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
                <span>Kategori Tiket</span>
                <select
                  aria-label="Kategori tiket"
                  value={chosenTier?.name || ""}
                  onChange={(e) => setTier(e.target.value)}
                  className={inputClass}
                >
                  {event.ticketTiers.map((item) => (
                    <option key={item.name} value={item.name}>
                      {item.name} — {money(item.price)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
                <span>Jumlah Tiket (Sisa {seats})</span>
                <input
                  type="number"
                  min={1}
                  max={Math.min(4, Math.max(1, seats))}
                  value={qty}
                  onChange={(e) =>
                    setQty(Math.min(4, Math.max(1, Number(e.target.value) || 1)))
                  }
                  className={inputClass}
                />
              </label>
            </div>
          </div>

          <div className="space-y-4 border-t border-[var(--border-subtle)] pt-5">
            <h2 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
              2. Data Pemegang Tiket
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
                <span>Nama Lengkap (sesuai identitas)</span>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
                <span>Email Pengiriman E-Ticket</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                />
              </label>
            </div>
          </div>

          <div className="space-y-4 border-t border-[var(--border-subtle)] pt-5">
            <h2 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
              3. Metode Pembayaran &amp; Kode Promo
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {PAYMENT_METHODS.map((m) => {
                const Icon = m.icon;
                const active = method === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMethod(m.id)}
                    className={`cursor-pointer rounded-2xl border p-3.5 text-left transition ${
                      active
                        ? "border-[var(--brown-espresso)] bg-[var(--bg-cream-secondary)] text-[var(--brown-espresso)] shadow-xs"
                        : "border-[var(--border-subtle)] bg-[var(--bg-cream-primary)] text-[var(--brown-cocoa)] hover:border-[var(--accent-caramel)]"
                    }`}
                  >
                    <Icon
                      size={18}
                      className={
                        active
                          ? "text-[var(--accent-terracotta)]"
                          : "text-[var(--brown-mocha)]"
                      }
                    />
                    <strong className="mt-2 block text-xs font-bold">
                      {m.label}
                    </strong>
                    <span className="mt-0.5 block text-[11px] leading-snug text-[var(--brown-mocha)]">
                      {m.desc}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-2 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-cream-secondary)]/65 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-[var(--brown-espresso)]">
                  <Tag size={14} className="text-[var(--accent-caramel)]" />
                  Kode Promo
                </span>
                {!promoApplied && (
                  <button
                    type="button"
                    onClick={() => applyPromo("COKLAT10")}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--brown-espresso)] px-3 py-1 font-mono text-[11px] font-bold text-[var(--accent-gold)] transition hover:bg-[var(--brown-cocoa)]"
                  >
                    <Sparkles size={11} /> Pakai COKLAT10 (-10%)
                  </button>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="Masukkan kode promo (COKLAT10)"
                  className={`${inputClass} !bg-[var(--bg-cream-card)] font-mono uppercase`}
                />
                <Button tone="secondary" onClick={() => applyPromo()}>
                  {promoApplied ? "Aktif ✓" : "Terapkan"}
                </Button>
              </div>
            </div>
          </div>
        </div>

        <aside className="lg:col-span-5">
          <div className="sticky top-24 space-y-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-md">
            <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-secondary)]">
              <div className="relative h-36 overflow-hidden bg-[var(--brown-espresso)]">
                <EventImage
                  src={event.image}
                  alt={event.title}
                  style={{ objectPosition: event.imagePos || "center center" }}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#2A1C14]/85 via-[#2A1C14]/20 to-transparent" />
                <div className="absolute bottom-3 left-3.5 right-3.5 text-[#FAF6F0]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#D4A977]">
                    {event.genre}
                  </span>
                  <h2 className="font-serif text-lg font-bold leading-snug">
                    {event.title}
                  </h2>
                </div>
              </div>
              <div className="space-y-1 px-4 py-3 text-xs text-[var(--brown-cocoa)]">
                <p className="flex items-center gap-2">
                  <Calendar size={13} className="text-[var(--accent-caramel)]" />
                  {fullDate(event.eventDate)} · {event.time}
                </p>
                <p className="flex items-center gap-2">
                  <MapPin size={13} className="text-[var(--accent-caramel)]" />
                  {event.venue}, {event.city}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 border-y border-dashed border-[var(--border-strong)] py-4 text-sm">
              <div className="flex justify-between text-[var(--brown-cocoa)]">
                <span>
                  {chosenTier?.name} ({qty}x)
                </span>
                <span className="font-mono font-semibold">
                  {money(pricing.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[var(--brown-cocoa)]">
                <span>Biaya Layanan (5%)</span>
                <span className="font-mono">{money(pricing.fee)}</span>
              </div>
              {pricing.discount > 0 && (
                <div className="flex justify-between font-semibold text-[var(--status-sage)]">
                  <span>Diskon COKLAT10 (10%)</span>
                  <span className="font-mono">-{money(pricing.discount)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 text-base font-bold text-[var(--brown-espresso)]">
                <span>Total Pembayaran</span>
                <span className="font-mono">{money(pricing.total)}</span>
              </div>
            </div>

            <Button type="submit" className="w-full">
              Buat Pesanan &amp; Lanjut Bayar →
            </Button>

            <p className="flex items-center justify-center gap-1.5 text-center text-xs text-[var(--brown-mocha)]">
              <ShieldCheck size={14} className="text-[var(--status-sage)]" />
              Harga final transparan tanpa biaya tambahan tersembunyi.
            </p>
          </div>
        </aside>
      </form>
    </UserShell>
  );
}
