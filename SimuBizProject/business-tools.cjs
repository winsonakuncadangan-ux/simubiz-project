// These are business-pattern prompts, not market forecasts. National references
// are mapped to each pattern for classification and sector/channel context; they
// do not supply local prices, margins, demand, or startup-cost estimates.
const catalogSources = [
  {
    id: 'kbli-2025',
    name: 'KBLI 2025 — BPS',
    url: 'https://www.bps.go.id/id/publication/2025/12/24/a9b2f130776c7bea36008556/indonesia-standard-industrial-classification-2025-.html',
    date: 'Rilis 24 Desember 2025; halaman direvisi 13 Januari 2026',
    role: 'Mengelompokkan aktivitas ekonomi untuk memastikan label pola usaha masuk akal.',
    limit: 'Tidak memberi harga, biaya, permintaan, margin, atau kelayakan usaha.',
  },
  {
    id: 'bps-imk-2025',
    name: 'Profil Industri Mikro dan Kecil 2025 — BPS',
    url: 'https://www.bps.go.id/id/publication/2026/09/15/767657f05a2e6fec126ccaac/profile-of-micro-and-small-industry-2025.html',
    date: 'Tahun data 2025; rilis 15 September 2026',
    role: 'Konteks nasional karakteristik usaha mikro-kecil industri pengolahan untuk pola yang memproduksi barang.',
    limit: 'Tidak mewakili jasa, semua usaha rumahan, atau biaya spesifik tiap produk.',
  },
  {
    id: 'bps-ecommerce-2024',
    name: 'Statistik E-Commerce 2024 — BPS',
    url: 'https://www.bps.go.id/id/publication/2025/11/28/647323224ecc656c2933571b/statistik-e-commerce-2024.html',
    date: 'Tahun data 2024; rilis 28 November 2025',
    role: 'Konteks kanal penjualan digital dan karakteristik usaha e-commerce; estimasi disajikan sampai tingkat provinsi.',
    limit: 'Tidak membuktikan permintaan atau harga untuk produk maupun jasa tertentu.',
  },
  {
    id: 'bps-horticulture-2025',
    name: 'Statistik Hortikultura 2025 — BPS',
    url: 'https://www.bps.go.id/id/publication/2026/06/12/43da5ec30fc7d87985e108a5/statistik-hortikultura-2025.html',
    date: 'Tahun data 2025; rilis 12 Juni 2026',
    role: 'Konteks komoditas, luas panen, dan produksi hortikultura nasional.',
    limit: 'Produksi nasional tidak sama dengan pasokan, harga, atau permintaan lokal.',
  },
  {
    id: 'agri-prices-2025',
    name: 'Statistik Harga Komoditas Pertanian 2025 — Kementerian Pertanian/BPS',
    url: 'https://satudata.pertanian.go.id/assets/docs/publikasi/c9c87ec57f8a22249659ace0dc306047.pdf',
    date: 'Memuat seri harga produsen 2020–2024; diterbitkan 2025',
    role: 'Acuan nasional harga produsen untuk komoditas pertanian terpilih, dengan satuan dan seri waktu.',
    limit: 'Harga produsen bukan harga eceran input usaha; tidak mencakup semua komoditas atau biaya budidaya.',
  },
  {
    id: 'bi-pihps',
    name: 'Pusat Informasi Harga Pangan Strategis — Bank Indonesia',
    url: 'https://www.bi.go.id/hargapangan/TabelHarga/PedagangBesarKomoditas',
    date: 'Tabel harga berkala menurut provinsi dan jenis pasar; cek tanggal saat digunakan',
    role: 'Pembanding harga beberapa pangan strategis di pasar tradisional, modern, grosir, dan produsen.',
    limit: 'Hanya komoditas yang dipantau; bukan harga resep, biaya produksi, atau margin usaha.',
  },
];

