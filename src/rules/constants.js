// Angka dasar, bahan, dan daftar bangunan.

// Aturan game tanpa Phaser, supaya bisa dites dengan Node. Waktu dihitung dalam menit sejak 00.00.
export const MORNING = 6 * 60, OPEN = 17 * 60, CLOSE = 23 * 60;

export const HISTORY_DAYS = 90, HISTORY_KEYS = ['day', 'city', 'visitors', 'sold', 'revenue', 'cost', 'spent', 'soldOut', 'pricey', 'queued', 'rep', 'money'];

export const MARKET_OPEN = 5 * 60, MARKET_CLOSE = 15 * 60, TRIP = 30, DELIVERY_MINUTES = 60, DELIVERY_FEE = 3000, DELIVERY_MARKUP = 1.05;

export const EXPRESS_MINUTES = 15, EXPRESS_FEE = 5000, EXPRESS_MARKUP = 1.15, PATIENCE = 25; // menit pembeli mau antre

// Efek level: waktu layanan, harga wajar, dan nama menu spesial di level 3.
export const SPEED_BY_LEVEL = [1, 0.6, 0.36, 0.33, 0.3, 0.27, 0.25, 0.23, 0.21, 0.19];
export const FAIR_BY_LEVEL = [1, 1.15, 1.45, 1.65, 1.85, 2.1, 2.35, 2.6, 2.9, 3.3];
// Biaya naik dari level n = harga bangun x faktor ke-n.
// Pos yang punya petugas keliling lebih mahal dan lama ditingkatkan.
export const ACTIVE_COST = 3, ACTIVE_TIME = 2;
export const UPGRADE_FACTOR = [1, 2, 5, 10, 20, 40, 75, 140, 260];

export const TARGET = 8000000, MAX_LEVEL = 10, DELUXE_LEVEL = 3, BRANCH_MAX = 3, PARKING_PRICE = 400000;

// Bahan jualan. spoil = bagian sisa yang basi semalam.
export const ITEMS = {
  teh:    { name: 'Teh & es batu', icon: '🫖', cost: 800, vendor: 0 },
  gula:   { name: 'Gula gulali', icon: '🍬', cost: 1100, vendor: 0 },
  cilok:  { away: 1, name: 'Adonan cilok', icon: '🥟', cost: 1700, vendor: 1, spoil: 0.3 },
  beras:  { name: 'Beras & telur', icon: '🍚', cost: 6000, vendor: 1, spoil: 0.2 },
  boneka: { name: 'Mainan', icon: '🧸', cost: 8000, vendor: 2 },
  hadiah: { name: 'Hadiah pancingan', icon: '🎁', cost: 2000, vendor: 2 },
  solar:  { name: 'Solar genset', icon: '⛽', cost: 2000, vendor: 3 },
  jagung: { away: 1, name: 'Jagung muda', icon: '🌽', cost: 1300, vendor: 1, spoil: 0.25 },
  terigu: { name: 'Adonan martabak', icon: '🥞', cost: 9000, vendor: 1, spoil: 0.15 },
  daging: { name: 'Bakso & daging', icon: '🥩', cost: 5000, vendor: 4, spoil: 0.35 },
  ayam:   { name: 'Daging sate', icon: '🍗', cost: 8000, vendor: 4, spoil: 0.35 },
  kelapa: { name: 'Kelapa muda', icon: '🥥', cost: 1500, vendor: 0 },
  otak:   { name: 'Adonan otak-otak', icon: '🍢', cost: 1800, vendor: 1, spoil: 0.3 },
  kerupuk:{ name: 'Kerupuk ikan mentah', icon: '🍘', cost: 1200, vendor: 1, spoil: 0.1 },
  ikan:   { name: 'Ikan segar', icon: '🐟', cost: 7000, vendor: 4, spoil: 0.35 },
};

export const VENDORS = ['Toko Sembako', 'Lapak Bahan Masak', 'Grosir Mainan', 'Kios Solar', 'Lapak Daging'];

