"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import { dateTime } from "@/lib/domain/model";
import {
  Empty,
  Heading,
  Loading,
  inputClass,
} from "@/components/ui/PlatformUI";

export function AdminActivityView() {
  const ready = usePlatformReady();
  const store = usePlatformStore();
  const [q, setQ] = useState("");

  if (!ready) return <Loading />;

  const logs = store.logs.filter((item) =>
    `${item.actor} ${item.action} ${item.target} ${item.detail}`
      .toLowerCase()
      .includes(q.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <Heading
        eyebrow="Audit & Jejak Sistem"
        title="Log Aktivitas"
        description="Seluruh perubahan akun, persetujuan konser, transaksi tiket, dan pemindaian gerbang tercatat secara kronologis."
      />

      <label className="relative block max-w-md">
        <span className="sr-only">Cari aktivitas</span>
        <Search
          size={15}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--brown-mocha)]"
        />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cari aksi, pelaku, atau target..."
          className={`${inputClass} !pl-10`}
        />
      </label>

      {logs.length === 0 ? (
        <Empty
          title="Tidak ada log yang cocok"
          description="Ubah kata kunci pencarian Anda."
        />
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] shadow-xs">
          <table className="demo-table">
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Pelaku</th>
                <th>Aksi</th>
                <th>Target</th>
                <th>Rincian</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((item) => (
                <tr key={item.id}>
                  <td className="font-mono text-xs text-[var(--brown-mocha)]">
                    {dateTime(item.createdAt)}
                  </td>
                  <td className="font-semibold text-xs">{item.actor}</td>
                  <td className="font-bold text-xs text-[var(--brown-espresso)]">
                    {item.action}
                  </td>
                  <td className="font-mono text-xs text-[var(--accent-terracotta)]">
                    {item.target}
                  </td>
                  <td className="text-xs text-[var(--brown-cocoa)]">
                    {item.detail}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
