"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import { fullDate, money } from "@/lib/domain/model";
import type { PlatformEvent } from "@/lib/domain/types";
import {
  Badge,
  Button,
  Empty,
  Heading,
  Loading,
  Message,
  Modal,
  inputClass,
  useFeedback,
} from "@/components/ui/PlatformUI";

export function AdminApprovalView() {
  const ready = usePlatformReady();
  const store = usePlatformStore();
  const fb = useFeedback();
  const [rejecting, setRejecting] = useState<PlatformEvent | null>(null);
  const [reason, setReason] = useState("");

  if (!ready) return <Loading />;

  const pending = store.events.filter((e) => e.status === "pending");
  const processed = store.events.filter(
    (e) => e.status === "rejected" || e.status === "published",
  );

  function approve(ev: PlatformEvent) {
    fb.clear();
    try {
      store.decideEvent(ev.id, true, "");
      fb.ok(`"${ev.title}" disetujui dan langsung tayang di katalog publik.`);
    } catch (err) {
      fb.fail(err);
    }
  }

  return (
    <div className="space-y-8">
      <Heading
        eyebrow="Kurasi Promotor"
        title="Persetujuan Acara"
        description="Tinjau pengajuan konser baru dari promotor sebelum ditayangkan pada katalog publik Concert-Go."
      />

      <Message feedback={fb.feedback} onClose={fb.clear} />

      <section className="space-y-4">
        <h2 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
          Menunggu Tinjauan ({pending.length})
        </h2>
        {pending.length === 0 ? (
          <Empty
            title="Semua pengajuan sudah ditinjau"
            description="Belum ada pengajuan konser baru dari promotor yang menunggu persetujuan."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {pending.map((ev) => (
              <article
                key={ev.id}
                className="flex flex-col justify-between gap-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-xs"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="warn">Menunggu Review</Badge>
                    <span className="font-mono text-xs text-[var(--brown-mocha)]">
                      {ev.genre}
                    </span>
                  </div>
                  <h3 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
                    {ev.title}
                  </h3>
                  <p className="text-xs text-[var(--brown-cocoa)]">
                    Promotor: <strong>{ev.promoter}</strong> · {ev.venue},{" "}
                    {ev.city}
                  </p>
                  <p className="text-xs text-[var(--brown-mocha)]">
                    {fullDate(ev.eventDate)} · Kapasitas {ev.capacity} · Mulai{" "}
                    <strong className="font-mono">{money(ev.priceFrom)}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-[var(--border-subtle)] pt-4">
                  <Button onClick={() => approve(ev)}>
                    <Check size={15} /> Setujui &amp; Tayangkan
                  </Button>
                  <Button
                    tone="danger"
                    onClick={() => {
                      setRejecting(ev);
                      setReason("");
                    }}
                  >
                    <X size={15} /> Tolak
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
          Riwayat Keputusan ({processed.length})
        </h2>
        <div className="overflow-x-auto rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)]">
          <table className="demo-table">
            <thead>
              <tr>
                <th>Acara</th>
                <th>Promotor</th>
                <th>Status</th>
                <th>Catatan</th>
              </tr>
            </thead>
            <tbody>
              {processed.map((ev) => (
                <tr key={ev.id}>
                  <td className="font-serif font-bold">{ev.title}</td>
                  <td>{ev.promoter}</td>
                  <td>
                    <Badge
                      tone={ev.status === "published" ? "success" : "danger"}
                    >
                      {ev.status === "published" ? "Disetujui" : "Ditolak"}
                    </Badge>
                  </td>
                  <td className="text-xs text-[var(--brown-mocha)]">
                    {ev.reason || "Aktif di katalog"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        open={Boolean(rejecting)}
        onClose={() => setRejecting(null)}
        title={`Tolak Pengajuan: ${rejecting?.title || ""}`}
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!rejecting) return;
            fb.clear();
            try {
              store.decideEvent(rejecting.id, false, reason);
              setRejecting(null);
              fb.ok("Pengajuan konser ditolak beserta catatan peninjauan.");
            } catch (err) {
              fb.fail(err);
            }
          }}
        >
          <label className="block space-y-1.5 text-xs font-bold">
            <span>Alasan Penolakan (min. 10 karakter)</span>
            <textarea
              required
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Contoh: Dokumen izin venue dan kapasitas belum lengkap."
              className={inputClass}
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button tone="secondary" onClick={() => setRejecting(null)}>
              Batal
            </Button>
            <Button type="submit" tone="danger">
              Konfirmasi Penolakan
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