// size = panjang sisi petak minimal (dalam ubin). daya = beban listrik. food = dijaga kebersihannya, fire = pakai api.
export const GOODS = {
  esteh:     { away: 1, name: 'Es Teh', icon: '🧋', size: 2, build: 50000, item: 'teh', fair: 4000, serve: 8, deluxe: 'Es Teh Lemon', daya: 2, food: true },
  gulali:    { name: 'Gulali', icon: '🍭', size: 2, build: 60000, item: 'gula', fair: 5000, serve: 10, deluxe: 'Gulali Pelangi', daya: 2, food: true },
  cilok:     { name: 'Cilok', icon: '🍢', size: 2, build: 80000, item: 'cilok', fair: 8000, serve: 10, deluxe: 'Cilok Keju', daya: 2, food: true, fire: true },
  nasgor:    { away: 1, name: 'Nasi Goreng', icon: '🍳', size: 3, build: 200000, item: 'beras', fair: 18000, serve: 22, deluxe: 'Nasgor Spesial', daya: 3, food: true, fire: true },
  mainan:    { name: 'Mainan', icon: '🪁', size: 3, build: 150000, item: 'boneka', fair: 20000, serve: 10, deluxe: 'Mainan Edukasi', daya: 1 },
  pancing:   { name: 'Pancing Ikan', icon: '🎣', size: 3, build: 180000, item: 'hadiah', fair: 10000, serve: 24, deluxe: 'Pancing Emas', daya: 2 },
  komidi:    { name: 'Komidi Putar', icon: '🎠', size: 4, build: 600000, item: 'solar', fair: 12000, serve: 20, seats: 4, deluxe: 'Komidi Berlampu', daya: 6 },
  bianglala: { name: 'Bianglala', icon: '🎡', size: 4, build: 1200000, item: 'solar', fair: 20000, serve: 24, seats: 6, deluxe: 'Bianglala Pelangi', daya: 8 },
  jagung:    { name: 'Jagung Bakar', icon: '🌽', size: 2, build: 70000, item: 'jagung', fair: 7000, serve: 12, deluxe: 'Jagung Serut Keju', daya: 1, food: true, fire: true },
  gelang:    { name: 'Lempar Gelang', icon: '⭕', size: 2, build: 90000, item: 'hadiah', fair: 8000, serve: 12, deluxe: 'Gelang Berhadiah', daya: 1 },
  bakso:     { name: 'Bakso', icon: '🍜', size: 3, build: 220000, item: 'daging', fair: 15000, serve: 14, deluxe: 'Bakso Urat Jumbo', daya: 3, food: true, fire: true },
  sate:      { name: 'Sate Ayam', icon: '🍡', size: 3, build: 240000, item: 'ayam', fair: 22000, serve: 20, deluxe: 'Sate Madura', daya: 2, food: true, fire: true },
  martabak:  { name: 'Martabak', icon: '🥞', size: 3, build: 260000, item: 'terigu', fair: 28000, serve: 26, deluxe: 'Martabak Lumer', daya: 3, food: true, fire: true },
  korakora:  { name: 'Kora-Kora', icon: '⛵', size: 4, build: 900000, item: 'solar', fair: 15000, serve: 22, seats: 5, deluxe: 'Kora-Kora Naga', daya: 7 },
  hantu:     { name: 'Rumah Hantu', icon: '👻', size: 4, build: 800000, item: 'solar', fair: 15000, serve: 18, seats: 3, deluxe: 'Rumah Hantu 3D', daya: 5 },
};

// Jualan khas Teluk Biru, pengganti empat jualan yang bertanda away di sana.
Object.assign(GOODS, {
  eskelapa:  { city: 1, name: 'Es Kelapa', icon: '🥥', size: 2, build: 60000, item: 'kelapa', fair: 6000, serve: 8, deluxe: 'Es Kelapa Jeruk', daya: 1, food: true },
  otak:      { city: 1, name: 'Otak-otak', icon: '🍢', size: 2, build: 90000, item: 'otak', fair: 8500, serve: 10, deluxe: 'Otak-otak Tenggiri', daya: 2, food: true, fire: true },
  kerupuk:   { city: 1, name: 'Kerupuk Ikan', icon: '🍘', size: 2, build: 65000, item: 'kerupuk', fair: 6500, serve: 10, deluxe: 'Kerupuk Ikan Jumbo', daya: 1, food: true, fire: true },
  ikanbakar: { city: 1, name: 'Ikan Bakar', icon: '🐟', size: 3, build: 220000, item: 'ikan', fair: 22000, serve: 22, deluxe: 'Ikan Bakar Rica', daya: 2, food: true, fire: true },
});

// Fasilitas tidak berjualan. Akibat tidak punya baru terasa setelah pasar punya 4 lapak.
export const FACILITY_MIN_STALLS = 4, FACILITY_WAGE = 8000, LOAN = 200000;

Object.assign(GOODS, {
  toilet:   { name: 'Toilet Umum', size: 2, build: 150000, facility: true, effect: 'Tanpa toilet, pengunjung cepat pulang setelah jam 20.00.' },
  sampah:   { name: 'Pos Kebersihan', size: 2, build: 100000, facility: true, aktif: true, effect: 'Petugasnya membersihkan lapak makanan yang kotor. Tanpanya pasar kotor dan reputasi turun.' },
  info:     { name: 'Pos Informasi', size: 2, build: 120000, facility: true, effect: 'Membantu mempertemukan anak yang terpisah dari keluarganya.' },
  keamanan: { name: 'Pos Keamanan', size: 2, build: 150000, facility: true, aktif: true, effect: 'Mencegah copet; satpamnya berangkat sendiri mengejarnya.' },
  mushola:  { name: 'Mushola', size: 2, build: 200000, facility: true, effect: 'Tanpa mushola, pengunjung berkurang di jam magrib.' },
  panggung: { name: 'Panggung Hiburan', size: 3, build: 400000, facility: true, daya: 6, effect: 'Pengunjung bertambah 10% dan dibutuhkan untuk acara besar.' },
  lesehan:    { name: 'Tempat Duduk Lesehan', size: 2, build: 120000, facility: true, effect: 'Pembeli mau antre 15 menit lebih lama dan betah berlama-lama.' },
  wastafel:   { name: 'Cuci Tangan & Air Bersih', size: 2, build: 130000, facility: true, effect: 'Lapak makanan dua kali lebih lambat kotor.' },
  banksampah: { name: 'Bank Sampah', size: 2, build: 180000, facility: true, effect: 'Sampah dipilah: pasar lebih bersih dan sampahnya laku dijual.' },
  pendingin:  { name: 'Gudang Es', size: 2, build: 250000, facility: true, effect: 'Bahan segar yang basi semalam berkurang setengah.' },
  genset:     { name: 'Genset Cadangan', size: 2, build: 350000, facility: true, effect: 'Menambah daya listrik 24. Suaranya mengganggu warga sampai dinaikkan ke Lv2 (senyap).' },
  damkar:     { name: 'Pos APAR & Damkar', size: 2, build: 170000, facility: true, effect: 'Kebakaran kompor bisa dipadamkan tanpa kerugian.' },
  posko:      { name: 'Posko Medis', size: 2, build: 220000, facility: true, aktif: true, effect: 'Petugasnya menjemput yang pingsan; kerugian keracunan dan kecelakaan wahana jauh berkurang.' },
});

