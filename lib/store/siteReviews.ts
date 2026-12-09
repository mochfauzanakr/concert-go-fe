"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { safeLocalStorage } from "@/lib/userProfile";

export type ReviewVariant = "cream" | "espresso" | "almond";

export type SatisfactionReview = {
  id: string;
  orderId?: string;
  name: string;
  role: string;
  city: string;
  rating: number;
  highlight: string;
  concert: string;
  zone: string;
  dateLabel: string;
  detail: string;
  quote: string;
  variant: ReviewVariant;
  isUserSubmitted?: boolean;
  createdAt?: string;
};

export type SubmitSiteReviewInput = {
  orderId: string;
  name: string;
  role: string;
  city: string;
  rating: number;
  highlight: string;
  concert: string;
  zone: string;
  quote: string;
  detail?: string;
  paymentMethod?: string;
};

export const SITE_REVIEWS_STORAGE_KEY = "concertgo-site-reviews-v1";

export const REVIEW_HIGHLIGHT_OPTIONS = [
  "Checkout Cepat",
  "Tampilan Nyaman",
  "Pembayaran Lancar",
  "E-Ticket Praktis",
  "Harga Transparan",
  "Peta Zona Jelas",
] as const;

export const DEFAULT_TOP_ROW_REVIEWS: SatisfactionReview[] = [
  {
    id: "rev-1",
    name: "Dinda Ayu",
    role: "Mahasiswi",
    city: "Jakarta",
    rating: 5,
    highlight: "Checkout < 2 Menit",
    concert: "Senja Akustik Live • Istora Senayan",
    zone: "Festival GA",
    dateLabel: "Nov 2026",
    detail:
      "Proses pilih kategori hingga pembayaran selesai dalam satu alur ringkas tanpa reload berulang, lengkap dengan salinan e-ticket otomatis.",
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
    concert: "Bandung Indie Showcase • Eldorado Dome",
    zone: "Tribune Selatan",
    dateLabel: "Okt 2026",
    detail:
      "Tipografi editorial dan kontras warna hangat bikin jadwal konser, harga, serta detail venue tetap mudah dipindai di layar kecil.",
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
    concert: "Island Soundwaves • GWK Cultural Park",
    zone: "Sunset Lawn",
    dateLabel: "Nov 2026",
    detail:
      "Kombinasi filter kota, genre, dan urutan tanggal membantu menemukan konser akhir pekan dengan cepat tanpa perlu scroll panjang.",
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
    concert: "Jogja Folk Heritage • Taman Budaya",
    zone: "CAT 1 Seated",
    dateLabel: "Sep 2026",
    detail:
      "Ringkasan subtotal, biaya platform, dan potongan kode promo ditampilkan berdampingan sebelum tombol konfirmasi ditekan.",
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
    concert: "Harmoni Keraton Orchestra • Solo",
    zone: "VIP Balkon A",
    dateLabel: "Okt 2026",
    detail:
      "Indikator sisa kursi per blok dan jarak pandang panggung memudahkan menentukan kursi VIP atau balkon sesuai preferensi.",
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
    concert: "Surabaya Night Festival • Grand City",
    zone: "VIP Standing",
    dateLabel: "Nov 2026",
    detail:
      "QR e-ticket beresolusi tajam tetap mudah dipindai bahkan saat pencahayaan gerbang redup dan antrean penonton sedang padat.",
    quote:
      "E-Ticket ber-QR dari web ini super gampang dibuka ulang pas antre di venue. Petugas scan langsung terbaca dalam hitungan detik.",
    variant: "almond",
  },
];

export const DEFAULT_BOTTOM_ROW_REVIEWS: SatisfactionReview[] = [
  {
    id: "rev-7",
    name: "Siti Rahmawati",
    role: "Karyawan Swasta",
    city: "Jakarta",
    rating: 5,
    highlight: "Bayar via QRIS Instan",
    concert: "Jakarta Pop Symphony • GBK Senayan",
    zone: "CAT 2 Seated",
    dateLabel: "Nov 2026",
    detail:
      "Verifikasi pembayaran QRIS berlangsung real-time dengan status pesanan langsung berubah lunas dan voucher promo terhitung otomatis.",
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
    concert: "Chamber & Strings Night • Aula Simfonia",
    zone: "Acoustic Center",
    dateLabel: "Okt 2026",
    detail:
      "Halaman detail mencantumkan kapasitas ruang, tata akustik, dan akses masuk sehingga persiapan sebelum hari H jauh lebih tenang.",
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
    concert: "East Java Jazz Gala • Dyandra Hall",
    zone: "Gold Seated",
    dateLabel: "Nov 2026",
    detail:
      "Data kontak pemesan otomatis tersinkron dengan profil akun Google, mengurangi salah ketik email pengiriman tiket.",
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
    concert: "Mataram Rock & Indie • Kridosono",
    zone: "Festival Early Bird",
    dateLabel: "Okt 2026",
    detail:
      "Transisi halaman dan penyaringan katalog terasa instan bahkan saat trafik penjualan tiket tahap awal sedang tinggi.",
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
    concert: "Midnight Blue Jazz • Kemang Hall",
    zone: "Lounge Table",
    dateLabel: "Nov 2026",
    detail:
      "Riwayat tiket aktif maupun yang sudah dipakai tersusun kronologis dengan tombol unduh QR dan detail lokasi gerbang.",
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
    concert: "Nusantara Soundscape • Nusa Dua",
    zone: "Partner Organizer",
    dateLabel: "Nov 2026",
    detail:
      "Alur validasi gate scanner dan manajemen kuota tiket berjalan sinkron sehingga antrean masuk venue jauh lebih tertib.",
    quote:
      "Penonton kami banyak yang memuji kemudahan pesan tiket lewat Concert-Go. Dari tampilan sampai alur pembayarannya terasa sangat matang.",
    variant: "almond",
  },
];

