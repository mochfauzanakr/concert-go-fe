"use client";

import Link from "next/link";
import { KeyRound, Laptop, ShieldAlert, ShieldCheck, Smartphone } from "lucide-react";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import { dateTime } from "@/lib/domain/model";
import {
  Badge,
  Button,
  Loading,
  Message,
  UserShell,
  useFeedback,
} from "@/components/ui/PlatformUI";
import { EditorialPageHero } from "@/components/ui/EditorialPageHero";

export function SecurityView() {
  const ready = usePlatformReady();
  const store = usePlatformStore();
  const fb = useFeedback();

  if (!ready) {
    return (
      <UserShell>
        <Loading />
      </UserShell>
    );
  }

  const activeCount = store.sessions.filter((s) => !s.revoked).length;
  const activeOther = store.sessions.filter(
    (s) => !s.current && !s.revoked,
  ).length;
  const revokedCount = store.sessions.filter((s) => s.revoked).length;

  function revoke(id?: string) {
    fb.clear();
    try {
      store.revokeSession(id);
      fb.ok(
        id
          ? "Sesi perangkat berhasil dikeluarkan."
          : "Seluruh sesi di perangkat lain telah dikeluarkan.",
      );
    } catch (error) {
      fb.fail(error);
    }
  }

  return (
    <UserShell>
      <EditorialPageHero
        eyebrow="Perlindungan Akun"
        title="Keamanan & Sesi Perangkat"
        description="Pantau seluruh perangkat yang terhubung ke akun Concert-Go Anda dan hentikan akses yang tidak dikenal kapan saja."
        action={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/user/settings"
              className="cg-btn cg-btn-sm border border-[#D4A977]/35 bg-[#FAF6F0]/10 text-[#FAF6F0] hover:bg-[#FAF6F0]/20"
            >
              <KeyRound size={14} /> Ubah Kata Sandi
            </Link>
            {activeOther > 0 && (
              <Button tone="caramel" onClick={() => revoke()}>
                Keluar Semua Perangkat Lain ({activeOther})
              </Button>
            )}
          </div>
        }
        stats={[
          {
            label: "Perangkat Aktif",
            value: `${activeCount} Sesi`,
            hint: "Termasuk perangkat yang sedang Anda gunakan",
          },
          {
            label: "Perangkat Lain",
            value: `${activeOther} Sesi`,
            hint:
              activeOther > 0
                ? "Dapat dikeluarkan kapan saja"
                : "Tidak ada sesi perangkat lain",
          },
          {
            label: "Riwayat Diakhiri",
            value: `${revokedCount} Sesi`,
            hint: "Akses perangkat yang telah dicabut",
          },
        ]}
      />

      <Message feedback={fb.feedback} onClose={fb.clear} />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="rounded-3xl border border-[rgba(184,122,75,0.28)] bg-[var(--bg-cream-secondary)]/80 p-5 text-xs text-[var(--brown-cocoa)]">
            <p className="flex items-center gap-2 font-bold text-[var(--brown-espresso)]">
              <ShieldAlert
                size={15}
                className="text-[var(--accent-terracotta)]"
              />
              Tips Keamanan Sesi
            </p>
            <p className="mt-2 leading-relaxed">
              Jika Anda melihat lokasi atau perangkat yang tidak dikenal, segera
              keluarkan sesi tersebut lalu ganti kata sandi melalui menu
              Pengaturan &amp; Sandi.
            </p>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-8">
          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-xs">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
              <h2 className="font-serif text-2xl font-bold text-[var(--brown-espresso)]">
                Perangkat Terhubung
              </h2>
            </div>

            <div className="space-y-3.5">
              {store.sessions.map((session) => {
                const isMobile = /iphone|android/i.test(session.device);
                const Icon = isMobile ? Smartphone : Laptop;
                return (
                  <article
                    key={session.id}
                    className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 transition ${
                      session.current
                        ? "border-[var(--accent-caramel)] bg-[var(--bg-cream-secondary)]/75"
                        : session.revoked
                          ? "border-[var(--border-subtle)] bg-[var(--bg-cream-primary)] opacity-70"
                          : "border-[var(--border-subtle)] bg-[var(--bg-cream-primary)] hover:border-[var(--accent-caramel)]"
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <span
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                          session.current
                            ? "bg-[var(--brown-espresso)] text-[var(--accent-gold)]"
                            : "bg-[var(--bg-cream-secondary)] text-[var(--brown-espresso)]"
                        }`}
                      >
                        <Icon size={20} />
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-serif text-lg font-bold text-[var(--brown-espresso)]">
                            {session.device}
                          </h3>
                          {session.current && (
                            <Badge tone="success">Perangkat Ini</Badge>
                          )}
                          {session.revoked && (
                            <Badge tone="neutral">Diakhiri</Badge>
                          )}
                        </div>
                        <p className="text-xs text-[var(--brown-mocha)]">
                          {session.location} · Aktif terakhir{" "}
                          {dateTime(session.lastActive)}
                        </p>
                      </div>
                    </div>

                    {!session.current && !session.revoked && (
                      <Button tone="danger" onClick={() => revoke(session.id)}>
                        Keluarkan Perangkat
                      </Button>
                    )}
                    {session.current && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--status-sage)]">
                        <ShieldCheck size={15} /> Sesi Aktif Terverifikasi
                      </span>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </UserShell>
  );
}
