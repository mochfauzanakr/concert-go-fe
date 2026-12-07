"use client";

import { useState } from "react";
import {
  Button,
  Heading,
  Message,
  inputClass,
  useFeedback,
} from "@/components/ui/PlatformUI";

export default function AdminPlatformSettingsPage() {
  const fb = useFeedback();
  const [fee, setFee] = useState("5");
  const [promoCode, setPromoCode] = useState("COKLAT10");
  const [maintenance, setMaintenance] = useState(false);
  const [autoApprove, setAutoApprove] = useState(false);

  return (
    <div className="max-w-3xl space-y-6">
      <Heading
        eyebrow="Konfigurasi Global"
        title="Pengaturan Platform"
        description="Atur persentase biaya layanan, kode promo aktif, serta kebijakan persetujuan pengajuan konser."
      />

      <Message feedback={fb.feedback} onClose={fb.clear} />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          fb.ok("Pengaturan platform Concert-Go berhasil disimpan.");
        }}
        className="space-y-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-xs"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
            <span>Biaya Layanan Platform (%)</span>
            <input
              type="number"
              min={0}
              max={20}
              value={fee}
              onChange={(e) => setFee(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
            <span>Kode Promo Aktif</span>
            <input
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value)}
              className={`${inputClass} font-mono uppercase`}
            />
          </label>
        </div>

        <label className="flex items-center justify-between gap-4 rounded-2xl bg-[var(--bg-cream-secondary)]/70 px-4 py-3.5 text-sm">
          <div>
            <strong className="block text-[var(--brown-espresso)]">
              Persetujuan Otomatis Promotor Terverifikasi
            </strong>
            <span className="text-xs text-[var(--brown-mocha)]">
              Izinkan promotor mitra menerbitkan jadwal konser tanpa antrean
              manual.
            </span>
          </div>
          <input
            type="checkbox"
            checked={autoApprove}
            onChange={(e) => setAutoApprove(e.target.checked)}
            className="h-5 w-5 accent-[var(--brown-espresso)]"
          />
        </label>

        <label className="flex items-center justify-between gap-4 rounded-2xl bg-[var(--bg-cream-secondary)]/70 px-4 py-3.5 text-sm">
          <div>
            <strong className="block text-[var(--brown-espresso)]">
              Mode Pemeliharaan (Maintenance)
            </strong>
            <span className="text-xs text-[var(--brown-mocha)]">
              Tunda sementara transaksi publik saat pembaruan sistem.
            </span>
          </div>
          <input
            type="checkbox"
            checked={maintenance}
            onChange={(e) => setMaintenance(e.target.checked)}
            className="h-5 w-5 accent-[var(--brown-espresso)]"
          />
        </label>

        <Button type="submit">Simpan Pengaturan Platform</Button>
      </form>
    </div>
  );
}