// Pos pendukung: efeknya hanya di kompleknya sendiri (lihat officers.js).
Object.assign(GOODS, {
  bengkel:  { name: 'Bengkel', size: 2, build: 300000, facility: true, aktif: true, plate: true, effect: 'Teknisinya menyervis wahana di kompleknya.' },
  promosi:  { name: 'Pos Promosi', size: 2, build: 350000, facility: true, aktif: true, plate: true, effect: 'Badutnya mengundang pengunjung ke lapak di kompleknya.' },
  airminum: { name: 'Pos Air Minum', size: 2, build: 150000, facility: true, aktif: true, plate: true, effect: 'Pengantar minum membuat penjual di kompleknya tidak cepat lelah.' },
});

// Fasilitas karyawan, kurir, dan warga. max = tingkat tertinggi, balaiPer = Balai yang dibutuhkan per tingkat,
// unik = cukup satu per kota, plate = gambarnya di src/assets/tier/.
Object.assign(GOODS, {
  poskaryawan: { name: 'Pos Karyawan', size: 2, build: 250000, facility: true, plate: true, unik: true, max: 5, balaiPer: 2, effect: 'Semua penjual melayani lebih cepat dan tidak cepat lelah.' },
  pangkalan:   { name: 'Pangkalan Kurir', size: 2, build: 250000, facility: true, aktif: true, plate: true, unik: true, max: 5, balaiPer: 2, effect: 'Kurir lebih cepat sampai dan ongkirnya lebih murah. Bisa mempekerjakan manajer stok.' },
  balaiwarga:  { name: 'Balai Warga', size: 2, build: 300000, facility: true, plate: true, unik: true, max: 5, effect: 'Tempat warga berkumpul: hubungan warga naik tiap malam.' },
  taman:       { name: 'Taman Peredam', size: 2, build: 120000, facility: true, plate: true, max: 1, effect: 'Meredam setengah kebisingan di kompleknya. Cukup satu per komplek.' },
});

// Bangunan pemasukan: tanpa stok, penghasilan = pengunjung x tarif (lihat incomeOf). Jauh di bawah lapak.
Object.assign(GOODS, {
  toiletbayar: { name: 'Toilet VIP Berbayar', size: 2, build: 400000, facility: true, income: 500, effect: 'Sebagian pengunjung membayar untuk toilet bersih.' },
  atm:         { name: 'Mesin ATM', size: 2, build: 300000, facility: true, income: 400, daya: 1, effect: 'Pengunjung tarik tunai, kamu dapat bagi hasil.' },
  capit:       { name: 'Mesin Capit', size: 2, build: 700000, facility: true, income: 700, daya: 2, effect: 'Anak-anak sulit melewatinya.' },
  photobooth:  { name: 'Photobooth', size: 2, build: 900000, facility: true, income: 900, daya: 2, effect: 'Foto kenangan pasar malam.' },
  pijat:       { name: 'Kursi Pijat', size: 2, build: 1200000, facility: true, income: 1000, daya: 2, effect: 'Kaki pegal setelah keliling pasar.' },
  kiossewa:    { name: 'Kios Sewa', size: 2, build: 1500000, facility: true, income: 1400, daya: 1, effect: 'Disewakan ke pedagang lain. Pilih penyewa dan tawar sewanya.' },
});

// ---------- kondisi pasar: kebersihan, warga, listrik, izin, kelaikan, tenaga ----------
export const clamp = (n, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, n));

export const isRide = type => GOODS[type].size === 4;

// Arah muka: 0 bawaan, 1 kanan-bawah, 2 kanan-atas, 3 kiri-atas. Wahana dikecualikan (animasinya satu arah).
// Bangunan baru perlu gambar <jenis>_d1..d3 dulu (set render `putar` atau `balik`); dites di rules.test.js.
export const ROTATABLE = new Set(Object.keys(GOODS).filter(type => !isRide(type)));
export const maxLevel = type => GOODS[type].max ?? MAX_LEVEL;
