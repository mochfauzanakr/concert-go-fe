export type IndonesianGenre =
  | "Pop Indonesia"
  | "Dangdut & Koplo"
  | "Indie & Folk"
  | "Rock & Alternatif"
  | "Jazz & Soul"
  | "R&B & Hip-Hop"
  | "Orkestra & Etnik Nusantara"
  | "EDM & Elektronik";

export const INDONESIAN_GENRES: IndonesianGenre[] = [
  "Pop Indonesia",
  "Dangdut & Koplo",
  "Indie & Folk",
  "Rock & Alternatif",
  "Jazz & Soul",
  "R&B & Hip-Hop",
  "Orkestra & Etnik Nusantara",
  "EDM & Elektronik",
];

export const CURATED_CITIES = [
  "Jakarta",
  "Bandung",
  "Yogyakarta",
  "Solo",
  "Surabaya",
  "Bali",
  "Semarang",
  "Malang",
  "Medan",
] as const;

export type CuratedStageTier = {
  id: "vip" | "fest" | "balc";
  name: string;
  zoneDesc: string;
  price: number;
  remaining: number;
};

export type CuratedConcert = {
  id: string;
  title: string;
  artist: string;
  genre: IndonesianGenre;
  city: string;
  venue: string;
  address: string;
  dateISO: string;
  day: string;
  month: string;
  displayDate: string;
  timeRange: string;
  image: string;
  imagePos: string;
  status: "available" | "low" | "vip";
  statusLabel: "Tersedia" | "Hampir Habis" | "VIP Terbatas";
  featured?: boolean;
  synopsis: string;
  promoter: string;
  lineup: string[];
  tiers: CuratedStageTier[];
};

const MONTH_ID = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MEI",
  "JUN",
  "JUL",
  "AGU",
  "SEP",
  "OKT",
  "NOV",
  "DES",
];

