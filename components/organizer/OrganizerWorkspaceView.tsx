"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Calendar, LogOut, MapPin, Plus, UserPlus } from "lucide-react";
import { LogoutConfirmModal } from "@/components/auth/LogoutConfirmModal";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import { fullDate, money, orderStatus } from "@/lib/domain/model";
import { INDONESIAN_GENRES } from "@/lib/curatedConcerts";
import { useSessionState } from "@/lib/session-state";
import { clearSessionProfile } from "@/lib/session";
import { authService } from "@/services/auth.service";
import {
  Badge,
  Button,
  Heading,
  Loading,
  Message,
  Modal,
  StatCard,
  inputClass,
  useFeedback,
} from "@/components/ui/PlatformUI";
import SiteFooter from "@/components/SiteFooter";

export function OrganizerWorkspaceView() {
  const ready = usePlatformReady();
  const store = usePlatformStore();
  const router = useRouter();
  const user = useSessionState((s) => s.user);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleConfirmLogout() {
    setLoggingOut(true);
    await authService.logout().catch(() => {});
    clearSessionProfile();
    setLoggingOut(false);
    setLogoutModalOpen(false);
    router.push("/?auth=login");
  }
  const fb = useFeedback();

  const [openCreate, setOpenCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [genre, setGenre] = useState<string>(INDONESIAN_GENRES[0]);
  const [city, setCity] = useState("Jakarta");
  const [venue, setVenue] = useState("");
  const [eventDate, setEventDate] = useState("2027-02-14T19:30");
  const [capacity, setCapacity] = useState("400");
  const [priceFrom, setPriceFrom] = useState("350000");
  const [blurb, setBlurb] = useState("");

  function submitEvent(e: React.FormEvent) {
    e.preventDefault();
    fb.clear();
    try {
      store.createEvent({
        title,
        artist,
        genre,
        city,
        venue,
        address: `${venue}, ${city}`,
        eventDate,
        capacity: Number(capacity) || 300,
        priceFrom: Number(priceFrom) || 300000,
        blurb,
        promoter: user?.name || "Partner Organizer",
        publishDirectly: false,
      });
      setOpenCreate(false);
      setTitle("");
      setArtist("");
      setVenue("");
      setBlurb("");
      fb.ok(
        "Pengajuan konser berhasil dikirim! Menunggu persetujuan tim Admin Concert-Go.",
      );
    } catch (error) {
      fb.fail(error);
    }
  }

  const publishedCount = store.events.filter(
    (e) => e.status === "published",
  ).length;
  const pendingCount = store.events.filter((e) => e.status === "pending").length;
  const paidOrders = store.orders.filter((o) => orderStatus(o) === "paid");
  const ticketsSold = paidOrders.reduce((sum, o) => sum + o.qty, 0);
  const revenue = paidOrders.reduce((sum, o) => sum + o.total, 0);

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
              <small>Organizer Workspace</small>
            </span>
          </Link>

          <div className="flex items-center gap-2.5">
            <Link
              href="/invite-user"
              className="cg-btn cg-btn-ghost cg-btn-sm"
            >
              <UserPlus size={15} /> Undang Staff
            </Link>
            <Link
              href="/user/profile"
              className="cg-btn cg-btn-secondary cg-btn-sm"
            >
              {user?.name || "Organizer"}
            </Link>
            <button
              type="button"
              onClick={() => setLogoutModalOpen(true)}
              className="cg-btn cg-btn-primary cg-btn-sm"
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
              eyebrow="Portal Promotor & Penyelenggara"
              title="Workspace Organizer"
              description="Ajukan jadwal pertunjukan baru, pantau status kurasi Admin, dan kelola performa penjualan tiket acara Anda."
              action={
                <Button onClick={() => setOpenCreate(true)}>
                  <Plus size={16} /> Ajukan Konser Baru
                </Button>
              }
            />

            <Message feedback={fb.feedback} onClose={fb.clear} />

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Konser Tayang" value={publishedCount} accent />
              <StatCard label="Menunggu Persetujuan" value={pendingCount} />
              <StatCard label="Tiket Terjual" value={ticketsSold} />
              <StatCard label="Pendapatan Kotor" value={money(revenue)} />
            </div>

            <section className="space-y-4">
              <h2 className="font-serif text-2xl font-bold text-[var(--brown-espresso)]">
                Daftar Konser &amp; Pengajuan
              </h2>

              <div className="grid gap-4 md:grid-cols-2">
                {store.events.map((ev) => {
                  const statusTone =
                    ev.status === "published"
                      ? "success"
                      : ev.status === "pending"
                        ? "warn"
                        : "danger";
                  const statusLabel =
                    ev.status === "published"
                      ? "Tayang"
                      : ev.status === "pending"
                        ? "Menunggu Persetujuan"
                        : ev.status === "rejected"
                          ? "Ditolak"
                          : "Dibatalkan";
                  return (
                    <article
                      key={ev.id}
                      className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-5 shadow-xs space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="font-mono text-[11px] font-semibold uppercase text-[var(--accent-terracotta)]">
                            {ev.genre}
                          </span>
                          <h3 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
                            {ev.title}
                          </h3>
                          <p className="text-xs text-[var(--brown-mocha)]">
                            {ev.artist}
                          </p>
                        </div>
                        <Badge tone={statusTone}>{statusLabel}</Badge>
                      </div>

                      <div className="flex flex-wrap gap-4 text-xs text-[var(--brown-cocoa)]">
                        <span className="flex items-center gap-1.5">
                          <Calendar
                            size={13}
                            className="text-[var(--accent-caramel)]"
                          />
                          {fullDate(ev.eventDate)} · {ev.time}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <MapPin
                            size={13}
                            className="text-[var(--accent-caramel)]"
                          />
                          {ev.venue}, {ev.city}
                        </span>
                      </div>

                      {ev.reason && (
                        <p className="rounded-xl bg-[var(--status-low-bg)] px-3 py-2 text-xs text-[var(--accent-terracotta)]">
                          Catatan: {ev.reason}
                        </p>
                      )}

                      <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs">
                        <span className="text-[var(--brown-mocha)]">
                          Kapasitas <strong>{ev.capacity}</strong> · Mulai{" "}
                          <strong className="font-mono text-[var(--brown-espresso)]">
                            {money(ev.priceFrom)}
                          </strong>
                        </span>
                        <Link
                          href={`/events/${ev.id}`}
                          className="font-bold text-[var(--accent-terracotta)] hover:underline"
                        >
                          Pratinjau →
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </main>

      <Modal
        open={openCreate}
        onClose={() => setOpenCreate(false)}
        title="Ajukan Konser Baru"
      >
        <form onSubmit={submitEvent} className="space-y-4">
          <label className="block space-y-1 text-xs font-bold text-[var(--brown-cocoa)]">
            <span>Judul Pertunjukan</span>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Malam Akustik Tulus di Yogyakarta"
              className={inputClass}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1 text-xs font-bold text-[var(--brown-cocoa)]">
              <span>Artis / Penampil Utama</span>
              <input
                required
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                placeholder="Nama musisi"
                className={inputClass}
              />
            </label>
            <label className="block space-y-1 text-xs font-bold text-[var(--brown-cocoa)]">
              <span>Genre Musik</span>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className={inputClass}
              >
                {INDONESIAN_GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1 text-xs font-bold text-[var(--brown-cocoa)]">
              <span>Nama Venue</span>
              <input
                required
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                placeholder="Contoh: Teater Salihara"
                className={inputClass}
              />
            </label>
            <label className="block space-y-1 text-xs font-bold text-[var(--brown-cocoa)]">
              <span>Kota</span>
              <input
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className={inputClass}
              />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block space-y-1 text-xs font-bold text-[var(--brown-cocoa)]">
              <span>Tanggal &amp; Jam</span>
              <input
                type="datetime-local"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block space-y-1 text-xs font-bold text-[var(--brown-cocoa)]">
              <span>Kapasitas Kursi</span>
              <input
                type="number"
                min={50}
                required
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block space-y-1 text-xs font-bold text-[var(--brown-cocoa)]">
              <span>Harga Mulai (IDR)</span>
              <input
                type="number"
                min={50000}
                step={10000}
                required
                value={priceFrom}
                onChange={(e) => setPriceFrom(e.target.value)}
                className={inputClass}
              />
            </label>
          </div>
          <label className="block space-y-1 text-xs font-bold text-[var(--brown-cocoa)]">
            <span>Sinopsis Singkat</span>
            <textarea
              rows={3}
              value={blurb}
              onChange={(e) => setBlurb(e.target.value)}
              placeholder="Ceritakan atmosfer dan konsep pertunjukan..."
              className={inputClass}
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button tone="secondary" onClick={() => setOpenCreate(false)}>
              Batal
            </Button>
            <Button type="submit">Kirim Pengajuan ke Admin</Button>
          </div>
        </form>
      </Modal>

      <SiteFooter />

      <LogoutConfirmModal
        open={logoutModalOpen}
        busy={loggingOut}
        userName={user?.name}
        userEmail={user?.email}
        onCancel={() => setLogoutModalOpen(false)}
        onConfirm={() => void handleConfirmLogout()}
      />
    </div>
  );
}
