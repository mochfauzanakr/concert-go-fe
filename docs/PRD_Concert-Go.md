# Product Requirements Document (PRD) — Concert-Go v2.0

> **Versi Dokumen:** 2.0 (Unified Full-Platform Edition)  
> **Tanggal Pembaruan:** 6 Desember 2026  
> **Nama Produk:** Concert-Go  
> **Identitas Visual:** Warm Editorial (*Espresso, Caramel & Cream*)  
> **Cakupan Platform:** Public Web, Area Pengguna (*Customer*), Area Organizer, Scanner Petugas (*Staff*), & Panel Admin  

---

## 1. Ringkasan Eksekutif & Visi Produk

**Concert-Go** adalah platform kurasi acara musik dan pemesanan tiket konser resmi di Indonesia yang menghadirkan pengalaman menjelajah, membeli, menyimpan E-Ticket QR, hingga memvalidasi tiket di gerbang venue dalam **satu alur langsung yang utuh, transparan, dan hangat**.

Pada versi **2.0**, seluruh aplikasi disatukan ke dalam satu bahasa desain **Warm Editorial (Espresso, Caramel & Cream)** dari halaman publik hingga dashboard internal, serta **menghapus seluruh pemisahan "Mode Demo" (`?preview=demo`)**. Semua halaman berjalan sebagai fitur aplikasi langsung (*direct production-grade flow*) yang terhubung ke API backend bila tersedia dan memiliki *persistence store* terpadu tanpa spanduk atau label simulasi.

### Tujuan Utama v2.0
1. **Satu Identitas Visual Utuh:** Menyelaraskan 100% halaman (Landing, Auth, Katalog, Detail Acara, Checkout, Pesanan, E-Ticket, Wishlist, Profil, Scanner Staff, Organizer, dan Dashboard Admin) ke tema *Espresso, Caramel & Cream* dengan logo resmi Concert-Go.
2. **Alur Langsung Tanpa Mode Demo:** Menghapus seluruh parameter `?preview=demo`, banner *Mode Pratinjau / Demo Interaktif*, serta duplikasi komponen demo vs non-demo.
3. **Satu Sumber Data Terpadu (*Single Source of Truth*):** Tiket yang dipesan dari halaman mana pun langsung tercatat di *Pesanan Saya*, *E-Ticket Saya*, *Transaksi Admin*, dan langsung dapat dipindai pada *Scanner Staff*.
4. **Arsitektur Kode Bersih & Modular:** Menghapus kode mati/duplikat dan menata ulang struktur folder berbasis domain fitur (*feature-based architecture*).

---

## 2. Peran Pengguna (*User Roles*) & Hak Akses

| Peran | Deskripsi | Akses Utama |
| :--- | :--- | :--- |
| **Guest (Publik)** | Pengunjung yang belum masuk akun | Beranda, Katalog & Detail Konser, Venue, Komentar Kepuasan Pengguna, Promo, Sign-In / Sign-Up |
| **Customer (Penonton)** | Pembeli dan pemegang tiket konser | Seluruh akses publik + Checkout, Dompet E-Ticket QR, Riwayat Pesanan, Wishlist, Notifikasi, Profil & Pengaturan Keamanan |
| **Staff (Petugas Gate)** | Tim lapangan di pintu masuk venue | Pemindai QR Code E-Ticket (kamera & input kode seri), validasi status tiket *real-time*, log check-in |
| **Organizer (Promotor)** | Penyelenggara acara musik | Buat & kelola jadwal konser, atur kuota/tier tiket, ajukan persetujuan acara, undang staff |
| **Admin** | Pengelola operasional platform | Ringkasan metrik, kelola konser & kategori, persetujuan event promotor, transaksi/payout/laporan, manajemen user & undangan, pusat bantuan & pengaturan sistem |

---

## 3. Spesifikasi Fitur Fungsional

### 3.1 Halaman Publik & Eksplorasi Konser
- **Header Navigasi Sticky:** Logo resmi Concert-Go, tautan `Jelajah Konser`, `Venue Akustik`, `Komentar`, pintasan `Tiket Saya` (dengan badge jumlah tiket aktif), tombol `Masuk / Daftar` (atau menu profil jika sudah masuk), dan CTA `Pesan Tiket`.
- **Hero Editorial:** Sorotan konser utama (*Featured Headliner*), statistik kurasi, dan CTA langsung ke katalog atau pemilihan kursi.
- **Katalog & Pencarian Konser (`/user/events` & seksi `#concerts`):**
  - Pencarian *real-time* berdasarkan judul acara, musisi, venue, atau kota.
  - Filter Kota Indonesia (*Jakarta, Bandung, Yogyakarta, Solo, Surabaya, Bali*) dan 8 Genre Musik Indonesia (*Pop Indonesia, Dangdut & Koplo, Indie & Folk, Rock & Alternatif, Jazz & Soul, R&B & Hip-Hop, Orkestra & Etnik Nusantara, EDM & Elektronik*).
  - Pengurutan berdasarkan *Tanggal Terdekat*, *Harga Terendah*, dan *Harga Tertinggi*.
