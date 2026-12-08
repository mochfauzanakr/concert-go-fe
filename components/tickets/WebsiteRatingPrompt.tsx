"use client";

import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Edit3, Sparkles, Star, X } from "lucide-react";
import {
  REVIEW_HIGHLIGHT_OPTIONS,
  useSiteReviewsStore,
  type SatisfactionReview,
} from "@/lib/store/siteReviews";
import { Button, inputClass } from "@/components/ui/PlatformUI";

const RATING_LABELS: Record<number, string> = {
  1: "Perlu banyak perbaikan",
  2: "Kurang memuaskan",
  3: "Cukup baik",
  4: "Sangat nyaman dipakai",
  5: "Luar biasa! Pengalaman mulus",
};

type RatingFormBodyProps = {
  orderId: string;
  existingReview?: SatisfactionReview;
  defaultName: string;
  defaultCity?: string;
  concertTitle: string;
  ticketZone: string;
  paymentMethod?: string;
  compact?: boolean;
  onSubmitted: (review: SatisfactionReview) => void;
  onCancel?: () => void;
  cancelLabel?: string;
};

function RatingFormBody({
  orderId,
  existingReview,
  defaultName,
  defaultCity,
  concertTitle,
  ticketZone,
  paymentMethod,
  compact = false,
  onSubmitted,
  onCancel,
  cancelLabel = "Nanti Saja",
}: RatingFormBodyProps) {
  const submitReview = useSiteReviewsStore((s) => s.submitReview);

  const [rating, setRating] = useState<number>(existingReview?.rating ?? 5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [highlight, setHighlight] = useState<string>(
    existingReview?.highlight || REVIEW_HIGHLIGHT_OPTIONS[0],
  );
  const [quote, setQuote] = useState<string>(existingReview?.quote || "");
  const [detail, setDetail] = useState<string>(existingReview?.detail || "");
  const [name, setName] = useState<string>(
    existingReview?.name || defaultName || "Penikmat Konser",
  );
  const [role, setRole] = useState<string>(
    existingReview?.role || "Penikmat Konser",
  );
  const [city, setCity] = useState<string>(
    existingReview?.city || defaultCity || "Jakarta",
  );
  const [error, setError] = useState<string>("");

  const activeStar = hoverRating || rating;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = quote.trim();
    if (trimmed.length < 8) {
      setError("Tuliskan ulasan singkat minimal 8 karakter tentang website ini.");
      return;
    }
    setError("");
    const saved = submitReview({
      orderId,
      name,
      role,
      city,
      rating,
      highlight,
      concert: concertTitle,
      zone: ticketZone,
      quote: trimmed,
      detail,
      paymentMethod,
    });
    onSubmitted(saved);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <span className="block text-xs font-semibold text-[var(--brown-cocoa)]">
          Seberapa puas kamu dengan website Concert-Go?
        </span>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <div
            className="inline-flex items-center gap-0.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-secondary)] px-2.5 py-1.5 sm:gap-1 sm:px-3 sm:py-2"
            role="radiogroup"
            aria-label="Pilih rating bintang"
          >
            {[1, 2, 3, 4, 5].map((star) => {
              const filled = star <= activeStar;
              return (
                <button
                  key={star}
                  type="button"
                  role="radio"
                  aria-checked={rating === star}
                  aria-label={`${star} bintang`}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setRating(star)}
                  className="cursor-pointer rounded-lg p-1 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-[var(--accent-caramel)]"
                >
                  <Star
                    size={26}
                    className={
                      filled
                        ? "fill-[var(--accent-caramel)] text-[var(--accent-caramel)]"
                        : "text-[var(--brown-latte)]/60"
                    }
                  />
                </button>
              );
            })}
          </div>
          <div className="text-xs">
            <strong className="block font-serif text-base text-[var(--brown-espresso)]">
              {activeStar}.0 / 5.0
            </strong>
            <span className="text-[var(--brown-mocha)]">
              {RATING_LABELS[activeStar]}
            </span>
          </div>
        </div>
      </div>

      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[var(--brown-cocoa)]">
          Hal yang paling berkesan
        </span>
        <div className="flex flex-wrap gap-1.5">
          {REVIEW_HIGHLIGHT_OPTIONS.map((tag) => {
            const selected = highlight === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setHighlight(tag)}
                className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  selected
                    ? "border-[var(--brown-espresso)] bg-[var(--brown-espresso)] text-[var(--bg-cream-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-cream-secondary)] text-[var(--brown-cocoa)] hover:border-[var(--accent-caramel)]"
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      <label className="block space-y-1.5">
        <span className="text-xs font-semibold text-[var(--brown-cocoa)]">
          Ceritakan pengalamanmu memakai web Concert-Go *
        </span>
        <textarea
          rows={compact ? 3 : 3}
          required
          value={quote}
          onChange={(e) => setQuote(e.target.value)}
          placeholder="Contoh: Proses checkout cepat banget, pilihan zona jelas, dan e-ticket QR langsung muncul setelah bayar!"
          className={`${inputClass} min-h-[84px] resize-y`}
        />
      </label>

      <label className="block space-y-1.5">
        <span className="text-xs font-semibold text-[var(--brown-cocoa)]">
          Detail pengalaman tambahan{" "}
          <span className="font-normal text-[var(--brown-mocha)]">
            (opsional — tampil saat kartu diperbesar di beranda)
          </span>
        </span>
        <input
          type="text"
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
          placeholder={`Otomatis diisi info tiket ${ticketZone} jika dikosongkan`}
          className={inputClass}
        />
      </label>

      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block space-y-1">
          <span className="text-[11px] font-semibold text-[var(--brown-cocoa)]">
            Nama Tampil
          </span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama Anda"
            className={inputClass}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] font-semibold text-[var(--brown-cocoa)]">
            Peran / Profesi
          </span>
          <input
            type="text"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="Contoh: Penikmat Konser"
            className={inputClass}
          />
        </label>
        <label className="block space-y-1">
          <span className="text-[11px] font-semibold text-[var(--brown-cocoa)]">
            Kota
          </span>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Contoh: Jakarta"
            className={inputClass}
          />
        </label>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-[rgba(154,85,48,0.28)] bg-[var(--status-low-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-terracotta)]"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
        {onCancel && (
          <Button type="button" tone="secondary" onClick={onCancel}>
            {cancelLabel}
          </Button>
        )}
        <Button type="submit">
          {existingReview
            ? "Simpan Perubahan Rating"
            : "Kirim Rating ke Beranda"}
        </Button>
      </div>
    </form>
  );
}