// This mapping states what evidence is relevant to each pattern. National
// references support classification and context only; none is a substitute for
// local supplier quotes, equipment quotations, or customer validation.
const patternEvidence = {
  'food-snack-preorder': ['kbli-2025', 'bps-imk-2025', 'bi-pihps'],
  'food-drink-cart': ['kbli-2025', 'bi-pihps'],
  'food-meal-preorder': ['kbli-2025', 'bi-pihps'],
  'fashion-sewing': ['kbli-2025'],
  'fashion-accessories': ['kbli-2025', 'bps-imk-2025', 'bps-ecommerce-2024'],
  'fashion-resale': ['kbli-2025', 'bps-ecommerce-2024'],
  'creative-design': ['kbli-2025', 'bps-ecommerce-2024'],
  'creative-repair': ['kbli-2025'],
  'creative-photo': ['kbli-2025', 'bps-ecommerce-2024'],
  'retail-daily': ['kbli-2025', 'bps-ecommerce-2024', 'bi-pihps'],
  'retail-refill': ['kbli-2025'],
  'retail-consignment': ['kbli-2025', 'bps-ecommerce-2024'],
  'agri-seedling': ['kbli-2025', 'bps-horticulture-2025', 'agri-prices-2025'],
  'agri-produce-pack': ['kbli-2025', 'bps-horticulture-2025', 'agri-prices-2025', 'bi-pihps'],
  'agri-processed': ['kbli-2025', 'bps-imk-2025', 'agri-prices-2025', 'bi-pihps'],
  'digital-template': ['kbli-2025', 'bps-ecommerce-2024'],
  'digital-tutoring': ['kbli-2025', 'bps-ecommerce-2024'],
  'digital-admin': ['kbli-2025', 'bps-ecommerce-2024'],
};