- **Direktori Venue Akustik (`#venues`):** Profil venue pilihan beserta kapasitas, skor akustik, dan filter cepat jadwal konser per kota.
- **Komentar & Kepuasan Pengguna (`#komentar`):** Marquee interaktif 2 baris (baris atas bergerak ke kiri, baris bawah bergerak ke kanan) dengan fitur *drag/swipe*, tombol `← Kiri`, `Kanan →`, `Balik Arah`, dan `Jeda / Putar`.
- **Section Kode Promo (`#promo`):** Kartu promo di bagian bawah halaman dengan fitur salin satu klik (`COKLAT10` untuk diskon 10%) yang langsung terhubung ke perhitungan checkout.

### 3.2 Autentikasi & Manajemen Sesi Terpadu
- **Halaman penuh (`/sign-in`, `/sign-up`, `/reset-password`, `/verify-email`, `/accept-invite`) & Modal Cepat (`AuthPopupModal`):**
  - Mendukung login/registrasi Email + OTP, Lupa Kata Sandi 3 langkah, dan Google OAuth (`/auth/callback`).
  - Terintegrasi langsung ke backend (`/api/auth/*`) dengan *automatic token rotation*, serta mendukung *fallback* akun lokal yang mulus saat berjalan mandiri (*standalone*) untuk semua peran (Customer, Admin, Organizer, Staff) tanpa perlu mode demo.
- **Sinkronisasi Identitas Tunggal:** Status login di modal maupun halaman penuh tersinkronisasi ke satu *session store* yang sama.

### 3.3 Detail Konser, Pemilihan Zona & Alur Checkout
- **Halaman Detail Konser (`/user/events/[id]`) & Modal Cepat:**
  - Informasi lengkap: poster, sinopsis, *lineup*, rundown jam buka gerbang, lokasi venue, promotor, dan tombol simpan ke Wishlist (`❤️`).
  - **Interactive Stage & Tier Selector:** Visualisasi posisi panggung dan pilihan tier tiket (*VIP Lounge*, *Festival Pit*, *Balcony Seated*) beserta sisa kuota nyata.
- **Checkout & Pembayaran (`/user/checkout`):**
  - Batas maksimal 4 tiket per transaksi, *auto-fill* nama & email dari profil pengguna, validasi kode promo (`COKLAT10`), rincian biaya layanan 5% secara transparan, serta pilihan metode pembayaran (*QRIS*, *Virtual Account*, *Kartu Kredit*).
  - Saat pembayaran dikonfirmasi, pesanan dan E-Ticket ber-QR unik langsung diterbitkan ke store terpadu.

### 3.4 Area Pengguna (*Customer Workspace*)
- **Beranda Akun (`/user/homepage`) & Katalog (`/user/events`):** Eksplorasi konser terpersonalisasi dengan akses cepat ke tiket mendatang.
- **E-Ticket Saya (`/user/tickets` & `/user/tickets/[id]`):** Kartu E-Ticket bergaya *collectible boarding pass* coklat-krem lengkap dengan QR Code SVG unik, kode seri (`CG-2026-XXXX`), status tiket (*Aktif*, *Sudah Check-In*, *Dibatalkan*), dan tampilan siap cetak (*print-friendly*).
- **Pesanan Saya (`/user/orders` & `/user/orders/[id]`):** Riwayat transaksi lengkap, status pembayaran, rincian invoice, dan aksi unduh/lihat tiket.
- **Wishlist (`/user/wishlist`):** Daftar konser favorit yang disimpan pengguna dengan filter kategori dan tombol beli langsung.
- **Notifikasi (`/user/notifications`) & Bantuan (`/user/help`, `/user/feedback`):** Pengingat jadwal konser, konfirmasi transaksi, ulasan kepuasan, serta pengajuan tiket bantuan pelanggan.
- **Profil & Keamanan (`/user/profile`, `/user/settings`, `/user/security`):** Pembaruan nama & foto profil (terhubung API multipart), ubah kata sandi, dan kelola sesi perangkat aktif.

