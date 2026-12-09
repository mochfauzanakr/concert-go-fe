"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, Calendar, CheckCheck, Shield, ShoppingBag } from "lucide-react";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import { dateTime } from "@/lib/domain/model";
import {
  ActionLink,
  Badge,
  Button,
  Empty,
  Loading,
  UserShell,
} from "@/components/ui/PlatformUI";
import { EditorialPageHero } from "@/components/ui/EditorialPageHero";

type NoticeFilter = "all" | "unread" | "order" | "event" | "account";

export function NotificationsView() {
  const ready = usePlatformReady();
  const store = usePlatformStore();
  const [filter, setFilter] = useState<NoticeFilter>("all");

  if (!ready) {
    return (
      <UserShell>
        <Loading />
      </UserShell>
    );
  }

  const unread = store.notifications.filter((n) => !n.read).length;
  const orderNotices = store.notifications.filter(
    (n) => n.category === "order",
  ).length;
  const filtered = store.notifications.filter((n) => {
    if (filter === "unread") return !n.read;
    if (filter === "all") return true;
    return n.category === filter;
  });

  function iconFor(category: "order" | "event" | "account") {
    if (category === "order") return ShoppingBag;
    if (category === "event") return Calendar;
    return Shield;
  }

  function labelFor(category: "order" | "event" | "account") {
    if (category === "order") return "Pesanan & Tiket";
    if (category === "event") return "Info Konser";
    return "Akun & Keamanan";
  }

  return (
    <UserShell>
      <EditorialPageHero
        eyebrow="Pembaruan Akun"
        title="Pusat Notifikasi"
        description="Informasi status pembayaran, penerbitan E-Ticket QR, perubahan jadwal konser, serta balasan dari tim bantuan Concert-Go."
        action={
          unread > 0 ? (
            <Button tone="caramel" onClick={() => store.markRead()}>
              <CheckCheck size={15} /> Tandai Semua Dibaca ({unread})
            </Button>
          ) : (
            <Link
              href="/user/events"
              className="cg-btn cg-btn-caramel cg-btn-sm"
            >
              Jelajahi Konser
            </Link>
          )
        }
        stats={[
          {
            label: "Total Notifikasi",
            value: `${store.notifications.length} Pesan`,
            hint: "Pembaruan aktivitas terbaru akun",
          },
          {
            label: "Belum Dibaca",
            value: `${unread} Baru`,
            hint:
              unread > 0
                ? "Periksa pesan penting Anda"
                : "Semua notifikasi sudah dibaca",
          },
          {
            label: "Terkait Pesanan",
            value: `${orderNotices} Pesan`,
            hint: "Status reservasi & E-Ticket QR",
          },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-4 shadow-xs">
            <p className="px-2 pb-2 text-[10px] font-bold uppercase tracking-widest text-[var(--brown-mocha)]">
              Filter Kategori
            </p>
            <div className="space-y-1">
              {(
                [
                  ["all", "Semua Notifikasi", store.notifications.length],
                  ["unread", "Belum Dibaca", unread],
                  ["order", "Pesanan & Tiket", orderNotices],
                  [
                    "event",
                    "Info Konser",
                    store.notifications.filter((n) => n.category === "event")
                      .length,
                  ],
                  [
                    "account",
                    "Akun & Bantuan",
                    store.notifications.filter((n) => n.category === "account")
                      .length,
                  ],
                ] as [NoticeFilter, string, number][]
              ).map(([key, label, count]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    filter === key
                      ? "bg-[var(--bg-cream-secondary)] font-bold text-[var(--brown-espresso)]"
                      : "text-[var(--brown-cocoa)] hover:bg-[var(--bg-cream-primary)]"
                  }`}
                >
                  <span>{label}</span>
                  <span className="rounded-full bg-[var(--bg-cream-card)] px-2 py-0.5 font-mono text-[10px] text-[var(--brown-mocha)]">
                    {count}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-3.5 lg:col-span-8">
          {filtered.length === 0 ? (
            <Empty
              title="Belum ada notifikasi di kategori ini"
              description="Aktivitas pesanan tiket, pengingat jadwal konser, dan pembaruan keamanan Anda akan muncul di sini."
              action={
                filter !== "all" ? (
                  <Button tone="secondary" onClick={() => setFilter("all")}>
                    Tampilkan Semua Notifikasi
                  </Button>
                ) : (
                  <ActionLink href="/user/events">Jelajahi Konser</ActionLink>
                )
              }
            />
          ) : (
            filtered.map((notice) => {
              const Icon = iconFor(notice.category) || Bell;
              return (
                <article
                  key={notice.id}
                  className={`relative flex flex-wrap items-start justify-between gap-4 overflow-hidden rounded-3xl border p-5 transition ${
                    notice.read
                      ? "border-[var(--border-subtle)] bg-[var(--bg-cream-card)]"
                      : "border-[var(--accent-caramel)] bg-[var(--bg-cream-secondary)]/85 shadow-xs"
                  }`}
                >
                  {!notice.read && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-0 left-0 w-1.5 bg-[var(--accent-caramel)]"
                    />
                  )}
                  <div className="flex min-w-0 flex-1 items-start gap-3.5">
                    <span
                      className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                        notice.read
                          ? "bg-[var(--bg-cream-secondary)] text-[var(--brown-mocha)]"
                          : "bg-[var(--brown-espresso)] text-[var(--accent-gold)]"
                      }`}
                    >
                      <Icon size={17} />
                    </span>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-terracotta)]">
                          {labelFor(notice.category)}
                        </span>
                        {!notice.read && <Badge tone="warn">Baru</Badge>}
                      </div>
                      <h2 className="font-serif text-lg font-bold text-[var(--brown-espresso)]">
                        {notice.title}
                      </h2>
                      <p className="text-sm leading-relaxed text-[var(--brown-cocoa)]">
                        {notice.body}
                      </p>
                      <p className="font-mono text-[11px] text-[var(--brown-mocha)]">
                        {dateTime(notice.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {!notice.read && (
                      <Button
                        tone="secondary"
                        className="!min-h-9 !px-3.5 !text-xs"
                        onClick={() => store.markRead(notice.id)}
                      >
                        Tandai Dibaca
                      </Button>
                    )}
                    <Link
                      href={notice.href}
                      onClick={() => store.markRead(notice.id)}
                      className="cg-btn cg-btn-primary cg-btn-sm"
                    >
                      Buka →
                    </Link>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </UserShell>
  );
}