const patterns = [
  { id: 'food-snack-preorder', category: 'Kuliner & Minuman', name: 'Camilan rumahan pre-order', tags: ['memasak', 'camilan', 'kue', 'produksi', 'pre-order'], resources: ['alat masak dasar', 'akses dapur', 'oven'], costs: ['bahan per porsi', 'kemasan per porsi', 'gas/listrik', 'ongkir'], capacityUnit: 'porsi', validate: ['harga bahan di pemasok', 'daya produksi dan umur simpan', 'cara menerima pesanan'] },
  { id: 'food-drink-cart', category: 'Kuliner & Minuman', name: 'Minuman siap saji skala kecil', tags: ['minuman', 'kopi', 'teh', 'jualan', 'gerobak'], resources: ['alat minum dasar', 'akses air bersih', 'tempat berjualan'], costs: ['bahan per gelas', 'kemasan per gelas', 'es dan listrik', 'sewa/lokasi'], capacityUnit: 'gelas', validate: ['harga bahan dan es', 'kebutuhan air dan penyimpanan', 'izin lokasi dan jam operasional'] },
  { id: 'food-meal-preorder', category: 'Kuliner & Minuman', name: 'Makanan rumahan pre-order', tags: ['memasak', 'makanan', 'bekal', 'katering', 'pre-order'], resources: ['alat masak', 'akses dapur', 'wadah makanan'], costs: ['bahan per porsi', 'kemasan', 'gas/listrik', 'pengantaran'], capacityUnit: 'porsi', validate: ['harga bahan', 'keamanan dan penyimpanan makanan', 'jadwal produksi dan antar'] },

  { id: 'fashion-sewing', category: 'Fashion & Aksesoris', name: 'Jahit dan permak pakaian', tags: ['menjahit', 'permak', 'fashion', 'kerajinan', 'jasa'], resources: ['mesin jahit', 'alat jahit', 'ruang kerja'], costs: ['benang dan bahan', 'perawatan alat', 'kemasan', 'antar-jemput'], capacityUnit: 'pesanan', validate: ['jenis layanan yang dikuasai', 'waktu pengerjaan', 'harga bahan dan tarif lokal'] },
  { id: 'fashion-accessories', category: 'Fashion & Aksesoris', name: 'Aksesori buatan tangan', tags: ['aksesori', 'kerajinan', 'fashion', 'manik', 'produksi'], resources: ['alat kerajinan', 'bahan awal', 'saluran penjualan'], costs: ['bahan per produk', 'alat habis pakai', 'kemasan', 'biaya platform'], capacityUnit: 'produk', validate: ['pemasok bahan', 'waktu produksi', 'uji minat calon pembeli'] },
  { id: 'fashion-resale', category: 'Fashion & Aksesoris', name: 'Kurasi pakaian preloved', tags: ['fashion', 'pakaian', 'reseller', 'online', 'kurasi'], resources: ['akses pemasok', 'kamera/ponsel', 'saluran penjualan'], costs: ['harga beli per item', 'pembersihan', 'kemasan', 'biaya platform/pengiriman'], capacityUnit: 'item', validate: ['kondisi dan asal barang', 'kebijakan retur', 'biaya pengiriman dan platform'] },

  { id: 'creative-design', category: 'Jasa & Kreatif', name: 'Jasa desain konten sederhana', tags: ['desain', 'kreatif', 'konten', 'digital', 'jasa'], resources: ['ponsel/komputer', 'perangkat lunak', 'portofolio'], costs: ['internet', 'perangkat lunak', 'perawatan perangkat', 'waktu kerja'], capacityUnit: 'proyek', validate: ['contoh portofolio', 'ruang lingkup revisi', 'tarif dan waktu kerja'] },
  { id: 'creative-repair', category: 'Jasa & Kreatif', name: 'Servis atau reparasi ringan', tags: ['servis', 'reparasi', 'memperbaiki', 'teknik', 'jasa'], resources: ['peralatan servis', 'keahlian teknis', 'ruang kerja'], costs: ['suku cadang', 'alat habis pakai', 'transportasi', 'garansi perbaikan'], capacityUnit: 'pekerjaan', validate: ['batas jenis servis', 'ketersediaan suku cadang', 'risiko kerusakan dan garansi'] },
  { id: 'creative-photo', category: 'Jasa & Kreatif', name: 'Jasa foto produk UMKM', tags: ['fotografi', 'foto', 'konten', 'kreatif', 'jasa'], resources: ['ponsel/kamera', 'pencahayaan', 'latar foto'], costs: ['transportasi', 'internet/penyimpanan', 'perawatan alat', 'waktu edit'], capacityUnit: 'sesi', validate: ['contoh hasil', 'kebutuhan alat yang sudah tersedia', 'jumlah foto dan revisi per paket'] },

  { id: 'retail-daily', category: 'Toko Kelontong & Retail', name: 'Warung kebutuhan harian skala kecil', tags: ['warung', 'retail', 'sembako', 'jualan', 'toko'], resources: ['ruang jual', 'rak', 'pemasok'], costs: ['stok awal per barang', 'sewa', 'listrik', 'susut/kedaluwarsa'], capacityUnit: 'transaksi', validate: ['daftar barang yang dibutuhkan sekitar', 'harga grosir dan minimum order', 'pencatatan stok dan barang kedaluwarsa'] },
  { id: 'retail-refill', category: 'Toko Kelontong & Retail', name: 'Penjualan produk isi ulang', tags: ['retail', 'isi ulang', 'kebutuhan rumah', 'jualan'], resources: ['wadah penyimpanan sesuai produk', 'pemasok', 'ruang jual'], costs: ['stok dan kemasan', 'alat takar', 'sewa/lokasi', 'pengelolaan sisa'], capacityUnit: 'transaksi', validate: ['jenis produk dan aturan penyimpanannya', 'pemasok resmi', 'kebutuhan alat serta kebersihan'] },
  { id: 'retail-consignment', category: 'Toko Kelontong & Retail', name: 'Titip jual produk lokal', tags: ['retail', 'konsinyasi', 'produk lokal', 'jualan'], resources: ['ruang pajang', 'mitra produsen', 'pencatatan stok'], costs: ['komisi/selisih harga', 'display', 'kemasan', 'barang rusak/retur'], capacityUnit: 'produk', validate: ['kesepakatan komisi dan pembayaran', 'tanggung jawab barang rusak', 'pencatatan stok dengan mitra'] },

  { id: 'agri-seedling', category: 'Agribisnis & Pangan', name: 'Pembibitan tanaman skala rumah', tags: ['tanaman', 'bibit', 'berkebun', 'agribisnis', 'pangan'], resources: ['ruang tanam', 'air', 'alat kebun dasar'], costs: ['benih/media tanam', 'wadah', 'air', 'pengendalian hama'], capacityUnit: 'bibit', validate: ['kecocokan tanaman dengan iklim dan ruang', 'waktu tumbuh', 'calon pembeli sebelum menambah produksi'] },
  { id: 'agri-produce-pack', category: 'Agribisnis & Pangan', name: 'Paket sayur dari pemasok lokal', tags: ['sayur', 'pangan', 'petani', 'paket', 'reseller'], resources: ['pemasok/petani', 'tempat sortir', 'kemasan'], costs: ['harga beli sayur', 'kemasan', 'transportasi', 'susut produk'], capacityUnit: 'paket', validate: ['jadwal dan mutu pasokan', 'susut/produk tidak terjual', 'pemesanan pelanggan sebelum belanja'] },
  { id: 'agri-processed', category: 'Agribisnis & Pangan', name: 'Olahan pangan kering skala kecil', tags: ['pangan', 'olahan', 'pengeringan', 'produksi', 'memasak'], resources: ['alat pengolahan', 'akses dapur', 'wadah penyimpanan'], costs: ['bahan baku', 'energi', 'kemasan', 'pengujian/izin yang berlaku'], capacityUnit: 'kemasan', validate: ['keamanan pangan dan ketentuan izin', 'umur simpan yang diuji', 'harga bahan dan kemasan'] },

  { id: 'digital-template', category: 'Produk Digital & Online', name: 'Templat digital siap pakai', tags: ['digital', 'desain', 'template', 'online', 'produk'], resources: ['komputer/ponsel', 'perangkat lunak', 'saluran penjualan digital'], costs: ['perangkat lunak', 'internet', 'biaya platform/pembayaran', 'waktu produksi'], capacityUnit: 'produk', validate: ['kebutuhan calon pengguna', 'lisensi aset yang dipakai', 'format dukungan dan pembaruan'] },
  { id: 'digital-tutoring', category: 'Produk Digital & Online', name: 'Kelas atau bimbingan daring kecil', tags: ['mengajar', 'kursus', 'kelas', 'digital', 'jasa'], resources: ['keahlian/topik', 'ponsel/komputer', 'koneksi internet'], costs: ['internet', 'platform rapat', 'materi ajar', 'waktu persiapan'], capacityUnit: 'sesi', validate: ['kompetensi dan materi', 'jumlah peserta yang bisa dilayani', 'platform dan aturan privasi'] },
  { id: 'digital-admin', category: 'Produk Digital & Online', name: 'Jasa admin katalog/toko daring', tags: ['admin', 'online', 'toko', 'digital', 'jasa'], resources: ['ponsel/komputer', 'internet', 'kemampuan administrasi'], costs: ['internet', 'perangkat lunak', 'waktu layanan', 'biaya komunikasi'], capacityUnit: 'klien', validate: ['batas pekerjaan dan jam layanan', 'akses akun yang aman', 'kesepakatan data dan biaya'] },
];

