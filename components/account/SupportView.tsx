"use client";

import { useState } from "react";
import {
  ChevronDown,
  HelpCircle,
  MessageSquare,
  Send,
  Sparkles,
} from "lucide-react";
import { usePlatformReady, usePlatformStore } from "@/lib/store/platformStore";
import { dateTime } from "@/lib/domain/model";
import { useSessionState } from "@/lib/session-state";
import {
  Badge,
  Button,
  Empty,
  Heading,
  Loading,
  Message,
  UserShell,
  inputClass,
  useFeedback,
} from "@/components/ui/PlatformUI";
import { EditorialPageHero } from "@/components/ui/EditorialPageHero";

const STATUS_BADGE = {
  open: { label: "Terbuka", tone: "warn" as const },
  in_progress: { label: "Diproses", tone: "info" as const },
  resolved: { label: "Selesai", tone: "success" as const },
};

const VISITOR_FAQS = [
  {
    q: "Bagaimana cara mendapatkan potongan 10% saat membeli tiket?",
    a: "Masukkan kode promo COKLAT10 pada kolom Kode Promo di halaman Checkout atau modal pemesanan cepat, lalu klik Terapkan sebelum konfirmasi pembayaran.",
  },
  {
    q: "Di mana saya bisa menemukan E-Ticket QR setelah pembayaran lunas?",
    a: "Segera setelah pembayaran dikonfirmasi, E-Ticket QR otomatis muncul di menu Tiket Saya (/user/tickets) dan dapat dicetak atau langsung dipindai dari layar ponsel saat check-in di gerbang venue.",
  },
  {
    q: "Berapa lama batas waktu pembayaran setelah membuat pesanan?",
    a: "Setiap pesanan yang belum dibayar akan menahan kuota kursi selama 30 menit. Jika melewati batas waktu, reservasi otomatis dilepas agar dapat dipesan penonton lain.",
  },
  {
    q: "Bagaimana jika jadwal atau venue konser mengalami perubahan?",
    a: "Pembaruan jadwal atau lokasi akan dikirim otomatis ke halaman Notifikasi Anda. Anda juga dapat menghubungi tim Concert-Go melalui formulir bantuan di bawah ini dengan melampirkan nomor pesanan.",
  },
];

