"use client";

import { useEffect, useRef, useState } from "react";

type SatisfactionReview = {
  id: string;
  name: string;
  role: string;
  city: string;
  rating: number;
  highlight: string;
  quote: string;
  variant: "cream" | "espresso" | "almond";
};

const TOP_ROW_REVIEWS: SatisfactionReview[] = [
  {
    id: "rev-1",
    name: "Dinda Ayu",
    role: "Mahasiswi",
    city: "Jakarta",
    rating: 5,
    highlight: "Checkout < 2 Menit",
    quote:
      "Beli tiket di web Concert-Go cepat banget, nggak ribet pindah-pindah halaman. QR E-Ticket langsung muncul di dompet Tiket Saya.",
    variant: "cream",
  },
  {
    id: "rev-2",
    name: "Reza Pratama",
    role: "Product Designer",
    city: "Bandung",
    rating: 5,
    highlight: "Tampilan Nyaman di Mata",
    quote:
      "Jujur ini web tiket konser paling adem yang pernah saya pakai. Informasinya rapi, nggak penuh pop-up iklan, dan enak dilihat di HP maupun laptop.",
    variant: "espresso",
  },
  {
    id: "rev-3",
    name: "Amel Santoso",
    role: "Content Creator",
    city: "Bali",
    rating: 5,
    highlight: "Filter Genre Lengkap",
    quote:
      "Suka banget fitur filter kota dan genre musik Indonesia-nya. Mau cari konser Jazz, Indie Folk, sampai Koplo tinggal sekali klik langsung ketemu.",
    variant: "almond",
  },
  {
    id: "rev-4",
    name: "Bram Tantular",
    role: "Musisi Indie",
    city: "Yogyakarta",
    rating: 5,
    highlight: "Harga 100% Transparan",
    quote:
      "Rincian harga tiket dan biaya layanan langsung kelihatan jelas dari awal sebelum bayar. Nggak ada kejutan biaya tersembunyi di akhir.",
    variant: "cream",
  },
  {
    id: "rev-5",
    name: "Naya Karisma",
    role: "Pecinta Konser",
    city: "Solo",
    rating: 5,
    highlight: "Peta Zona Jelas",
    quote:
      "Peta zona panggung interaktifnya sangat membantu buat milih kursi VIP atau balkon. Jadi tahu persis posisi dan sisa kuotanya.",
    variant: "espresso",
  },
  {
    id: "rev-6",
    name: "Fajar Wicaksono",
    role: "Fotografer Event",
    city: "Surabaya",
    rating: 5,
    highlight: "Scan Gerbang Lancar",
    quote:
      "E-Ticket ber-QR dari web ini super gampang dibuka ulang pas antre di venue. Petugas scan langsung terbaca dalam hitungan detik.",
    variant: "almond",
  },
];

const BOTTOM_ROW_REVIEWS: SatisfactionReview[] = [
  {
    id: "rev-7",
    name: "Siti Rahmawati",
    role: "Karyawan Swasta",
    city: "Jakarta",
    rating: 5,
    highlight: "Bayar via QRIS Instan",
    quote:
      "Pembayaran QRIS-nya praktis banget, selesai scan langsung terbit e-ticket. Kode promo COKLAT10 juga langsung kepotong otomatis.",
    variant: "espresso",
  },
  {
    id: "rev-8",
    name: "Bagas Mahendra",
    role: "Arsitek",
    city: "Bandung",
    rating: 5,
    highlight: "Info Akustik Venue",
    quote:
      "Detail kapasitas dan karakter akustik tiap venue bikin saya lebih yakin waktu pesan konser orkestra dan sesi akustik intim.",
    variant: "cream",
  },
  {
    id: "rev-9",
    name: "Clara Wijaya",
    role: "Event Enthusiast",
    city: "Surabaya",
    rating: 5,
    highlight: "Login Google Praktis",
    quote:
      "Masuk pakai akun Google cuma satu klik, terus nama sama email langsung terisi otomatis pas checkout. Sangat menghemat waktu.",
    variant: "almond",
  },
  {
    id: "rev-10",
    name: "Rifqi Hakim",
    role: "Software Engineer",
    city: "Yogyakarta",
    rating: 5,
    highlight: "Performa Web Ringan",
    quote:
      "Pencarian konser langsung responsif tanpa loading lama. Navigasi dari beranda ke detail tiket terasa mulus banget.",
    variant: "espresso",
  },
  {
    id: "rev-11",
    name: "Laras Putri",
    role: "Penikmat Jazz",
    city: "Jakarta",
    rating: 5,
    highlight: "Dompet Tiket Rapi",
    quote:
      "Semua tiket konser yang pernah saya beli tersimpan rapi di menu Tiket Saya, lengkap dengan tanggal, lokasi, dan kode uniknya.",
    variant: "cream",
  },
  {
    id: "rev-12",
    name: "Dimas Nugroho",
    role: "Promotor Musik",
    city: "Bali",
    rating: 5,
    highlight: "Pengalaman Premium",
    quote:
      "Penonton kami banyak yang memuji kemudahan pesan tiket lewat Concert-Go. Dari tampilan sampai alur pembayarannya terasa sangat matang.",
    variant: "almond",
  },
];

function getInitials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

type MarqueeRowProps = {
  items: SatisfactionReview[];
  direction: "left" | "right";
  paused: boolean;
  speedPxPerSec: number;
  nudgeSignal: { id: number; delta: number } | null;
  rowLabel: string;
};