export function WebsiteRatingPrompt({
  orderId,
  defaultName,
  defaultCity,
  concertTitle,
  ticketZone,
  paymentMethod,
  justPaid = false,
}: {
  orderId: string;
  defaultName: string;
  defaultCity?: string;
  concertTitle: string;
  ticketZone: string;
  paymentMethod?: string;
  justPaid?: boolean;
}) {
  const existingReview = useSiteReviewsStore((s) =>
    s.userReviews.find((r) => r.orderId === orderId),
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [dismissedModal, setDismissedModal] = useState(false);
  const [isEditingInline, setIsEditingInline] = useState(false);
  const [justSubmitted, setJustSubmitted] = useState(false);

  useEffect(() => {
    if (!justPaid || existingReview || dismissedModal) return;
    const timer = setTimeout(() => {
      setModalOpen(true);
    }, 550);
    return () => clearTimeout(timer);
  }, [justPaid, existingReview, dismissedModal]);

  function handleCloseModal() {
    setModalOpen(false);
    setDismissedModal(true);
  }

  function handleSubmitted() {
    setModalOpen(false);
    setIsEditingInline(false);
    setJustSubmitted(true);
  }

  return (
    <>
      <section
        aria-labelledby="rateWebsiteHeading"
        className="rounded-3xl border border-[rgba(184,122,75,0.32)] bg-gradient-to-br from-[#FFFDF9] via-[#FAF4EA] to-[#F3ECE1] p-4 shadow-xs sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[rgba(184,122,75,0.14)] px-3 py-1 text-[11px] font-bold tracking-wide text-[var(--accent-terracotta)] uppercase">
              <Sparkles size={12} />
              Ulasan Website Concert-Go
            </span>
            <h2
              id="rateWebsiteHeading"
              className="mt-2 font-serif text-xl font-bold text-[var(--brown-espresso)]"
            >
              {existingReview
                ? "Terima kasih! Rating kamu sudah tampil di Beranda"
                : "Pembayaran selesai! Beri rating untuk website ini"}
            </h2>
            <p className="mt-1 text-xs text-[var(--brown-mocha)]">
              {existingReview
                ? "Komentar dan bintang yang kamu kirim otomatis muncul di bagian Komentar & Pengalaman Pengguna pada halaman utama."
                : "Bagikan kesanmu memakai website Concert-Go. Ulasanmu akan langsung ditampilkan di halaman utama."}
            </p>
          </div>

          {existingReview && !isEditingInline && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsEditingInline(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-cream-card)] px-3.5 py-2 text-xs font-bold text-[var(--brown-espresso)] hover:bg-[var(--bg-cream-muted)]"
              >
                <Edit3 size={13} />
                Ubah Rating
              </button>
              <Link
                href="/#komentar"
                className="cg-btn cg-btn-primary cg-btn-sm"
              >
                Lihat di Beranda <ArrowRight size={14} />
              </Link>
            </div>
          )}
        </div>

        <div className="mt-5">
          {existingReview && !isEditingInline ? (
            <div className="space-y-3">
              {justSubmitted && (
                <div className="flex items-center gap-2 rounded-2xl border border-[rgba(90,110,76,0.28)] bg-[var(--status-sage-bg)] px-4 py-2.5 text-xs font-semibold text-[var(--status-sage)]">
                  <CheckCircle2 size={15} className="shrink-0" />
                  Rating berhasil disimpan dan sudah langsung tayang di Beranda!
                </div>
              )}
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm tracking-widest text-[var(--accent-caramel)]">
                    {"★".repeat(existingReview.rating)}
                    <span className="text-[var(--brown-latte)]/45">
                      {"★".repeat(5 - existingReview.rating)}
                    </span>
                  </div>
                  <span className="cg-review-pill">
                    {existingReview.highlight}
                  </span>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--brown-cocoa)]">
                  &ldquo;{existingReview.quote}&rdquo;
                </p>
                <p className="mt-2 text-xs text-[var(--brown-mocha)]">
                  {existingReview.detail}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-[var(--border-subtle)] pt-2.5 text-xs text-[var(--brown-mocha)]">
                  <span>
                    <strong className="text-[var(--brown-espresso)]">
                      {existingReview.name}
                    </strong>{" "}
                    · {existingReview.role} • {existingReview.city}
                  </span>
                  <span>
                    {existingReview.concert} · {existingReview.zone}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <RatingFormBody
              orderId={orderId}
              existingReview={existingReview}
              defaultName={defaultName}
              defaultCity={defaultCity}
              concertTitle={concertTitle}
              ticketZone={ticketZone}
              paymentMethod={paymentMethod}
              onSubmitted={handleSubmitted}
              onCancel={
                existingReview ? () => setIsEditingInline(false) : undefined
              }
              cancelLabel="Batal"
            />
          )}
        </div>
      </section>

      {modalOpen && !existingReview && (
        <div
          className="cg-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="postPayRatingModalTitle"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleCloseModal();
          }}
        >
          <div className="cg-modal-shell cg-modal-narrow">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--status-sage-bg)] px-3 py-1 text-[11px] font-bold text-[var(--status-sage)]">
                  <CheckCircle2 size={13} />
                  Pembayaran Berhasil
                </span>
                <h2
                  id="postPayRatingModalTitle"
                  className="mt-2 font-serif text-2xl font-bold text-[var(--brown-espresso)]"
                >
                  Bagaimana pengalamanmu memakai Concert-Go?
                </h2>
                <p className="mt-1 text-xs text-[var(--brown-mocha)]">
                  Rating dan ulasanmu akan langsung tampil di halaman utama
                  untuk membantu penikmat konser lainnya.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseModal}
                aria-label="Tutup jendela rating"
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-cream-card)] text-[var(--brown-espresso)] hover:bg-[var(--bg-cream-muted)]"
              >
                <X size={16} />
              </button>
            </div>

            <RatingFormBody
              orderId={orderId}
              defaultName={defaultName}
              defaultCity={defaultCity}
              concertTitle={concertTitle}
              ticketZone={ticketZone}
              paymentMethod={paymentMethod}
              compact
              onSubmitted={handleSubmitted}
              onCancel={handleCloseModal}
              cancelLabel="Nanti Saja"
            />
          </div>
        </div>
      )}
    </>
  );
}
