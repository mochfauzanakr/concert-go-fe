"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import {
  fullDate,
  localDateInput,
  money,
  remainingSeats,
} from "@/lib/domain/model";
import type { PlatformEvent } from "@/lib/domain/types";
import { INDONESIAN_GENRES } from "@/lib/curatedConcerts";
import {
  Badge,
  Button,
  Heading,
  Loading,
  Message,
  Modal,
  inputClass,
  useFeedback,
} from "@/components/ui/PlatformUI";

export function AdminConcertsView() {
  const ready = usePlatformReady();
  const store = usePlatformStore();
  const fb = useFeedback();

  const [editing, setEditing] = useState<PlatformEvent | null>(null);
  const [editDate, setEditDate] = useState("");
  const [editVenue, setEditVenue] = useState("");

  const [cancelling, setCancelling] = useState<PlatformEvent | null>(null);
  const [cancelReason, setCancelReason] = useState("");

  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [genre, setGenre] = useState<string>(INDONESIAN_GENRES[0]);
  const [city, setCity] = useState("Jakarta");
  const [venue, setVenue] = useState("");
  const [eventDate, setEventDate] = useState("2027-02-20T19:30");
  const [capacity, setCapacity] = useState("350");
  const [priceFrom, setPriceFrom] = useState("400000");

  if (!ready) return <Loading />;

  function openEdit(ev: PlatformEvent) {
    setEditing(ev);
    setEditDate(localDateInput(ev.eventDate));
    setEditVenue(ev.venue);
  }

  return (
    <div className="space-y-6">
      <Heading
        eyebrow="Manajemen Acara"
        title="Daftar Konser"
        description="Kelola jadwal, lokasi venue, kuota tersisa, serta penerbitan konser baru di katalog Concert-Go."
        action={
          <Button onClick={() => setCreating(true)}>
            <Plus size={15} /> Tambah Konser Baru
          </Button>
        }
      />

      <Message feedback={fb.feedback} onClose={fb.clear} />

      <div className="overflow-x-auto rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] shadow-xs">
        <table className="demo-table">
          <thead>
            <tr>
              <th>Konser &amp; Artis</th>
              <th>Jadwal &amp; Venue</th>
              <th>Genre</th>
              <th>Sisa Kursi</th>
              <th>Status</th>
              <th>Tindakan</th>
            </tr>
          </thead>
          <tbody>
            {store.events.map((ev) => {
              const seats = remainingSeats(ev, store.orders);
              const tone =
                ev.status === "published"
                  ? "success"
                  : ev.status === "pending"
                    ? "warn"
                    : "danger";
              return (
                <tr key={ev.id}>
                  <td>
                    <strong className="block font-serif text-sm text-[var(--brown-espresso)]">
                      {ev.title}
                    </strong>
                    <span className="text-xs text-[var(--brown-mocha)]">
                      {ev.artist} · Mulai {money(ev.priceFrom)}
                    </span>
                  </td>
                  <td className="text-xs text-[var(--brown-cocoa)]">
                    <strong className="block">{fullDate(ev.eventDate)}</strong>
                    <span>
                      {ev.venue}, {ev.city}
                    </span>
                  </td>
                  <td>
                    <Badge tone="info">{ev.genre}</Badge>
                  </td>
                  <td className="font-mono text-xs font-bold">
                    {seats} / {ev.capacity}
                  </td>
                  <td>
                    <Badge tone={tone}>{ev.status}</Badge>
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        tone="secondary"
                        className="!min-h-8 !px-3 !text-xs"
                        onClick={() => openEdit(ev)}
                      >
                        Ubah Jadwal
                      </Button>
                      {ev.status === "published" && (
                        <Button
                          tone="danger"
                          className="!min-h-8 !px-3 !text-xs"
                          onClick={() => {
                            setCancelling(ev);
                            setCancelReason("");
                          }}
                        >
                          Batalkan
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Create Modal */}
      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="Terbitkan Konser Baru"
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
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
                priceFrom: Number(priceFrom) || 350000,
                blurb: `Pertunjukan langsung ${artist} di ${venue}, ${city}.`,
                promoter: "Concert-Go Curation",
                publishDirectly: true,
              });
              setCreating(false);
              setTitle("");
              setArtist("");
              setVenue("");
              fb.ok("Konser baru berhasil diterbitkan ke katalog publik.");
            } catch (err) {
              fb.fail(err);
            }
          }}
        >
          <label className="block space-y-1 text-xs font-bold">
            <span>Judul Konser</span>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputClass}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1 text-xs font-bold">
              <span>Artis</span>
              <input
                required
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block space-y-1 text-xs font-bold">
              <span>Genre</span>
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
            <label className="block space-y-1 text-xs font-bold">
              <span>Venue</span>
              <input
                required
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block space-y-1 text-xs font-bold">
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
            <label className="block space-y-1 text-xs font-bold">
              <span>Tanggal &amp; Jam</span>
              <input
                type="datetime-local"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block space-y-1 text-xs font-bold">
              <span>Kapasitas</span>
              <input
                type="number"
                min={50}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className={inputClass}
              />
            </label>
            <label className="block space-y-1 text-xs font-bold">
              <span>Harga Mulai</span>
              <input
                type="number"
                min={50000}
                value={priceFrom}
                onChange={(e) => setPriceFrom(e.target.value)}
                className={inputClass}
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button tone="secondary" onClick={() => setCreating(false)}>
              Batal
            </Button>
            <Button type="submit">Terbitkan Konser</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={`Ubah Jadwal: ${editing?.title || ""}`}
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!editing) return;
            fb.clear();
            try {
              store.updateEvent(editing.id, editDate, editVenue);
              setEditing(null);
              fb.ok("Jadwal dan lokasi konser berhasil diperbarui.");
            } catch (err) {
              fb.fail(err);
            }
          }}
        >
          <label className="block space-y-1 text-xs font-bold">
            <span>Tanggal &amp; Jam Baru</span>
            <input
              type="datetime-local"
              required
              value={editDate}
              onChange={(e) => setEditDate(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block space-y-1 text-xs font-bold">
            <span>Lokasi Venue Baru</span>
            <input
              required
              value={editVenue}
              onChange={(e) => setEditVenue(e.target.value)}
              className={inputClass}
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button tone="secondary" onClick={() => setEditing(null)}>
              Batal
            </Button>
            <Button type="submit">Simpan Perubahan</Button>
          </div>
        </form>
      </Modal>

      {/* Cancel Modal */}
      <Modal
        open={Boolean(cancelling)}
        onClose={() => setCancelling(null)}
        title={`Batalkan Konser: ${cancelling?.title || ""}`}
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!cancelling) return;
            fb.clear();
            try {
              store.cancelEvent(cancelling.id, cancelReason);
              setCancelling(null);
              fb.ok("Konser dibatalkan dan notifikasi dikirim ke pembeli.");
            } catch (err) {
              fb.fail(err);
            }
          }}
        >
          <label className="block space-y-1 text-xs font-bold">
            <span>Alasan Pembatalan (min. 10 karakter)</span>
            <textarea
              required
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Tuliskan alasan resmi pembatalan konser..."
              className={inputClass}
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button tone="secondary" onClick={() => setCancelling(null)}>
              Tutup
            </Button>
            <Button type="submit" tone="danger">
              Konfirmasi Pembatalan
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