export function SupportView({ admin = false }: { admin?: boolean }) {
  const ready = usePlatformReady();
  const store = usePlatformStore();
  const user = useSessionState((s) => s.user);
  const fb = useFeedback();

  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("Tiket");
  const [orderId, setOrderId] = useState("");
  const [message, setMessage] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [replyText, setReplyText] = useState("");
  const [openFaq, setOpenFaq] = useState<number>(0);

  const activeTicket =
    store.support.find((item) => item.id === selectedId) || store.support[0];

  const openCount = store.support.filter((t) => t.status === "open").length;
  const progressCount = store.support.filter(
    (t) => t.status === "in_progress",
  ).length;
  const resolvedCount = store.support.filter(
    (t) => t.status === "resolved",
  ).length;

  function createTicket(e: React.FormEvent) {
    e.preventDefault();
    fb.clear();
    try {
      const id = store.createSupport(
        subject,
        category,
        orderId,
        message,
        user?.name || "Pengguna",
      );
      setSelectedId(id);
      setSubject("");
      setOrderId("");
      setMessage("");
      fb.ok(`Tiket bantuan ${id} berhasil dikirim ke tim Concert-Go.`);
    } catch (error) {
      fb.fail(error);
    }
  }

  function sendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTicket) return;
    fb.clear();
    try {
      store.replySupport(
        activeTicket.id,
        replyText,
        admin ? "admin" : "user",
        user?.name,
      );
      setReplyText("");
      fb.ok("Balasan berhasil dikirim.");
    } catch (error) {
      fb.fail(error);
    }
  }

  const content = !ready ? (
    <Loading />
  ) : (
    <div className="space-y-8">
      {admin ? (
        <Heading
          eyebrow="Layanan Pelanggan"
          title="Antrean Bantuan Pelanggan"
          description="Tanggapi pertanyaan pembeli terkait pembayaran, E-Ticket QR, dan jadwal konser secara langsung."
        />
      ) : (
        <EditorialPageHero
          eyebrow="Layanan Penonton & Masukan"
          title="Pusat Bantuan Concert-Go"
          description="Temukan jawaban cepat melalui panduan FAQ di bawah atau kirim pertanyaan, kendala tiket, serta masukan langsung ke tim kami."
          stats={[
            {
              label: "Tiket Terbuka",
              value: `${openCount + progressCount} Aktif`,
              hint: `${openCount} baru · ${progressCount} sedang diproses`,
            },
            {
              label: "Selesai Ditangani",
              value: `${resolvedCount} Percakapan`,
              hint: "Riwayat kendala yang telah terselesaikan",
            },
            {
              label: "Jam Layanan",
              value: "08:00 – 22:00 WIB",
              hint: "Respon cepat setiap hari konser berlangsung",
            },
          ]}
        />
      )}

      <Message feedback={fb.feedback} onClose={fb.clear} />

      {!admin && (
        <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-xs sm:p-7">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-serif text-2xl font-bold text-[var(--brown-espresso)]">
              Panduan Cepat Penonton
            </h2>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {VISITOR_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className={`rounded-2xl border transition ${
                    isOpen
                      ? "border-[var(--accent-caramel)] bg-[var(--bg-cream-secondary)]/75"
                      : "border-[var(--border-subtle)] bg-[var(--bg-cream-primary)]"
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left"
                  >
                    <span className="flex items-start gap-2.5 text-sm font-bold text-[var(--brown-espresso)]">
                      <HelpCircle
                        size={16}
                        className="mt-0.5 shrink-0 text-[var(--accent-caramel)]"
                      />
                      {item.q}
                    </span>
                    <ChevronDown
                      size={16}
                      className={`shrink-0 text-[var(--brown-mocha)] transition-transform ${
                        isOpen ? "rotate-180 text-[var(--accent-terracotta)]" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="border-t border-[var(--border-subtle)] px-4 pb-4 pt-3 text-xs leading-relaxed text-[var(--brown-cocoa)]">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          {!admin && (
            <form
              onSubmit={createTicket}
              className="space-y-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-xs"
            >
              <h2 className="font-serif text-xl font-bold text-[var(--brown-espresso)]">
                Buat Permintaan atau Masukan
              </h2>
              <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
                <span>Subjek Kendala / Masukan</span>
                <input
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Contoh: E-Ticket belum muncul setelah bayar"
                  className={inputClass}
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
                  <span>Kategori</span>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className={inputClass}
                  >
                    <option value="Tiket">E-Ticket &amp; QR</option>
                    <option value="Pembayaran">Pembayaran</option>
                    <option value="Acara">Jadwal &amp; Venue</option>
                    <option value="Akun">Akun &amp; Keamanan</option>
                    <option value="Masukan">Saran &amp; Masukan Web</option>
                  </select>
                </label>
                <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
                  <span>Nomor Pesanan (Opsional)</span>
                  <select
                    value={orderId}
                    onChange={(e) => setOrderId(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Tidak terkait pesanan</option>
                    {store.orders.map((ord) => (
                      <option key={ord.id} value={ord.id}>
                        {ord.id}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="block space-y-1.5 text-xs font-bold text-[var(--brown-cocoa)]">
                <span>Detail Pesan</span>
                <textarea
                  required
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Jelaskan kendala atau saran Anda secara ringkas..."
                  className={inputClass}
                />
              </label>
              <Button type="submit" className="w-full">
                <Sparkles size={15} /> Kirim Permintaan Bantuan
              </Button>
            </form>
          )}

          <div className="space-y-3">
            <h2 className="font-serif text-lg font-bold text-[var(--brown-espresso)]">
              Daftar Percakapan ({store.support.length})
            </h2>
            {store.support.length === 0 ? (
              <Empty
                title="Belum ada tiket bantuan"
                description="Semua percakapan layanan pelanggan akan ditampilkan di sini."
              />
            ) : (
              store.support.map((item) => {
                const selected = activeTicket?.id === item.id;
                const badge = STATUS_BADGE[item.status];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full cursor-pointer rounded-2xl border p-4 text-left transition ${
                      selected
                        ? "border-[var(--brown-espresso)] bg-[var(--bg-cream-secondary)] shadow-xs"
                        : "border-[var(--border-subtle)] bg-[var(--bg-cream-card)] hover:border-[var(--accent-caramel)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[var(--accent-terracotta)]">
                        {item.id}
                      </span>
                      <Badge tone={badge.tone}>{badge.label}</Badge>
                    </div>
                    <p className="mt-1.5 font-serif text-base font-bold text-[var(--brown-espresso)]">
                      {item.subject}
                    </p>
                    <p className="mt-1 text-xs text-[var(--brown-mocha)]">
                      {item.category}
                      {item.orderId ? ` · ${item.orderId}` : ""} ·{" "}
                      {dateTime(item.createdAt)}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-7">
          {!activeTicket ? (
            <Empty
              title="Pilih percakapan"
              description="Pilih salah satu tiket bantuan di sebelah kiri untuk membaca dan membalas pesan."
            />
          ) : (
            <section className="flex h-full flex-col rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-6 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <MessageSquare
                      size={16}
                      className="text-[var(--accent-caramel)]"
                    />
                    <span className="font-mono text-xs font-bold text-[var(--accent-terracotta)]">
                      {activeTicket.id}
                    </span>
                    <Badge tone={STATUS_BADGE[activeTicket.status].tone}>
                      {STATUS_BADGE[activeTicket.status].label}
                    </Badge>
                  </div>
                  <h2 className="mt-1.5 font-serif text-xl font-bold text-[var(--brown-espresso)]">
                    {activeTicket.subject}
                  </h2>
                </div>

                {admin && (
                  <div className="flex flex-wrap gap-2">
                    {activeTicket.status !== "resolved" ? (
                      <Button
                        tone="secondary"
                        className="!min-h-9 !px-3.5 !text-xs"
                        onClick={() => {
                          store.setSupportStatus(activeTicket.id, "resolved");
                          fb.ok("Tiket bantuan ditandai selesai.");
                        }}
                      >
                        Tandai Selesai
                      </Button>
                    ) : (
                      <Button
                        tone="secondary"
                        className="!min-h-9 !px-3.5 !text-xs"
                        onClick={() => {
                          store.setSupportStatus(activeTicket.id, "open");
                          fb.ok("Tiket bantuan dibuka kembali.");
                        }}
                      >
                        Buka Kembali
                      </Button>
                    )}
                  </div>
                )}
              </div>

              <div className="my-5 flex-1 space-y-3">
                {activeTicket.messages.map((msg) => {
                  const isMine = admin
                    ? msg.author === "admin"
                    : msg.author === "user";
                  return (
                    <div
                      key={msg.id}
                      className={`max-w-[85%] rounded-2xl p-4 text-sm ${
                        isMine
                          ? "ml-auto bg-[var(--brown-espresso)] text-[var(--bg-cream-primary)]"
                          : "bg-[var(--bg-cream-secondary)] text-[var(--brown-espresso)]"
                      }`}
                    >
                      <p className="text-[10px] font-bold uppercase tracking-wider opacity-75">
                        {msg.author === "admin" ? "Tim Concert-Go" : "Pengguna"}{" "}
                        · {dateTime(msg.createdAt)}
                      </p>
                      <p className="mt-1.5 leading-relaxed">{msg.text}</p>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={sendReply}
                className="mt-auto flex gap-2 border-t border-[var(--border-subtle)] pt-4"
              >
                <input
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={
                    activeTicket.status === "resolved"
                      ? "Percakapan telah selesai"
                      : "Tulis balasan Anda..."
                  }
                  disabled={activeTicket.status === "resolved"}
                  className={inputClass}
                />
                <Button
                  type="submit"
                  disabled={activeTicket.status === "resolved"}
                >
                  <Send size={15} /> Kirim
                </Button>
              </form>
            </section>
          )}
        </div>
      </div>
    </div>
  );

  return admin ? content : <UserShell>{content}</UserShell>;
}