function MarqueeRow({
  items,
  direction,
  paused,
  speedPxPerSec,
  nudgeSignal,
  rowLabel,
}: MarqueeRowProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const offsetRef = useRef<number>(0);
  const halfWidthRef = useRef<number>(0);
  const boostRef = useRef<number>(0);
  const hoveredRef = useRef<boolean>(false);
  const draggingRef = useRef<boolean>(false);
  const lastPointerXRef = useRef<number>(0);
  const directionRef = useRef<"left" | "right">(direction);
  const pausedRef = useRef<boolean>(paused);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    directionRef.current = direction;
  }, [direction]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    if (!nudgeSignal) return;
    boostRef.current += nudgeSignal.delta;
  }, [nudgeSignal]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const measure = () => {
      const half = track.scrollWidth / 2;
      if (half > 0) {
        if (halfWidthRef.current === 0 && directionRef.current === "right") {
          offsetRef.current = -half / 2;
        }
        halfWidthRef.current = half;
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track);

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let rafId = 0;
    let lastTime = performance.now();

    const normalize = (value: number, half: number) => {
      if (half <= 0) return value;
      let next = value;
      while (next <= -half) next += half;
      while (next > 0) next -= half;
      return next;
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const half = halfWidthRef.current;
      if (half > 0) {
        if (!draggingRef.current) {
          if (!pausedRef.current && !hoveredRef.current && !reducedMotion) {
            const dirSign = directionRef.current === "left" ? -1 : 1;
            offsetRef.current += dirSign * speedPxPerSec * dt;
          }

          if (Math.abs(boostRef.current) > 0.25) {
            const step = boostRef.current * 0.14;
            offsetRef.current += step;
            boostRef.current -= step;
          } else {
            boostRef.current = 0;
          }
        }

        offsetRef.current = normalize(offsetRef.current, half);
        track.style.transform = `translate3d(${offsetRef.current}px, 0, 0)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [speedPxPerSec]);

  return (
    <div
      className={`cg-marquee-viewport ${isDragging ? "is-dragging" : ""}`}
      role="region"
      aria-label={rowLabel}
      onMouseEnter={() => {
        hoveredRef.current = true;
      }}
      onMouseLeave={() => {
        hoveredRef.current = false;
      }}
      onPointerDown={(e) => {
        draggingRef.current = true;
        setIsDragging(true);
        lastPointerXRef.current = e.clientX;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!draggingRef.current) return;
        const dx = e.clientX - lastPointerXRef.current;
        lastPointerXRef.current = e.clientX;
        offsetRef.current += dx;
      }}
      onPointerUp={(e) => {
        if (!draggingRef.current) return;
        draggingRef.current = false;
        setIsDragging(false);
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      }}
      onPointerCancel={() => {
        draggingRef.current = false;
        setIsDragging(false);
      }}
    >
      <div ref={trackRef} className="cg-marquee-track">
        {[0, 1].map((dupIndex) => (
          <div
            key={dupIndex}
            className="cg-marquee-group"
            aria-hidden={dupIndex === 1}
          >
            {items.map((review) => (
              <article
                key={`${dupIndex}-${review.id}`}
                className={`cg-review-card cg-review-${review.variant}`}
              >
                <div className="cg-review-top">
                  <div
                    className="cg-review-stars"
                    aria-label={`Rating ${review.rating} dari 5`}
                  >
                    {"★".repeat(review.rating)}
                  </div>
                </div>

                <p className="cg-review-quote">&ldquo;{review.quote}&rdquo;</p>

                <div className="cg-review-author">
                  <span className="cg-review-avatar" aria-hidden="true">
                    {getInitials(review.name)}
                  </span>
                  <div>
                    <strong>{review.name}</strong>
                    <small>
                      {review.role} • {review.city}
                    </small>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function SatisfactionMarquee() {
  return (
    <section
      className="cg-section cg-reviews-section"
      id="komentar"
      aria-labelledby="komentarHeading"
    >
      <div className="cg-container">
        <div className="cg-section-header cg-reviews-header">
          <div>
            <h2 id="komentarHeading" className="cg-section-title">
              Komentar &amp; Pengalaman Pengguna
            </h2>
            <p className="cg-section-desc" style={{ marginTop: "0.45rem" }}>
              Cerita nyata dari para penikmat konser yang memesan tiket melalui
              website Concert-Go. Geser kartu komentar ke kiri atau kanan untuk
              membaca lebih banyak pengalaman mereka.
            </p>
          </div>

          <div className="cg-reviews-controls-wrap">
            <div className="cg-rating-summary">
              <span className="cg-rating-score">4.9</span>
              <div>
                <div className="cg-review-stars" aria-hidden="true">
                  ★★★★★
                </div>
                <small>Kepuasan pengguna website</small>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="cg-marquee-stack">
        <MarqueeRow
          items={TOP_ROW_REVIEWS}
          direction="left"
          paused={false}
          speedPxPerSec={38}
          nudgeSignal={null}
          rowLabel="Baris atas komentar kepuasan pengguna"
        />
        <MarqueeRow
          items={BOTTOM_ROW_REVIEWS}
          direction="right"
          paused={false}
          speedPxPerSec={34}
          nudgeSignal={null}
          rowLabel="Baris bawah komentar kepuasan pengguna"
        />
      </div>
    </section>
  );
}