function numberField(value, name, { min = 0, max = Number.MAX_SAFE_INTEGER, integer = false } = {}) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max || (integer && !Number.isInteger(n))) {
    throw new Error(`${name} tidak valid.`);
  }
  return n;
}

function matchBusinessPatterns(profile = {}) {
  const budget = numberField(profile.budget, 'Modal', { min: 0 });
  const interests = Array.isArray(profile.interests) ? profile.interests.map(x => String(x).toLowerCase()) : [];
  const resources = Array.isArray(profile.resources) ? profile.resources.map(x => String(x).toLowerCase()) : [];
  const availableHours = numberField(profile.availableHours ?? 0, 'Waktu tersedia', { min: 0, max: 24 });
  const requestedCategory = String(profile.category || '').trim();
  const catalog = requestedCategory ? patterns.filter(pattern => pattern.category === requestedCategory) : patterns;
  const ranked = catalog.map(pattern => {
    const matchedTags = pattern.tags.filter(tag => interests.some(item => item.includes(tag) || tag.includes(item)));
    const matchedResources = pattern.resources.filter(item => resources.some(resource => resource.includes(item) || item.includes(resource)));
    const score = matchedTags.length * 2 + matchedResources.length;
    return {
      id: pattern.id,
      category: pattern.category,
      name: pattern.name,
      score,
      matchReasons: [...matchedTags.map(tag => `Minat terkait ${tag}`), ...matchedResources.map(item => `Sumber daya cocok: ${item}`)],
      resourcesToCheck: pattern.resources.filter(item => !matchedResources.includes(item)),
      capacityUnit: pattern.capacityUnit,
      costCategories: pattern.costs,
      validate: pattern.validate,
      sources: (patternEvidence[pattern.id] || ['kbli-2025']).map(id => catalogSources.find(source => source.id === id)).filter(Boolean),
      evidenceScope: 'Sumber ini membantu mengklasifikasikan pola atau memberi konteks sektor/kanal. Angka modal, harga, margin, biaya, dan permintaan lokal tetap perlu diverifikasi.',
      note: budget > 0 ? 'Kecukupan modal belum dinilai karena kebutuhan modal tiap usaha harus diisi atau diverifikasi terlebih dahulu.' : 'Masukkan kisaran modal untuk membantu meninjau kecocokan.',
      availableHours,
    };
  }).sort((a, b) => b.score - a.score);
  return ranked.slice(0, 3);
}