### 3.5 Scanner Tiket Petugas (`/staff/scanner`)
- Pemindaian QR E-Ticket menggunakan kamera perangkat atau input manual nomor seri tiket (`CG-2026-...`).
- Validasi instan terhadap store tiket terpadu: mendeteksi tiket **Valid** (langsung menandai waktu check-in), **Sudah Dipakai** (*duplicate scan protection*), atau **Tidak Ditemukan / Dibatalkan**.
- Ringkasan jumlah penonton yang sudah check-in per konser dan riwayat pemindaian terbaru.

### 3.6 Workspace Organizer (`/organizer`)
- Dashboard ringkas promotor untuk melihat daftar acara milik organizer, membuat pengajuan acara baru ke Admin, memantau kuota tiket terjual, dan mengundang petugas lapangan (*staff*).

### 3.7 Dashboard Admin (`/admin/dashboard/*`)
- **Overview (`/admin/dashboard`):** Kartu KPI utama (Total Pendapatan, Tiket Terjual, Konser Aktif, Menunggu Persetujuan), grafik tren penjualan, dan aktivitas terbaru.
- **Manajemen Konser & Persetujuan (`/concerts`, `/events/approval`, `/events/categories`):** Tambah/ubah jadwal konser, setujui atau tolak pengajuan acara promotor beserta catatan review, serta kelola kategori/genre musik.
- **Keuangan (`/finance/transactions`, `/finance/payouts`, `/finance/reports`):** Daftar transaksi tiket lengkap dengan detail per ID, pencairan dana promotor (*payouts*), dan ringkasan laporan pendapatan.
- **Pengguna & Undangan (`/users`, `/users/promoters`, `/invitations`):** Kelola akun pengguna, ubah peran/status aktif, filter khusus promotor/organizer, serta kirim undangan akun baru via email/tautan aktivasi.
- **Sistem & Bantuan (`/system/help`, `/system/settings`, `/profile`, `/settings`):** Penanganan tiket keluhan pengguna, pengaturan biaya layanan platform, serta profil & keamanan akun admin.

---

## 4. Standar Desain & Sistem UI Terpadu

| Kategori | Token / Standar | Nilai Utama | Penggunaan |
| :--- | :--- | :--- | :--- |
| **Background** | `--bg-cream-primary` / `--bg-cream-secondary` | `#FAF6F0` / `#F3ECE1` | Latar halaman utama, sidebar, permukaan kartu sekunder |
| **Card Surface** | `--bg-cream-card` | `#FFFDF9` | Kartu konser, tabel admin, form input, modal |
| **Primary Ink** | `--brown-espresso` / `--brown-cocoa` | `#2A1C14` / `#4A3426` | Teks utama, tombol primer, sidebar aktif, footer, kartu aksen gelap |
| **Accent** | `--accent-caramel` / `--accent-terracotta` / `--accent-gold` | `#B87A4B` / `#9A5530` / `#D4A977` | Highlight interaktif, rating bintang, badge VIP, aksen harga |
| **Status** | `--status-sage` / `--accent-terracotta` | `#5A6E4C` / `#9A5530` | Status *Tersedia / Berhasil / Aktif* vs *Hampir Habis / Perlu Tindakan* |
| **Tipografi** | `Playfair Display`, `Plus Jakarta Sans`, `JetBrains Mono` | Serif / Sans / Mono | Judul editorial, teks antarmuka & tabel, serta kode tiket & nominal IDR |
| **Brand Asset** | `/image/Logo.png` | PNG Transparan | Header publik, UserNavbar, AdminSidebar, AuthHeader, Loader, & Favicon |

---

## 5. Kebutuhan Non-Fungsional & Kualitas Kode

1. **Zero Demo Artifacts:** Tidak boleh ada query `?preview=demo`, `sessionStorage.concertgo_demo_preview`, teks *"Mode demo"*, atau komponen ganda demo vs non-demo di kode produksi.
2. **Responsivitas Penuh:** Seluruh halaman publik, area user, scanner staff, dan tabel admin mendukung layar Mobile (`360px+`), Tablet (`768px+`), dan Desktop (`1280px+`) tanpa *horizontal overflow*.
3. **Aksesibilitas:** Kontras teks minimal WCAG AA (`>= 4.5:1`), atribut `aria-label` pada kontrol ikon, navigasi keyboard (`Escape` menutup modal/drawer), serta penghormatan `prefers-reduced-motion`.
4. **Kualitas Build:** Lulus 100% `tsc --noEmit`, `eslint`, dan `next build` tanpa error maupun kode mati (*dead code*).