const MONTH_SHORT_ID = [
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

type ConcertSeed = Omit<
  CuratedConcert,
  "day" | "month" | "displayDate" | "tiers" | "statusLabel"
> & {
  vipName?: string;
  vipDesc?: string;
  festName?: string;
  festDesc?: string;
  balcName?: string;
  balcDesc?: string;
  prices: [number, number, number]; // [vip, fest, balc]
  remaining: [number, number, number];
};

function buildConcert(seed: ConcertSeed): CuratedConcert {
  const [year, monthRaw, dayRaw] = seed.dateISO.split("-");
  const monthIdx = Math.max(0, Math.min(11, Number(monthRaw) - 1));
  const day = dayRaw.padStart(2, "0");
  const month = MONTH_ID[monthIdx];
  const displayDate = `${day} ${MONTH_SHORT_ID[monthIdx]} ${year}`;
  const statusLabel: CuratedConcert["statusLabel"] =
    seed.status === "low"
      ? "Hampir Habis"
      : seed.status === "vip"
        ? "VIP Terbatas"
        : "Tersedia";

  return {
    id: seed.id,
    title: seed.title,
    artist: seed.artist,
    genre: seed.genre,
    city: seed.city,
    venue: seed.venue,
    address: seed.address,
    dateISO: seed.dateISO,
    day,
    month,
    displayDate,
    timeRange: seed.timeRange,
    image: seed.image,
    imagePos: seed.imagePos,
    status: seed.status,
    statusLabel,
    featured: seed.featured,
    synopsis: seed.synopsis,
    promoter: seed.promoter,
    lineup: seed.lineup,
    tiers: [
      {
        id: "vip",
        name: seed.vipName || "Espresso VIP Lounge",
        zoneDesc:
          seed.vipDesc ||
          "Baris depan panggung + jalur masuk prioritas & suvenir edisi kurasi",
        price: seed.prices[0],
        remaining: seed.remaining[0],
      },
      {
        id: "fest",
        name: seed.festName || "Caramel Festival Pit",
        zoneDesc:
          seed.festDesc ||
          "Area utama dengan keseimbangan tata suara terbaik di depan panggung",
        price: seed.prices[1],
        remaining: seed.remaining[1],
      },
      {
        id: "balc",
        name: seed.balcName || "Cream Balcony Seated",
        zoneDesc:
          seed.balcDesc ||
          "Kursi bernomor santai dengan sudut pandang panggung menyeluruh",
        price: seed.prices[2],
        remaining: seed.remaining[2],
      },
    ],
  };
}

const CONCERT_SEEDS: ConcertSeed[] = [
  // =========================================================================
  // 1–9: Konser Unggulan Awal (ID dipertahankan agar sinkron dengan favorit)
  // =========================================================================
  {
    id: "maliq-espresso-night",
    title: "Maliq & D'Essentials: Espresso Acoustic Night",
    artist: "Maliq & D'Essentials",
    genre: "Jazz & Soul",
    city: "Jakarta",
    venue: "Teater Salihara",
    address: "Jl. Salihara No.16, Pasar Minggu, Jakarta Selatan",
    dateISO: "2026-12-19",
    timeRange: "19:30 – 22:00 WIB",
    image: "/assets/concert-jazz.jpg",
    imagePos: "center center",
    status: "vip",
    featured: true,
    synopsis:
      "Sesi akustik intim dalam balutan pencahayaan amber hangat. Aransemen ulang lagu-lagu klasik Maliq & D'Essentials dengan sentuhan brass dan Rhodes piano.",
    promoter: "Salihara Live Curation",
    lineup: ["Maliq & D'Essentials", "Sore Quartet", "Salihara Brass Section"],
    vipName: "Espresso VIP Lounge",
    vipDesc: "Baris depan panggung + welcome artisan coffee & vinyl poster",
    festName: "Caramel Festival Pit",
    festDesc: "Area berdiri tengah dengan akustik optimal",
    balcName: "Cream Balcony Seated",
    balcDesc: "Kursi bernomor lantai atas dengan pandangan menyeluruh",
    prices: [950000, 620000, 450000],
    remaining: [12, 48, 34],
  },
  {
    id: "so7-kisah-klasik",
    title: "Sheila On 7: Kisah Klasik Malam Hangat",
    artist: "Sheila On 7",
    genre: "Pop Indonesia",
    city: "Yogyakarta",
    venue: "Pendopo Art Space",
    address: "Jl. Ringroad Selatan, Bantul, Yogyakarta",
    dateISO: "2026-12-21",
    timeRange: "19:00 – 21:45 WIB",
    image: "/assets/hero-concert.jpg",
    imagePos: "center center",
    status: "low",
    featured: true,
    synopsis:
      "Pulang ke rumah di Yogyakarta: konser nostalgik Sheila On 7 dalam tata panggung kayu hangat dengan kapasitas eksklusif.",
    promoter: "507 Swara Nusantara",
    lineup: ["Sheila On 7", "Jikustik Acoustic Opening"],
    vipName: "Espresso Pejantan Tangguh VIP",
    vipDesc: "Kursi depan panggung + merchandise edisi khusus Jogja",
    festName: "Caramel Sahabat Sejati Pit",
    festDesc: "Area berdiri utama menghadap panggung",
    balcName: "Cream Serambi Seated",
    balcDesc: "Kursi santai serambi kayu bernomor",
    prices: [980000, 550000, 380000],
    remaining: [8, 22, 19],
  },
  {
    id: "denny-caknan-ambyar",
    title: "Malam Ambyar Berkelas: Kartonyono & Keroncong Koplo",
    artist: "Denny Caknan & Guyon Waton",
    genre: "Dangdut & Koplo",
    city: "Solo",
    venue: "Taman Balekambang Amphitheater",
    address: "Jl. Balekambang No.1, Manahan, Surakarta",
    dateISO: "2026-12-23",
    timeRange: "19:30 – 22:30 WIB",
    image: "/assets/concert-koplo-fest.jpg",
    imagePos: "center center",
    status: "available",
    featured: true,
    synopsis:
      "Perpaduan syahdu pop Jawa, ketipung koplo hangat, dan iringan tiup brass di ruang terbuka bersejarah kota Solo.",
    promoter: "DC Musik & Surakarta Heritage",
    lineup: ["Denny Caknan", "Guyon Waton", "Orkes Keroncong Muda Solo"],
    vipName: "Espresso VIP Sofa",
    vipDesc: "Area duduk terdepan + sajian wedang rempah khas Solo",
    festName: "Caramel Festival Joget",
    festDesc: "Area lantai depan panggung untuk bernyanyi bersama",
    balcName: "Cream Tribun Taman",
    balcDesc: "Tribun batu berundak dengan pandangan lega",
    prices: [650000, 320000, 210000],
    remaining: [24, 85, 64],
  },
  {
    id: "nadin-senja-folk",
    title: "Malam Akustik Senja: Rayuan Perempuan",
    artist: "Nadin Amizah & Dere",
    genre: "Indie & Folk",
    city: "Bandung",
    venue: "NuArt Sculpture Amphitheater",
    address: "Jl. Setraduta Raya No.L6, Sarijadi, Bandung",
    dateISO: "2026-12-25",
    timeRange: "18:30 – 21:15 WIB",
    image: "/assets/concert-indie-folk.jpg",
    imagePos: "center center",
    status: "low",
    featured: true,
    synopsis:
      "Pertunjukan folk puitis di amphitheater terbuka Bandung dikelilingi patung tembaga dan lampu taman bernuansa coklat senja.",
    promoter: "Sorai & Tiga Dua Satu",
    lineup: ["Nadin Amizah", "Dere", "String Ensemble Bandung"],
    vipName: "Espresso VIP Lounge",
    vipDesc: "Kursi bantal terdepan + buku lirik bertanda tangan",
    festName: "Caramel Amphitheater",
    festDesc: "Area duduk bertingkat batu alam",
    balcName: "Cream Lawn Terrace",
    balcDesc: "Area teras rumput belakang dengan selimut piknik",
    prices: [780000, 480000, 350000],
    remaining: [6, 19, 25],
  },
  {
    id: "erwin-gutawa-nusantara",
    title: "Simfoni Tanah Air: Orkestra & Gamelan Kontemporer",
    artist: "Erwin Gutawa Orchestra",
    genre: "Orkestra & Etnik Nusantara",
    city: "Jakarta",
    venue: "Aula Simfonia Jakarta",
    address: "Jl. Industri Blok B14 Kav. 1, Kemayoran, Jakarta Pusat",
    dateISO: "2026-12-27",
    timeRange: "19:00 – 21:30 WIB",
    image: "/assets/concert-orchestra.jpg",
    imagePos: "center center",
    status: "available",
    featured: true,
    synopsis:
      "70 musisi orkestra berkolaborasi dengan ensambel gamelan Jawa, sasando NTT, dan suling Sunda di aula akustik berpanel kayu walnut.",
    promoter: "EG Productions Indonesia",
    lineup: [
      "Erwin Gutawa Orchestra",
      "Ensambel Gamelan Kontemporer",
      "Isyana Sarasvati (Guest Soprano)",
    ],
    vipName: "Espresso Royal Box",
    vipDesc: "Balkon kehormatan tengah + buku program kuratorial",
    festName: "Caramel Stalls Seated",
    festDesc: "Kursi lantai utama jarak menengah",
    balcName: "Cream Choir Gallery",
    balcDesc: "Kursi galeri atas dengan resonansi orkestra utuh",
    prices: [1250000, 820000, 540000],
    remaining: [18, 64, 52],
  },
  {
    id: "barasuara-feast-rock",
    title: "Ruang Kayu: Energi Rock & Alternatif Set",
    artist: "Barasuara & .Feast",
    genre: "Rock & Alternatif",
    city: "Jakarta",
    venue: "Bengkel Space SCBD",
    address: "Kawasan SCBD Lot 14, Kebayoran Baru, Jakarta Selatan",
    dateISO: "2026-12-30",
    timeRange: "19:30 – 22:30 WIB",
    image: "/assets/concert-rock-live.jpg",
    imagePos: "center center",
    status: "available",
    featured: true,
    synopsis:
      "Kolaborasi panggung penuh intensitas dari dua unit rock alternatif terbaik Indonesia dengan tata lampu warm tungsten ikonik.",
    promoter: "Sun Eater & Juni Concert",
    lineup: ["Barasuara", ".Feast", "Kunto Aji (Special Set)"],
    vipName: "Espresso Elevated Deck",
    vipDesc: "Dek samping panggung bebas halangan + fast track",
    festName: "Caramel Rock Pit",
    festDesc: "Area lantai utama dekat barikade panggung",
    balcName: "Cream Rear Mezzanine",
    balcDesc: "Area lantai dua dengan bar minuman hangat",
    prices: [720000, 460000, 360000],
    remaining: [28, 90, 44],
  },
  {
    id: "tulus-teddy-rnb",
    title: "Brown Sugar Session: Warm R&B & Hip-Hop Soul",
    artist: "Teddy Adhitya & Tuan Tigabelas",
    genre: "R&B & Hip-Hop",
    city: "Surabaya",
    venue: "Ciputra Hall Surabaya",
    address: "Puri Widya Kencana, CitraLand, Surabaya",
    dateISO: "2027-01-08",
    timeRange: "19:30 – 22:00 WIB",
    image: "/assets/concert-rnb-soul.jpg",
    imagePos: "center center",
    status: "vip",
    featured: true,
    synopsis:
      "Groove R&B lembut berpadu dengan rima hip-hop sadar sosial ditemani live band penuh dan seksi horn hangat.",
    promoter: "Westwew & Warm Groove Live",
    lineup: ["Teddy Adhitya", "Tuan Tigabelas", "Surabaya Soul Horns"],
    vipName: "Espresso Groove Lounge",
    vipDesc: "Baris A–C tengah + sesi sapa usai acara",
    festName: "Caramel Floor Groove",
    festDesc: "Area tengah auditorium akustik",
    balcName: "Cream Upper Tier",
    balcDesc: "Balkon atas bernomor kursi",
    prices: [850000, 520000, 360000],
    remaining: [11, 47, 55],
  },
  {
    id: "dipha-weird-genius-edm",
    title: "Sunset Terakota: Nusantara Electronic Live",
    artist: "Dipha Barus & Weird Genius",
    genre: "EDM & Elektronik",
    city: "Bali",
    venue: "Uluwatu Cliff Pavilion",
    address: "Jl. Raya Uluwatu Pecatu, Kuta Selatan, Bali",
    dateISO: "2027-01-14",
    timeRange: "17:30 – 22:00 WITA",
    image: "/assets/concert-rock-live.jpg",
    imagePos: "center 30%",
    status: "low",
    featured: true,
    synopsis:
      "Set elektronik organik saat matahari terbenam di tebing Uluwatu, memadukan synthesizer modern dengan sampel vokal dan perkusi Nusantara.",
    promoter: "Pon Your Tone & Island Echo",
    lineup: ["Dipha Barus", "Weird Genius", "Monica Karina"],
    vipName: "Espresso Cliff Cabana",
    vipDesc: "Area sofa tebing privat menghadap panggung & laut",
    festName: "Caramel Sunset Deck",
    festDesc: "Dek kayu utama lantai dansa sore-malam",
    balcName: "Cream Garden Lounge",
    balcDesc: "Teras taman belakang bernuansa santai",
    prices: [1150000, 640000, 450000],
    remaining: [7, 23, 31],
  },
  {
    id: "feel-koplo-bandung",
    title: "Feel Koplo: Pesta Rakyat Espresso Club",
    artist: "Feel Koplo & Lalahuta",
    genre: "Dangdut & Koplo",
    city: "Bandung",
    venue: "Laswi Heritage Hall",
    address: "Jl. Sukabumi No.20, Kacapiring, Bandung",
    dateISO: "2027-01-18",
    timeRange: "20:00 – 22:45 WIB",
    image: "/assets/concert-koplo-fest.jpg",
    imagePos: "left center",
    status: "available",
    synopsis:
      "Remix lagu-lagu hits Indonesia dalam balutan elektronik dangdut-koplo modern di gedung cagar budaya bernuansa kolonial hangat.",
    promoter: "Koplo Heritage Collective",
    lineup: ["Feel Koplo", "Lalahuta", "DJ Dangdut Klasik"],
    vipName: "Espresso Heritage Balcony",
    vipDesc: "Balkon privat lantai atas + minuman spesial",
    festName: "Caramel Dance Floor",
    festDesc: "Area lantai utama gedung heritage",
    balcName: "Cream Wing Area",
    balcDesc: "Area sayap kanan-kiri gedung",
    prices: [580000, 295000, 225000],
    remaining: [19, 76, 42],
  },

  // =========================================================================
  // 10–36: 27 Konser Kurasi Tambahan (Total tepat 36 Konser Musik Indonesia)
  // =========================================================================
  {
    id: "tulus-monokrom-intimate",
    title: "Tulus: Tur Manusia & Sesi Akustik Ruang Kayu",
    artist: "Tulus",
    genre: "Pop Indonesia",
    city: "Jakarta",
    venue: "Teater Jakarta TIM",
    address: "Jl. Cikini Raya No.73, Menteng, Jakarta Pusat",
    dateISO: "2027-01-21",
    timeRange: "19:30 – 21:45 WIB",
    image: "/assets/concert-pop-stage.jpg",
    imagePos: "center center",
    status: "low",
    synopsis:
      "Malam penuh kedekatan bersama Tulus dalam format ansambel akustik dan string kuartet. Seluruh nomor pilihan dari Monokrom hingga Manusia dibawakan utuh.",
    promoter: "TulusCompany Live",
    lineup: ["Tulus", "Ari Renaldi Ensemble", "Cikini String Quartet"],
    prices: [1150000, 740000, 490000],
    remaining: [9, 26, 18],
  },
  {
    id: "raisa-malam-purnama",
    title: "Raisa: Malam Purnama Piano & Strings",
    artist: "Raisa",
    genre: "Pop Indonesia",
    city: "Bandung",
    venue: "Gedung Merdeka Heritage Hall",
    address: "Jl. Asia Afrika No.65, Sumur Bandung, Bandung",
    dateISO: "2027-01-24",
    timeRange: "19:00 – 21:30 WIB",
    image: "/assets/concert-pop-stage.jpg",
    imagePos: "right center",
    status: "vip",
    synopsis:
      "Konser solo Raisa bertema balada piano dan gesekan biola di aula bersejarah Asia Afrika dengan pencahayaan lilin hangat.",
    promoter: "Juni Concert Indonesia",
    lineup: ["Raisa", "Marco Steffiano Piano Trio"],
    prices: [1080000, 680000, 460000],
    remaining: [10, 42, 37],
  },
  {
    id: "yura-yunita-tutur-batin",
    title: "Yura Yunita: Pertunjukan Tutur Batin Sunda",
    artist: "Yura Yunita",
    genre: "Pop Indonesia",
    city: "Semarang",
    venue: "Gedung Marabunta Kota Lama",
    address: "Jl. Cendrawasih No.23, Kota Lama, Semarang",
    dateISO: "2027-01-27",
    timeRange: "19:30 – 22:00 WIB",
    image: "/assets/hero-concert.jpg",
    imagePos: "left center",
    status: "available",
    synopsis:
      "Pertunjukan teatrikal penuh emosi oleh Yura Yunita dengan sentuhan kecapi Sunda dan aransemen brass di bangunan kolonial Kota Lama.",
    promoter: "Merakit Swara",
    lineup: ["Yura Yunita", "Grup Kecapi Parahyangan"],
    prices: [860000, 520000, 340000],
    remaining: [22, 68, 54],
  },
  {
    id: "mahalini-rizky-duet",
    title: "Mahalini & Rizky Febian: Harmoni Dua Jiwa",
    artist: "Mahalini & Rizky Febian",
    genre: "Pop Indonesia",
    city: "Surabaya",
    venue: "Balai Pemuda Cultural Hall",
    address: "Jl. Gubernur Suryo No.15, Embong Kaliasin, Surabaya",
    dateISO: "2027-01-30",
    timeRange: "19:00 – 21:45 WIB",
    image: "/assets/concert-pop-stage.jpg",
    imagePos: "left center",
    status: "available",
    synopsis:
      "Panggung duet romantis penuh kehangatan yang menghadirkan deretan hit balada pop Indonesia dalam aransemen live band eksklusif.",
    promoter: "RFAS & Star Media Live",
    lineup: ["Mahalini", "Rizky Febian", "Surabaya Acoustic Opening"],
    prices: [920000, 560000, 390000],
    remaining: [25, 74, 60],
  },
  {
    id: "fourtwnty-zona-nyaman",
    title: "Fourtwnty: Zona Nyaman Senja di Kebun Raya",
    artist: "Fourtwnty",
    genre: "Indie & Folk",
    city: "Malang",
    venue: "Taman Krida Budaya Amphitheater",
    address: "Jl. Soekarno Hatta No.7, Lowokwaru, Malang",
    dateISO: "2027-02-02",
    timeRange: "18:00 – 21:00 WIB",
    image: "/assets/concert-indie-folk.jpg",
    imagePos: "right center",
    status: "available",
    synopsis:
      "Udara sejuk Malang berpadu petikan gitar akustik Fourtwnty di panggung terbuka beratap langit senja dan lampu bohlam vintage.",
    promoter: "4.20 Society & Malang Folks",
    lineup: ["Fourtwnty", "Coldiac Acoustic Set"],
    prices: [680000, 390000, 260000],
    remaining: [30, 82, 71],
  },
  {
    id: "danilla-erk-malam-puisi",
    title: "Danilla & Efek Rumah Kaca: Malam Puisi & Distorsi Lembut",
    artist: "Danilla & Efek Rumah Kaca",
    genre: "Indie & Folk",
    city: "Yogyakarta",
    venue: "Societet Militair Taman Budaya",
    address: "Jl. Sriwedani No.1, Gondomanan, Yogyakarta",
    dateISO: "2027-02-05",
    timeRange: "19:30 – 22:15 WIB",
    image: "/assets/concert-indie-folk.jpg",
    imagePos: "left center",
    status: "vip",
    synopsis:
      "Dua ikon musik independen Indonesia berbagi panggung dalam set akustik-elektrik bernuansa muram hangat di teater klasik Yogyakarta.",
    promoter: "Lagoras & TBY Stage",
    lineup: ["Danilla Riyadi", "Efek Rumah Kaca", "Fajar Merah"],
    prices: [760000, 450000, 310000],
    remaining: [14, 46, 39],
  },
  {
    id: "pamungkas-birdy-unplugged",
    title: "Pamungkas: Birdy & Flying Solo Unplugged",
    artist: "Pamungkas",
    genre: "Indie & Folk",
    city: "Jakarta",
    venue: "Gedung Kesenian Jakarta",
    address: "Jl. Gedung Kesenian No.1, Pasar Baru, Jakarta Pusat",
    dateISO: "2027-02-07",
    timeRange: "19:30 – 22:00 WIB",
    image: "/assets/hero-concert.jpg",
    imagePos: "right center",
    status: "low",
    synopsis:
      "Format tanpa sekat: Pamungkas membawakan katalog terbaiknya bersama grand piano dan gitar akustik di panggung warisan budaya Pasar Baru.",
    promoter: "Maspam Records Live",
    lineup: ["Pamungkas", "The PeoplePeople Acoustic"],
    prices: [890000, 540000, 380000],
    remaining: [7, 21, 16],
  },
  {
    id: "sal-priadi-feby-putri",
    title: "Sal Priadi & Feby Putri: Gala Bunga Matahari",
    artist: "Sal Priadi & Feby Putri",
    genre: "Indie & Folk",
    city: "Solo",
    venue: "Lokanantha Music Park",
    address: "Jl. Ahmad Yani No.387, Kerten, Laweyan, Surakarta",
    dateISO: "2027-02-10",
    timeRange: "18:30 – 21:30 WIB",
    image: "/assets/concert-indie-folk.jpg",
    imagePos: "center 35%",
    status: "available",
    synopsis:
      "Perayaan lirik puitis dan olah vokal syahdu di kompleks studio rekaman pertama Indonesia, Lokananta Solo.",
    promoter: "Orang Pertunjukan & Lokananta Live",
    lineup: ["Sal Priadi", "Feby Putri", "Teater Tari Surakarta"],
    prices: [740000, 440000, 290000],
    remaining: [26, 65, 58],
  },
  {
    id: "indra-lesmana-quartet",
    title: "Indra Lesmana Quartet: Bali Midnight Jazz",
    artist: "Indra Lesmana Quartet",
    genre: "Jazz & Soul",
    city: "Bali",
    venue: "ARMA Museum Wooden Pavilion",
    address: "Jl. Raya Pengosekan, Ubud, Gianyar, Bali",
    dateISO: "2027-02-12",
    timeRange: "19:30 – 22:00 WITA",
    image: "/assets/concert-jazz.jpg",
    imagePos: "left center",
    status: "vip",
    synopsis:
      "Improvisasi jazz kelas dunia dari maestro Indra Lesmana di paviliun kayu terbuka Ubud dengan nuansa malam tropis yang tenang.",
    promoter: "Mostly Jazz Bali",
    lineup: ["Indra Lesmana", "Eva Celia (Special Vocal)", "Ubud Jazz Trio"],
    prices: [1100000, 690000, 480000],
    remaining: [10, 38, 32],
  },
  {
    id: "tompi-tribute-soul",
    title: "Tompi & Friends: Malam Jazz Kopi & Nostalgia",
    artist: "Tompi & Barry Likumahuwa",
    genre: "Jazz & Soul",
    city: "Jakarta",
    venue: "Soehanna Hall Energy Building",
    address: "SCBD Lot 11A, Jl. Jend. Sudirman, Jakarta Selatan",
    dateISO: "2027-02-14",
    timeRange: "20:00 – 22:30 WIB",
    image: "/assets/concert-jazz.jpg",
    imagePos: "right center",
    status: "low",
    synopsis:
      "Perpaduan vokal scat khas Tompi dengan groove bass hangat Barry Likumahuwa untuk merayakan malam kasih sayang penuh soul.",
    promoter: "T-Space Live Curation",
    lineup: ["Tompi", "Barry Likumahuwa & The Rhythm Service"],
    prices: [1050000, 660000, 470000],
    remaining: [6, 18, 24],
  },
  {
    id: "andien-kinanti-lounge",
    title: "Andien: Kinanti Warm Swing & Bossa Nova",
    artist: "Andien",
    genre: "Jazz & Soul",
    city: "Bandung",
    venue: "Selasar Sunaryo Art Space",
    address: "Jl. Bukit Pakar Timur No.100, Cimenyan, Bandung",
    dateISO: "2027-02-17",
    timeRange: "18:45 – 21:15 WIB",
    image: "/assets/concert-rnb-soul.jpg",
    imagePos: "left center",
    status: "available",
    synopsis:
      "Suasana bukit Dago Pakar yang sejuk ditemani alunan swing, bossa nova, dan jazz pop klasik oleh Andien bersama big-band mini.",
    promoter: "Selasar Live & Kinanti",
    lineup: ["Andien", "Nikita Dompas Quartet"],
    prices: [880000, 540000, 390000],
    remaining: [20, 56, 44],
  },
  {
    id: "mocca-white-shoes",
    title: "Mocca & White Shoes: Vintage Vinyl Soiree",
    artist: "Mocca & White Shoes & The Couples Company",
    genre: "Jazz & Soul",
    city: "Yogyakarta",
    venue: "Jogja National Museum Courtyard",
    address: "Jl. Prof. DR. Ki Amri Yahya No.1, Wirobrajan, Yogyakarta",
    dateISO: "2027-02-20",
    timeRange: "19:00 – 22:00 WIB",
    image: "/assets/concert-jazz.jpg",
    imagePos: "center 30%",
    status: "available",
    synopsis:
      "Pesta musik retro 60-an, swing ceria, dan pop sinematik dari dua band paling ikonik di skena indie-jazz Nusantara.",
    promoter: "Swinging Friends & JNM Bloc",
    lineup: ["Mocca", "White Shoes & The Couples Company", "Vinyl Selector Jogja"],
    prices: [690000, 395000, 275000],
    remaining: [28, 78, 62],
  },
  {
    id: "ndx-aka-semarang-night",
    title: "NDX A.K.A.: Hip-Hop Dangdut Kota Lama Session",
    artist: "NDX A.K.A.",
    genre: "Dangdut & Koplo",
    city: "Semarang",
    venue: "Oudetrap Amphitheater Kota Lama",
    address: "Jl. Taman Srigunting No.3, Tanjung Mas, Semarang",
    dateISO: "2027-02-22",
    timeRange: "19:30 – 22:30 WIB",
    image: "/assets/concert-koplo-fest.jpg",
    imagePos: "right center",
    status: "available",
    synopsis:
      "Energi hip-hop dangdut penuh kebersamaan di jantung Kota Lama Semarang dengan tata suara hangat dan area penonton terkurasi.",
    promoter: "Familia Live Semarang",
    lineup: ["NDX A.K.A.", "Aftershine", "Semarang Percussion Crew"],
    prices: [540000, 280000, 195000],
    remaining: [32, 95, 78],
  },
  {
    id: "happy-asmara-gilga",
    title: "Happy Asmara & Gilga Sahid: Romansa Koplo Jawa Timur",
    artist: "Happy Asmara & Gilga Sahid",
    genre: "Dangdut & Koplo",
    city: "Surabaya",
    venue: "Dyandra Convention Grand Stage",
    address: "Jl. Basuki Rahmat No.93-105, Embong Kaliasin, Surabaya",
    dateISO: "2027-02-25",
    timeRange: "19:00 – 22:15 WIB",
    image: "/assets/concert-koplo-fest.jpg",
    imagePos: "center 35%",
    status: "low",
    synopsis:
      "Kolaborasi istimewa dua bintang pop-koplo Jawa Timur dalam format orkestra kendang modern dan tata cahaya amber megah.",
    promoter: "RC Music & Jatim Live",
    lineup: ["Happy Asmara", "Gilga Sahid & Gildcoustic"],
    prices: [620000, 340000, 230000],
    remaining: [9, 27, 30],
  },
  {
    id: "mr-jono-joni-malang",
    title: "Mr. Jono & Joni: Goyang Hangat Malang Heritage",
    artist: "Mr. Jono & Joni feat. Masdddho",
    genre: "Dangdut & Koplo",
    city: "Malang",
    venue: "Gajayana Heritage Courtyard",
    address: "Jl. Semeru No.5, Kauman, Klojen, Malang",
    dateISO: "2027-02-28",
    timeRange: "19:30 – 22:30 WIB",
    image: "/assets/concert-koplo-fest.jpg",
    imagePos: "center 65%",
    status: "available",
    synopsis:
      "Malam penuh tawa dan goyangan koplo kontemporer bersama Mr. Jono & Joni dalam suasana festival butik khas kota Malang.",
    promoter: "Koplo Kolektif Nusantara",
    lineup: ["Mr. Jono & Joni", "Masdddho", "Orkes Malang Tempo Doeloe"],
    prices: [520000, 275000, 185000],
    remaining: [35, 88, 70],
  },
  {
    id: "hindia-lomba-sihir",
    title: "Hindia & Lomba Sihir: Lagipula Hidup Akan Berakhir Live",
    artist: "Hindia & Lomba Sihir",
    genre: "Rock & Alternatif",
    city: "Bandung",
    venue: "Eldorado Concert Hall",
    address: "Jl. Dr. Setiabudi No.438, Ledeng, Bandung",
    dateISO: "2027-03-03",
    timeRange: "19:00 – 22:15 WIB",
    image: "/assets/concert-rock-live.jpg",
    imagePos: "left center",
    status: "low",
    synopsis:
      "Pertunjukan penuh energi dan refleksi dari Hindia bersama Lomba Sihir dengan tata panggung sinematik bernuansa tembaga hangat.",
    promoter: "Sun Eater Live",
    lineup: ["Hindia", "Lomba Sihir", "Aldrian Risjad"],
    prices: [790000, 480000, 340000],
    remaining: [8, 24, 29],
  },
  {
    id: "dewa19-akustik-virzha",
    title: "Dewa 19 Akustik & Virzha: Bintang Lima Heritage Night",
    artist: "Dewa 19 feat. Virzha & Ello",
    genre: "Rock & Alternatif",
    city: "Surabaya",
    venue: "Grand City Concert Hall",
    address: "Jl. Walikota Mustajab No.1, Ketabang, Surabaya",
    dateISO: "2027-03-06",
    timeRange: "19:30 – 22:30 WIB",
    image: "/assets/concert-rock-live.jpg",
    imagePos: "right center",
    status: "vip",
    synopsis:
      "Kembalinya legenda rock Indonesia ke kota kelahirannya Surabaya dalam format akustik-elektrik intim bersama seksi gesek lengkap.",
    promoter: "Redline & Republik Cinta Live",
    lineup: ["Dewa 19", "Virzha", "Ello", "Surabaya Chamber Strings"],
    prices: [1350000, 820000, 560000],
    remaining: [11, 40, 35],
  },
  {
    id: "the-adams-morfem-medan",
    title: "The Adams & Morfem: Distorsi Hangat Sumatera",
    artist: "The Adams & Morfem",
    genre: "Rock & Alternatif",
    city: "Medan",
    venue: "Gedung Warenhuis Heritage",
    address: "Jl. Hindu No.12, Kesawan, Medan Barat",
    dateISO: "2027-03-09",
    timeRange: "19:30 – 22:15 WIB",
    image: "/assets/concert-rock-live.jpg",
    imagePos: "center 35%",
    status: "available",
    synopsis:
      "Harmoni vokal khas The Adams dan garage rock berapi-api Morfem menggema di bangunan heritage ikonik kota Medan.",
    promoter: "Kesawan Sound Collective",
    lineup: ["The Adams", "Morfem", "Medan Indie Opening"],
    prices: [640000, 380000, 260000],
    remaining: [29, 72, 56],
  },
  {
    id: "gac-reunion-soul",
    title: "GAC: Harmoni Tiga Suara — R&B Intimate Showcase",
    artist: "GAC (Gamaliel, Audrey, Cantika)",
    genre: "R&B & Hip-Hop",
    city: "Jakarta",
    venue: "Ciputra Artpreneur Theater",
    address: "Ciputra World 1, Jl. Prof. DR. Satrio, Jakarta Selatan",
    dateISO: "2027-03-11",
    timeRange: "19:30 – 21:45 WIB",
    image: "/assets/concert-rnb-soul.jpg",
    imagePos: "center center",
    status: "vip",
    synopsis:
      "Trio vokal R&B terbaik Indonesia kembali dalam pertunjukan teater penuh harmoni, koreografi hangat, dan aransemen live band.",
    promoter: "GAC Live & Artpreneur",
    lineup: ["Gamaliel Audrey Cantika", "Rayi Putra (Guest)"],
    prices: [960000, 590000, 410000],
    remaining: [12, 44, 38],
  },
  {
    id: "ramengvrl-basboi-groove",
    title: "Ramengvrl & Basboi: Warm Bass & Bars Live",
    artist: "Ramengvrl & Basboi",
    genre: "R&B & Hip-Hop",
    city: "Bandung",
    venue: "Hallway Space Kosambi",
    address: "Jl. Jend. Ahmad Yani No.221, Kebon Pisang, Bandung",
    dateISO: "2027-03-13",
    timeRange: "20:00 – 22:45 WIB",
    image: "/assets/concert-rnb-soul.jpg",
    imagePos: "right center",
    status: "available",
    synopsis:
      "Pertunjukan hip-hop modern dengan live band funk dan brass section di ruang kreatif Bandung yang akrab tanpa jarak.",
    promoter: "Kosambi Sound & Underground ID",
    lineup: ["Ramengvrl", "Basboi", "Matter Mos", "Bandung Funk Band"],
    prices: [680000, 395000, 285000],
    remaining: [24, 66, 48],
  },
  {
    id: "kunto-aji-rendy-soul",
    title: "Kunto Aji & Rendy Pandugo: Mantra Soul & Gitar",
    artist: "Kunto Aji & Rendy Pandugo",
    genre: "R&B & Hip-Hop",
    city: "Yogyakarta",
    venue: "Pendopo Art Space",
    address: "Jl. Ringroad Selatan, Bantul, Yogyakarta",
    dateISO: "2027-03-15",
    timeRange: "19:00 – 21:45 WIB",
    image: "/assets/concert-rnb-soul.jpg",
    imagePos: "center 30%",
    status: "available",
    synopsis:
      "Pertemuan kehangatan neo-soul Kunto Aji dengan permainan gitar R&B mulus Rendy Pandugo di panggung kayu akustik Yogyakarta.",
    promoter: "Mantra Swara Yogyakarta",
    lineup: ["Kunto Aji", "Rendy Pandugo", "Jogja Neo-Soul Collective"],
    prices: [820000, 490000, 340000],
    remaining: [18, 52, 46],
  },
  {
    id: "addie-ms-twilite-classic",
    title: "Addie MS & Twilite Orchestra: Mahakarya Film & Nusantara",
    artist: "Addie MS & Twilite Orchestra",
    genre: "Orkestra & Etnik Nusantara",
    city: "Jakarta",
    venue: "Aula Simfonia Jakarta",
    address: "Jl. Industri Blok B14 Kav. 1, Kemayoran, Jakarta Pusat",
    dateISO: "2027-03-17",
    timeRange: "19:00 – 21:30 WIB",
    image: "/assets/concert-orchestra.jpg",
    imagePos: "left center",
    status: "vip",
    synopsis:
      "Malam simfoni megah yang membawakan repertoar lagu daerah Indonesia dan skor musik sinema klasik bersama Twilite Chorus.",
    promoter: "Twilite Orchestra Indonesia",
    lineup: ["Addie MS", "Twilite Orchestra", "Twilite Chorus"],
    prices: [1320000, 860000, 560000],
    remaining: [14, 50, 45],
  },
  {
    id: "tohpati-ethnomission-bali",
    title: "Tohpati Ethnomission: Resonansi Kendang & Gitar",
    artist: "Tohpati Ethnomission",
    genre: "Orkestra & Etnik Nusantara",
    city: "Bali",
    venue: "Garuda Wisnu Cultural Amphitheater",
    address: "Jl. Raya Uluwatu, Ungasan, Badung, Bali",
    dateISO: "2027-03-19",
    timeRange: "18:30 – 21:15 WITA",
    image: "/assets/concert-orchestra.jpg",
    imagePos: "right center",
    status: "available",
    synopsis:
      "Eksplorasi jazz-etnik kelas dunia oleh gitaris Tohpati bersama penabuh kendang Sunda, suling bambu, dan gamelan Bali.",
    promoter: "Nusantara Ethno Stage",
    lineup: ["Tohpati Ethnomission", "Gus Teja World Music"],
    prices: [940000, 580000, 395000],
    remaining: [22, 62, 54],
  },
  {
    id: "krakatau-angklung-bandung",
    title: "Krakatau Reunion & Saung Angklung: Harmoni Bambu Emas",
    artist: "Krakatau Reunion & Ensambel Angklung",
    genre: "Orkestra & Etnik Nusantara",
    city: "Bandung",
    venue: "Teater Tertutup Dago Tea House",
    address: "Jl. Bukit Dago Selatan No.53A, Coblong, Bandung",
    dateISO: "2027-03-21",
    timeRange: "19:00 – 21:30 WIB",
    image: "/assets/concert-orchestra.jpg",
    imagePos: "center 35%",
    status: "available",
    synopsis:
      "Kolaborasi fusion legendaris Krakatau dengan 40 pemain angklung tradisional di panggung teater legendaris Dago Bandung.",
    promoter: "Dago Heritage Arts",
    lineup: ["Krakatau Reunion", "Saung Angklung Udjo Ensemble"],
    prices: [890000, 540000, 360000],
    remaining: [24, 58, 50],
  },
  {
    id: "diskoria-laleilmanino",
    title: "Diskoria & Laleilmanino: Suara Disko Malam Hangat",
    artist: "Diskoria & Laleilmanino",
    genre: "EDM & Elektronik",
    city: "Jakarta",
    venue: "M Bloc Live House",
    address: "Jl. Panglima Polim No.37, Kebayoran Baru, Jakarta Selatan",
    dateISO: "2027-03-23",
    timeRange: "20:00 – 23:00 WIB",
    image: "/assets/concert-pop-stage.jpg",
    imagePos: "left center",
    status: "low",
    synopsis:
      "Perayaan pop disko Indonesia lintas dekade dengan aransemen synth analog hangat dan bintang tamu vokalis kejutan.",
    promoter: "Suara Disko & M Bloc Live",
    lineup: ["Diskoria", "Laleilmanino", "Bunga Citra Lestari (Guest)"],
    prices: [840000, 495000, 350000],
    remaining: [8, 22, 26],
  },
  {
    id: "bottlesmoker-modular-jogja",
    title: "Bottlesmoker: Sound of Plants & Modular Ambient",
    artist: "Bottlesmoker",
    genre: "EDM & Elektronik",
    city: "Yogyakarta",
    venue: "Studio Kalahan Acoustic Barn",
    address: "Jl. Patukan No.50, Gamping, Sleman, Yogyakarta",
    dateISO: "2027-03-25",
    timeRange: "19:00 – 21:30 WIB",
    image: "/assets/concert-jazz.jpg",
    imagePos: "right center",
    status: "available",
    synopsis:
      "Pertunjukan elektronik organik yang mengubah sinyal biologis tanaman tropis menjadi lanskap suara ambient dan ritme elektro hangat.",
    promoter: "Kalahan Experimental Arts",
    lineup: ["Bottlesmoker", "Frau (Ambient Collaboration)"],
    prices: [620000, 360000, 250000],
    remaining: [20, 55, 45],
  },
  {
    id: "mardial-bleu-clair-bali",
    title: "Bleu Clair & Mardial: Ember House Cliff Session",
    artist: "Bleu Clair & Mardial",
    genre: "EDM & Elektronik",
    city: "Bali",
    venue: "Savaya Terrace Wooden Deck",
    address: "Jl. Belimbing Sari, Pecatu, Uluwatu, Bali",
    dateISO: "2027-03-28",
    timeRange: "17:00 – 22:00 WITA",
    image: "/assets/hero-concert.jpg",
    imagePos: "center 30%",
    status: "vip",
    synopsis:
      "House & melodic electronic session saat senja emas di Uluwatu, menghadirkan dua produser elektronik Indonesia bertaraf internasional.",
    promoter: "Island Frequency Bali",
    lineup: ["Bleu Clair", "Mardial", "Winky Wiryawan"],
    prices: [1180000, 680000, 460000],
    remaining: [10, 34, 40],
  },
];

export const CURATED_CONCERTS: CuratedConcert[] =
  CONCERT_SEEDS.map(buildConcert);

export const FEATURED_HERO_CONCERTS: CuratedConcert[] = CURATED_CONCERTS.filter(
  (c) => c.featured,
);

export type CuratedVenue = {
  name: string;
  city: string;
  capacity: string;
  acoustics: string;
  desc: string;
  image: string;
  imagePos?: string;
};

export const CURATED_VENUES: CuratedVenue[] = [
  {
    name: "Teater Salihara",
    city: "Jakarta",
    capacity: "300 Kursi",
    acoustics: "9.7 / 10 Akustik",
    desc: "Teater kotak hitam bernuansa kayu dengan jarak pandang intim tanpa sekat antara musisi dan penonton.",
    image: "/assets/concert-jazz.jpg",
    imagePos: "center 35%",
  },
  {
    name: "NuArt Sculpture Amphitheater",
    city: "Bandung",
    capacity: "650 Tamu",
    acoustics: "9.4 / 10 Open-Air",
    desc: "Amphitheater batu alam berundak di Bandung Utara dengan pencahayaan hangat di antara karya seni tembaga.",
    image: "/assets/concert-indie-folk.jpg",
    imagePos: "center 40%",
  },
  {
    name: "Pendopo Art Space",
    city: "Yogyakarta",
    capacity: "450 Tamu",
    acoustics: "9.5 / 10 Resonansi Kayu",
    desc: "Arsitektur pendopo jati klasik yang dipadukan dengan sistem tata suara line-array modern berkarakter hangat.",
    image: "/assets/concert-koplo-fest.jpg",
    imagePos: "center center",
  },
  {
    name: "Lokananta Music Park",
    city: "Solo",
    capacity: "700 Tamu",
    acoustics: "9.6 / 10 Studio Heritage",
    desc: "Kompleks studio rekaman bersejarah pertama di Indonesia dengan ruang pertunjukan akustik bernuansa arsip musik.",
    image: "/assets/concert-rock-live.jpg",
    imagePos: "center 35%",
  },
  {
    name: "Ciputra Hall Surabaya",
    city: "Surabaya",
    capacity: "750 Kursi",
    acoustics: "9.6 / 10 Auditorium",
    desc: "Auditorium berpanel kayu dengan refleksi suara presisi tinggi yang ideal untuk jazz, soul, dan orkestra kamar.",
    image: "/assets/concert-orchestra.jpg",
    imagePos: "center center",
  },
  {
    name: "Uluwatu Cliff Pavilion",
    city: "Bali",
    capacity: "500 Tamu",
    acoustics: "9.3 / 10 Sunset Deck",
    desc: "Paviliun kayu terbuka di tebing Uluwatu dengan panorama matahari terbenam dan lanskap suara laut alami.",
    image: "/assets/hero-concert.jpg",
    imagePos: "center 30%",
  },
];

export type CuratedPromoter = {
  id: string;
  name: string;
  initials: string;
  city: string;
  specialty: IndonesianGenre;
  tagline: string;
  showsCount: number;
  tone: "espresso" | "caramel" | "terracotta" | "sage";
};

export const CURATED_PROMOTERS: CuratedPromoter[] = [
  {
    id: "salihara-live",
    name: "Salihara Live Curation",
    initials: "SL",
    city: "Jakarta",
    specialty: "Jazz & Soul",
    tagline: "Sesi teater akustik & kamar jazz intim",
    showsCount: 7,
    tone: "espresso",
  },
  {
    id: "juni-concert",
    name: "Juni Concert Indonesia",
    initials: "JC",
    city: "Bandung",
    specialty: "Pop Indonesia",
    tagline: "Showcase solois pop & aransemen strings",
    showsCount: 6,
    tone: "terracotta",
  },
  {
    id: "lokananta-live",
    name: "Lokananta Heritage Live",
    initials: "LH",
    city: "Solo",
    specialty: "Indie & Folk",
    tagline: "Kurasi indie folk & arsip musik Nusantara",
    showsCount: 5,
    tone: "caramel",
  },
  {
    id: "twilite-orchestra",
    name: "Twilite Orchestra ID",
    initials: "TO",
    city: "Jakarta",
    specialty: "Orkestra & Etnik Nusantara",
    tagline: "Simfoni film & resital klasik akustik",
    showsCount: 4,
    tone: "espresso",
  },
  {
    id: "ambyar-nusantara",
    name: "Jatim & Ambyar Stage",
    initials: "JA",
    city: "Yogyakarta",
    specialty: "Dangdut & Koplo",
    tagline: "Keroncong koplo & panggung rakyat modern",
    showsCount: 6,
    tone: "sage",
  },
  {
    id: "island-frequency",
    name: "Island Frequency Bali",
    initials: "IF",
    city: "Bali",
    specialty: "EDM & Elektronik",
    tagline: "Sunset melodic house & tebing Uluwatu",
    showsCount: 5,
    tone: "caramel",
  },
];

export type CitySpotlight = {
  city: string;
  region: string;
  vibe: string;
  image: string;
  imagePos: string;
};

export const CURATED_CITY_SPOTLIGHTS: CitySpotlight[] = [
  {
    city: "Jakarta",
    region: "DKI Jakarta",
    vibe: "Teater Jazz & Aula Simfoni",
    image: "/assets/concert-jazz.jpg",
    imagePos: "center 30%",
  },
  {
    city: "Bandung",
    region: "Jawa Barat",
    vibe: "Amphitheater Senja & Indie Folk",
    image: "/assets/concert-indie-folk.jpg",
    imagePos: "center 40%",
  },
  {
    city: "Yogyakarta",
    region: "DI Yogyakarta",
    vibe: "Pendopo Jati & Panggung Hangat",
    image: "/assets/concert-pop-stage.jpg",
    imagePos: "center center",
  },
  {
    city: "Surabaya",
    region: "Jawa Timur",
    vibe: "Auditorium Heritage & Rock Live",
    image: "/assets/concert-rock-live.jpg",
    imagePos: "center 35%",
  },
  {
    city: "Bali",
    region: "Pulau Dewata",
    vibe: "Sunset Cliff Deck & Elektronik",
    image: "/assets/concert-rnb-soul.jpg",
    imagePos: "center 30%",
  },
];

export function formatIDR(num: number): string {
  return "Rp " + Math.round(num).toLocaleString("id-ID");
}