function calculateBusinessScenario(input = {}) {
  const name = String(input.businessName || '').trim().slice(0, 80) || 'Usaha simulasi';
  const availableCapital = numberField(input.availableCapital, 'Modal tersedia');
  const startupCost = numberField(input.startupCost, 'Biaya awal');
  const price = numberField(input.pricePerUnit, 'Harga jual per unit', { min: 1 });
  const variableCost = numberField(input.variableCostPerUnit, 'Biaya variabel per unit');
  const fixedMonthly = numberField(input.fixedMonthly, 'Biaya tetap bulanan');
  const operatingDays = numberField(input.operatingDays, 'Hari operasional', { min: 1, max: 31, integer: true });
  const capacity = numberField(input.capacityPerDay, 'Kapasitas harian', { min: 1, max: 100000, integer: true });
  const sales = input.unitsPerDay || {};
  const salesValues = ['low', 'base', 'high'].map(key => sales[key] === '' || sales[key] == null ? null : Number(sales[key]));
  const hasSalesData = salesValues.some(value => value !== null);
  if (hasSalesData && salesValues.some(value => value === null)) throw new Error('Isi ketiga rata-rata penjualan sepi, normal, dan ramai, atau kosongkan semuanya.');
  const margin = price - variableCost;
  if (margin <= 0) throw new Error('Harga jual harus lebih besar daripada biaya variabel per unit.');
  let scenarios = [];
  if (hasSalesData) {
    const [low, base, high] = ['low', 'base', 'high'].map((key, index) => numberField(sales[key], `Rata-rata penjualan ${['sepi', 'normal', 'ramai'][index]}`, { min: 0, max: capacity, integer: true }));
    if (low > base || base > high) throw new Error('Urutannya harus sepi ≤ normal ≤ ramai.');
    scenarios = ['low', 'base', 'high'].map((key, index) => {
    const label = ['Sepi', 'Normal', 'Ramai'][index];
    const unitsPerDay = sales[key];
    const unitsMonthly = unitsPerDay * operatingDays;
    const revenue = price * unitsMonthly;
    const variableCosts = variableCost * unitsMonthly;
    const contribution = (price - variableCost) * unitsMonthly;
    const netProfit = contribution - fixedMonthly;
    return { key, label, unitsPerDay, unitsMonthly, revenue, variableCosts, fixedMonthly, netProfit };
    });
  }

  const breakEvenUnitsMonthly = Math.ceil(fixedMonthly / margin);
  const breakEvenUnitsPerDay = Math.ceil(breakEvenUnitsMonthly / operatingDays);
  const idealUnitsPerDay = Math.ceil(breakEvenUnitsPerDay * 1.2);
  return {
    businessName: name,
    assumptions: { availableCapital, startupCost, pricePerUnit: price, variableCostPerUnit: variableCost, fixedMonthly, operatingDays, capacityPerDay: capacity, unitsPerDay: hasSalesData ? sales : null, businessDescription: String(input.businessDescription || '').slice(0, 1200), businessType: String(input.businessType || 'rumahan'), category: String(input.category || '') },
    startupCapitalGap: Math.max(0, startupCost - availableCapital),
    breakEvenUnitsMonthly,
    breakEvenUnitsPerDay,
    idealUnitsPerDay,
    hasSalesData,
    scenarios: scenarios.map(s => ({ ...s, paybackMonths: s.netProfit > 0 ? Number((startupCost / s.netProfit).toFixed(1)) : null })),
    disclaimer: 'Estimasi ini memakai data dan asumsi yang kamu masukkan. Target ideal adalah titik impas ditambah buffer perencanaan 20%, bukan prediksi pasar atau jaminan keuntungan.',
  };
}

module.exports = { matchBusinessPatterns, calculateBusinessScenario, catalogSources };