const MONTHS_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

function formatCurrentMonthYear(date = new Date()): string {
  return `${MONTHS_ID[date.getMonth()]} ${date.getFullYear()}`;
}

const VARIANT_CYCLE: ReviewVariant[] = ["espresso", "cream", "almond"];

interface SiteReviewsState {
  userReviews: SatisfactionReview[];
  submitReview: (input: SubmitSiteReviewInput) => SatisfactionReview;
}

export const useSiteReviewsStore = create<SiteReviewsState>()(
  persist(
    (set, get) => ({
      userReviews: [],
      submitReview(input) {
        const cleanQuote = input.quote.trim();
        const cleanName = input.name.trim() || "Penikmat Konser";
        const cleanRole = input.role.trim() || "Penikmat Konser";
        const cleanCity = input.city.trim() || "Indonesia";
        const cleanConcert = input.concert.trim() || "Konser Concert-Go";
        const cleanZone = input.zone.trim() || "E-Ticket Resmi";
        const clampedRating = Math.min(5, Math.max(1, Math.round(input.rating)));
        const cleanHighlight =
          input.highlight.trim() ||
          (clampedRating >= 4 ? "Pengalaman Menyenangkan" : "Masukan Pengguna");
        const cleanDetail =
          input.detail?.trim() ||
          `Memesan tiket ${cleanZone} untuk ${cleanConcert}${
            input.paymentMethod ? ` melalui ${input.paymentMethod}` : ""
          } di website Concert-Go.`;

        const existing = get().userReviews.find(
          (r) => r.orderId && r.orderId === input.orderId,
        );

        if (existing) {
          const updated: SatisfactionReview = {
            ...existing,
            name: cleanName,
            role: cleanRole,
            city: cleanCity,
            rating: clampedRating,
            highlight: cleanHighlight,
            concert: cleanConcert,
            zone: cleanZone,
            quote: cleanQuote,
            detail: cleanDetail,
            dateLabel: formatCurrentMonthYear(),
          };
          set((state) => ({
            userReviews: state.userReviews.map((r) =>
              r.id === existing.id ? updated : r,
            ),
          }));
          return updated;
        }

        const variant =
          VARIANT_CYCLE[get().userReviews.length % VARIANT_CYCLE.length];
        const created: SatisfactionReview = {
          id: `usr-rev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          orderId: input.orderId,
          name: cleanName,
          role: cleanRole,
          city: cleanCity,
          rating: clampedRating,
          highlight: cleanHighlight,
          concert: cleanConcert,
          zone: cleanZone,
          dateLabel: formatCurrentMonthYear(),
          detail: cleanDetail,
          quote: cleanQuote,
          variant,
          isUserSubmitted: true,
          createdAt: new Date().toISOString(),
        };

        set((state) => ({
          userReviews: [created, ...state.userReviews],
        }));

        return created;
      },
    }),
    {
      name: SITE_REVIEWS_STORAGE_KEY,
      storage: createJSONStorage(safeLocalStorage),
      partialize: (state) => ({
        userReviews: state.userReviews,
      }),
    },
  ),
);

export function computeAverageSiteRating(userReviews: SatisfactionReview[]): string {
  const baseCount =
    DEFAULT_TOP_ROW_REVIEWS.length + DEFAULT_BOTTOM_ROW_REVIEWS.length;
  const baseSum = baseCount * 4.9;
  const userSum = userReviews.reduce((sum, r) => sum + r.rating, 0);
  const totalCount = baseCount + userReviews.length;
  if (totalCount === 0) return "4.9";
  return ((baseSum + userSum) / totalCount).toFixed(1);
}
