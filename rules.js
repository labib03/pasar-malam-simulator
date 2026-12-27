// Aturan game tanpa Phaser, supaya bisa dites dengan Node. Waktu dihitung dalam menit sejak 00.00.
const MORNING = 6 * 60, OPEN = 17 * 60, CLOSE = 23 * 60;
const HISTORY_DAYS = 90, HISTORY_KEYS = ['day', 'city', 'visitors', 'sold', 'revenue', 'cost', 'spent', 'soldOut', 'pricey', 'queued', 'rep', 'money'];
const MARKET_OPEN = 5 * 60, MARKET_CLOSE = 15 * 60, TRIP = 30, DELIVERY_MINUTES = 60, DELIVERY_FEE = 10000;
const EXPRESS_MINUTES = 15, EXPRESS_FEE = 25000, PATIENCE = 25; // menit pembeli mau antre
// Efek level: waktu layanan, harga wajar, dan nama menu di level 3.
const SPEED_BY_LEVEL = [1, 0.6, 0.36], FAIR_BY_LEVEL = [1, 1.15, 1.45];
const TARGET = 8000000, MAX_LEVEL = 3, PARKING_PRICE = 400000;

// Bahan jualan. spoil = bagian sisa yang basi semalam.
const ITEMS = {
  teh:    { name: 'Teh & es batu', icon: '🫖', cost: 1500, vendor: 0 },
  gula:   { name: 'Gula gulali', icon: '🍬', cost: 2000, vendor: 0 },
  cilok:  { name: 'Adonan cilok', icon: '🥟', cost: 3000, vendor: 1, spoil: 0.3 },
  beras:  { name: 'Beras & telur', icon: '🍚', cost: 6000, vendor: 1, spoil: 0.2 },
  boneka: { name: 'Mainan', icon: '🧸', cost: 8000, vendor: 2 },
  hadiah: { name: 'Hadiah pancingan', icon: '🎁', cost: 3000, vendor: 2 },
  solar:  { name: 'Solar genset', icon: '⛽', cost: 2000, vendor: 3 },
  jagung: { name: 'Jagung muda', icon: '🌽', cost: 2500, vendor: 1, spoil: 0.25 },
  terigu: { name: 'Adonan martabak', icon: '🥞', cost: 9000, vendor: 1, spoil: 0.15 },
  daging: { name: 'Bakso & daging', icon: '🥩', cost: 5000, vendor: 4, spoil: 0.35 },
  ayam:   { name: 'Daging sate', icon: '🍗', cost: 8000, vendor: 4, spoil: 0.35 },
};
const VENDORS = ['Toko Sembako', 'Lapak Bahan Masak', 'Grosir Mainan', 'Kios Solar', 'Lapak Daging'];

// size = panjang sisi petak minimal (dalam ubin). daya = beban listrik. food = dijaga kebersihannya, fire = pakai api.
const GOODS = {
  esteh:     { name: 'Es Teh', icon: '🧋', size: 2, build: 50000, item: 'teh', fair: 4000, serve: 8, deluxe: 'Es Teh Lemon', daya: 2, food: true },
  gulali:    { name: 'Gulali', icon: '🍭', size: 2, build: 60000, item: 'gula', fair: 5000, serve: 10, deluxe: 'Gulali Pelangi', daya: 2, food: true },
  cilok:     { name: 'Cilok', icon: '🍢', size: 2, build: 80000, item: 'cilok', fair: 8000, serve: 10, deluxe: 'Cilok Keju', daya: 2, food: true, fire: true },
  nasgor:    { name: 'Nasi Goreng', icon: '🍳', size: 3, build: 200000, item: 'beras', fair: 18000, serve: 22, deluxe: 'Nasgor Spesial', daya: 3, food: true, fire: true },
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

// Fasilitas tidak berjualan. Akibat tidak punya baru terasa setelah pasar punya 4 lapak.
const FACILITY_MIN_STALLS = 4, FACILITY_WAGE = 8000, LOAN = 200000;
Object.assign(GOODS, {
  toilet:   { name: 'Toilet Umum', size: 2, build: 150000, facility: true, effect: 'Tanpa toilet, pengunjung cepat pulang setelah jam 20.00.' },
  sampah:   { name: 'Pos Kebersihan', size: 2, build: 100000, facility: true, effect: 'Tanpa petugas kebersihan, pasar kotor dan reputasi turun.' },
  info:     { name: 'Pos Informasi', size: 2, build: 120000, facility: true, effect: 'Membantu mempertemukan anak yang terpisah dari keluarganya.' },
  keamanan: { name: 'Pos Keamanan', size: 2, build: 150000, facility: true, effect: 'Mencegah dan menangkap copet.' },
  mushola:  { name: 'Mushola', size: 2, build: 200000, facility: true, effect: 'Tanpa mushola, pengunjung berkurang di jam magrib.' },
  panggung: { name: 'Panggung Hiburan', size: 3, build: 400000, facility: true, daya: 6, effect: 'Pengunjung bertambah 10% dan dibutuhkan untuk acara besar.' },
  lesehan:    { name: 'Tempat Duduk Lesehan', size: 2, build: 120000, facility: true, effect: 'Pembeli mau antre 15 menit lebih lama dan betah berlama-lama.' },
  wastafel:   { name: 'Cuci Tangan & Air Bersih', size: 2, build: 130000, facility: true, effect: 'Lapak makanan dua kali lebih lambat kotor.' },
  banksampah: { name: 'Bank Sampah', size: 2, build: 180000, facility: true, effect: 'Sampah dipilah: pasar lebih bersih dan sampahnya laku dijual.' },
  pendingin:  { name: 'Gudang Es', size: 2, build: 250000, facility: true, effect: 'Bahan segar yang basi semalam berkurang setengah.' },
  genset:     { name: 'Genset Cadangan', size: 2, build: 350000, facility: true, effect: 'Menambah daya listrik 24, tapi suaranya mengganggu warga.' },
  damkar:     { name: 'Pos APAR & Damkar', size: 2, build: 170000, facility: true, effect: 'Kebakaran kompor bisa dipadamkan tanpa kerugian.' },
  posko:      { name: 'Posko Medis', size: 2, build: 220000, facility: true, effect: 'Kerugian keracunan dan kecelakaan wahana jauh berkurang.' },
});

// ---------- kota ----------
const CITIES = [
  { name: 'Sidomulyo', kind: 'Kampung, Jawa', blocks: 4, crowd: 1, target: 8000000, demand: {} },
  { name: 'Teluk Biru', kind: 'Kota pesisir', blocks: 6, crowd: 1.5, target: 60000000, demand: { esteh: 1.6, pancing: 1.4 } },
  { name: 'Kota Raya', kind: 'Alun-alun kota besar', blocks: 8, crowd: 2, target: 200000000, demand: { nasgor: 1.4, bianglala: 1.4 } },
  { name: 'Kuala Lumpur', kind: 'Pasar malam Malaysia', blocks: 10, crowd: 2.4, target: 450000000, demand: { nasgor: 1.6, gulali: 1.3 } },
  { name: 'Bangkok', kind: 'Pasar malam Thailand', blocks: 10, crowd: 2.8, target: 900000000, demand: { esteh: 1.8, mainan: 1.3, sate: 1.3 } },
  { name: 'Taipei', kind: 'Gang jajanan Taiwan', blocks: 12, crowd: 3.3, target: 1500000000, demand: { martabak: 1.5, bakso: 1.5, gelang: 1.4 } },
  { name: 'Hong Kong', kind: 'Pasar malam pelabuhan', blocks: 12, crowd: 3.8, target: 2500000000, demand: { sate: 1.6, hantu: 1.5, korakora: 1.3 } },
];
const MOVE_REP = 4;
const cityOf = s => CITIES[s.city];

// ---------- acara ----------
const has = (s, type) => s.stalls.some(st => st?.type === type && !st.work);
const stockAll = (s, n) => s.stalls.every(st => !st || GOODS[st.type].facility || s.stock[GOODS[st.type].item] >= n);
const need = (text, ok) => ({ text, ok });
const EVENTS = [
  { id: 'agustus', name: '17 Agustusan', days: 1, tip: 'Lomba dan bendera: keluarga tumpah ke pasar.',
    needs: s => [need('Bangun Panggung Hiburan', has(s, 'panggung')), need('Bangun Toilet Umum', has(s, 'toilet')), need('Stok teh minimal 40', s.stock.teh >= 40)] },
  { id: 'dangdut', name: 'Malam Panggung Dangdut', days: 1, tip: 'Penonton membludak di depan panggung.',
    needs: s => [need('Bangun Panggung Hiburan', has(s, 'panggung')), need('Bangun Pos Keamanan', has(s, 'keamanan')), need('Stok teh minimal 30', s.stock.teh >= 30)] },
  { id: 'saingan', name: 'Pasar malam saingan', days: 3, tip: 'Pasar lain buka di seberang sungai dan merebut pengunjung.', rival: true,
    needs: s => [need('Punya panggung atau wahana 4x4', has(s, 'panggung') || has(s, 'komidi') || has(s, 'bianglala')),
      need('Semua harga tidak di atas wajar', s.stalls.every(st => !st || GOODS[st.type].facility || st.price <= fairPrice(st))),
      need('Bangun Pos Kebersihan', has(s, 'sampah'))] },
  { id: 'lebaran', name: 'Malam Lebaran', days: 1, tip: 'Semua orang keluar rumah dengan baju baru.',
    needs: s => [need('Bangun Mushola', has(s, 'mushola')), need('Bangun Toilet Umum', has(s, 'toilet')), need('Stok tiap bahan minimal 25', stockAll(s, 25))] },
  { id: 'tahunbaru', name: 'Malam Tahun Baru', days: 1, tip: 'Pengunjung mencari wahana sampai larut.',
    needs: s => [need('Punya wahana 4x4', has(s, 'komidi') || has(s, 'bianglala')), need('Bangun Pos Keamanan', has(s, 'keamanan')), need('Bangun Pos Kebersihan', has(s, 'sampah'))] },
  { id: 'liburan', name: 'Libur Sekolah', days: 3, tip: 'Anak-anak libur, wahana dan permainan diserbu.',
    needs: s => [need('Punya wahana 4x4', s.stalls.some(st => st && !st.work && GOODS[st.type].size === 4)), need('Bangun Tempat Duduk Lesehan', has(s, 'lesehan')), need('Bangun Posko Medis', has(s, 'posko'))] },
  { id: 'kuliner', name: 'Festival Kuliner', days: 1, tip: 'Juri kebersihan ikut berkeliling.',
    needs: s => [need('Punya 4 jenis jajanan', new Set(s.stalls.filter(st => st && !st.work && GOODS[st.type].food).map(st => st.type)).size >= 4),
      need('Bangun Cuci Tangan & Air Bersih', has(s, 'wastafel')), need('Kebersihan pasar minimal 70', s.bersih >= 70)] },
];
const EVENT_EVERY = 6, NOTICE = 3, EVENT_REWARD = 150000;

// Acara yang berlangsung pada hari itu (acara ke-n mulai di hari ke 6n).
function eventOn(day) {
  const slot = Math.floor(day / EVENT_EVERY);
  if (!slot) return null;
  const event = EVENTS[(slot - 1) % EVENTS.length];
  return day - slot * EVENT_EVERY < event.days ? event : null;
}
// Acara berikutnya yang sudah boleh diumumkan.
function upcoming(day) {
  for (let ahead = 1; ahead <= NOTICE; ahead++) {
    const event = eventOn(day + ahead);
    if (event && event !== eventOn(day)) return { event, ahead };
  }
  return null;
}
const ready = (s, event) => event.needs(s).every(n => n.ok);
function eventCrowd(s) {
  const event = eventOn(s.day);
  if (!event) return 1;
  if (!event.rival) return ready(s, event) ? 1.9 : 1.4;
  const met = event.needs(s).filter(n => n.ok).length;
  return [0.6, 0.75, 0.9, 1.1][met];
}

// ---------- kondisi pasar: kebersihan, warga, listrik, izin, kelaikan, tenaga ----------
const clamp = (n, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, n));
const IZIN_DAYS = 10, RAZIA_AT = 20 * 60;
const PARKIR = { resmi: 2000, mahal: 5000 };
const POLICIES = {
  qris:  { name: 'Terima QRIS', effect: 'Transaksi 15% lebih cepat. Potongan 0,7% dari omzet.' },
  shift: { name: 'Shift bergilir', effect: 'Penjual jauh lebih jarang kelelahan. Upah Rp8.000 per lapak per malam.' },
  latih: { name: 'Pelatihan higiene', effect: 'Lapak makanan lebih lama bersih. Rp4.000 per lapak makanan per malam.' },
  kas:   { name: 'Kas RT & warga', effect: 'Hubungan warga naik tiap malam. Iuran Rp20.000 dikali tingkat kota.' },
  searah: { name: 'Lorong searah', effect: 'Tiap blok menampung 50% lebih banyak orang. Petugas Rp15.000 dikali tingkat kota.' },
};
const count = (s, type) => s.stalls.filter(st => st?.type === type && !st.work).length;
const isRide = type => GOODS[type].size === 4;
// Wahana dengan kelaikan habis disegel: tidak menerima penumpang sampai diservis.
const isOpen = st => isStall(st) && !(isRide(st.type) && st.kondisi <= 0);
const variety = s => new Set(s.stalls.filter(isStall).map(st => st.type)).size;
const powerUse = s => s.stalls.reduce((sum, st) => sum + (st && !st.work ? GOODS[st.type].daya ?? 1 : 0), 0);
const powerCap = s => 18 + 10 * (s.blocks.filter(Boolean).length - 1) + 24 * count(s, 'genset');
const overload = s => powerUse(s) > powerCap(s);
const monthDay = day => (day - 1) % 30 + 1;
const payday = day => (monthDay(day) <= 7 ? 'muda' : monthDay(day) >= 23 ? 'tua' : '');
const permitDays = s => s.izin - s.day + 1; // termasuk hari ini
const permitCost = s => 40000 * s.blocks.filter(Boolean).length * (s.city + 1) * (s.warga < 30 ? 2 : 1);
function renewPermit(s) {
  if (!pay(s, permitCost(s), 'bills')) return false;
  s.izin = Math.max(s.izin, s.day - 1) + IZIN_DAYS;
  return true;
}
const careCost = st => (isRide(st.type) ? Math.round(GOODS[st.type].build * 0.12) : 10000);
function care(s, i) {
  const st = s.stalls[i];
  if (!st || st.work || !(GOODS[st.type].food || isRide(st.type)) || st.kondisi >= 100 || !pay(s, careCost(st), 'bills')) return false;
  st.kondisi = 100;
  return true;
}
function togglePolicy(s, key) {
  if (!Object.hasOwn(POLICIES, key)) return false;
  s.policy[key] = !s.policy[key];
  return true;
}
// Libur semalam: diputuskan sebelum pasar dibuka.
function rest(s) {
  if (s.time >= OPEN || s.libur) return false;
  s.libur = true;
  return true;
}

// Semua yang menaik-turunkan jumlah pengunjung pada jam tertentu; dipakai aturan dan panel.
function factors(s, hour = 2) {
  const list = [], add = (name, value) => value !== 1 && list.push({ name, value });
  const missing = type => stallCount(s) >= FACILITY_MIN_STALLS && !has(s, type);
  add(cityOf(s).name, cityOf(s).crowd);
  add('Acara', eventCrowd(s));
  if (has(s, 'panggung')) add('Panggung hiburan', 1.1);
  if (hour >= 3 && missing('toilet')) add('Tidak ada toilet', 0.75);
  if (hour <= 1 && missing('mushola')) add('Tidak ada mushola', 0.8);
  if (payday(s.day)) add(`Tanggal ${payday(s.day)}`, payday(s.day) === 'muda' ? 1.15 : 0.85);
  add('Jualan beragam', 1 + 0.03 * clamp(variety(s) - 3, 0, 8));
  if (has(s, 'lesehan')) add('Tempat duduk nyaman', 1.05);
  if (s.bersih < 50) add('Pasar kotor', 0.85);
  if (s.warga < 30) add('Warga protes', 0.8);
  else if (s.warga >= 85) add('Didukung warga', 1.08);
  if (overload(s)) add('Daya listrik kurang', 0.85);
  if (s.parking && s.tarif === 'mahal') add('Parkir kemahalan', 0.92);
  if (permitDays(s) <= 0) add('Izin keramaian habis', 0.9);
  return list;
}

// Daya tarik letak: blok dekat gerbang lebih ramai, wahana dan panggung menarik lapak sebloknya.
const GATE_PULL = [1.15, 1.15, 1.1, 1.1, 1, 1, 0.95, 0.95, 0.9, 0.9, 0.85, 0.85];
const isAnchor = st => !!st && !st.work && (isRide(st.type) || st.type === 'panggung');
function pull(s, plot) {
  const b = blockOf(plot), st = s.stalls[plot];
  const anchored = !isRide(st.type) && s.stalls.some((o, i) => blockOf(i) === b && isAnchor(o));
  return GATE_PULL[b] * (anchored ? 1.2 : 1);
}
const patience = s => PATIENCE + (has(s, 'lesehan') ? 15 : 0);
const slowness = s => (s.lelah > 60 ? 1.25 : 1) * (s.policy.qris ? 0.85 : 1);

// Upah, iuran, dan potongan dari kebijakan yang aktif.
function policyCost(s, revenue = 0) {
  const food = s.stalls.filter(st => isStall(st) && GOODS[st.type].food).length;
  return (s.policy.shift ? 8000 * stallCount(s) : 0) + (s.policy.latih ? 4000 * food : 0) +
    (s.policy.kas ? 20000 * (s.city + 1) : 0) + (s.policy.searah ? 15000 * (s.city + 1) : 0) + (s.policy.qris ? Math.round(revenue * 0.007) : 0);
}

// ---------- karyawan ----------
const TRAITS = {
  cepat:  { name: 'Cekatan', effect: 'melayani jauh lebih cepat' },
  ramah:  { name: 'Ramah', effect: 'menarik lebih banyak pembeli' },
  rapi:   { name: 'Rapi', effect: 'lapak makanan lebih lama bersih' },
  teliti: { name: 'Teliti', effect: 'wahana lebih awet' },
};
const STAFF_NAMES = ['Sari', 'Budi', 'Wati', 'Joko', 'Rina', 'Agus', 'Dewi', 'Bayu', 'Tari', 'Eko', 'Lina', 'Dodi', 'Maya', 'Raka'];
const MAX_STAFF = 24, TIRED = 30;
// Tiga pelamar per hari, sama sepanjang hari itu.
function candidates(day) {
  return [0, 1, 2].map(n => {
    const h = (day * 2654435761 + n * 40503) >>> 0, skill = 1 + ((h >>> 9) % 3);
    return { id: `${day}-${n}`, name: STAFF_NAMES[(day * 3 + n) % STAFF_NAMES.length], trait: Object.keys(TRAITS)[(h >>> 4) % 4], skill, wage: 12000 * skill };
  });
}
function hire(s, id) {
  const c = candidates(s.day).find(c => c.id === id);
  if (!c || s.staff.length >= MAX_STAFF || s.staff.some(p => p.id === id) || !pay(s, c.wage, 'bills')) return false;
  s.staff.push({ ...c, stamina: 100, plot: null });
  return true;
}
function assign(s, id, plot) {
  const person = s.staff.find(p => p.id === id);
  if (!person || (plot !== null && !isStall(s.stalls[plot]))) return false;
  if (plot !== null) s.staff.forEach(p => { if (p.plot === plot) p.plot = null; });
  person.plot = plot;
  return true;
}
function dismiss(s, id) {
  const before = s.staff.length;
  s.staff = s.staff.filter(p => p.id !== id);
  return s.staff.length < before;
}
// Seberapa kuat sifat karyawan di petak itu (0 = tidak ada atau terlalu lelah).
const skillAt = (s, plot, trait) => {
  const p = s.staff.find(p => p.plot === plot);
  return p && p.stamina >= TIRED && p.trait === trait ? p.skill : 0;
};
const serveSpeed = (s, plot) => {
  const p = s.staff.find(p => p.plot === plot);
  return !p || p.stamina < TIRED ? 1 : 1 - (p.trait === 'cepat' ? 0.12 : 0.04) * p.skill;
};
const wagesOf = s => s.staff.reduce((sum, p) => sum + p.wage, 0);

// ---------- kepadatan dan bising ----------
const CROWD_WINDOW = 15;
// Orang per 15 menit yang masih nyaman di satu blok.
const blockCapacity = s => Math.round(16 * cityOf(s).crowd * (s.policy.searah ? 1.5 : 1));
const recentIn = (s, b) => (s.traffic[b] ?? []).filter(t => t > s.time - CROWD_WINDOW).length;
const crowded = (s, b) => recentIn(s, b) >= blockCapacity(s);
// Kampung warga ada di sisi barat: blok barat paling terasa bisingnya.
const NOISE_BY_BLOCK = [2, 1.5, 2, 1.5, 1, 1, 0.8, 0.8, 0.5, 0.5, 0.4, 0.4];
const loudness = type => (type === 'panggung' ? 3 : type === 'genset' || GOODS[type].size === 4 ? 2 : 0);
const noiseOf = s => Math.round(s.stalls.reduce((sum, st, i) => sum + (st && !st.work ? loudness(st.type) * NOISE_BY_BLOCK[blockOf(i)] : 0), 0));

// Dipanggil sekali saat tutup: memperbarui kondisi dan mengembalikan peristiwa malam itu.
function settle(s, night, random) {
  const notes = [], scale = s.city + 1;
  let fine = 0, rep = 0, other = 0;
  const posko = has(s, 'posko'), open = !s.libur && night.visitors > 0;
  const selling = s.stalls.filter(isStall);

  // Keracunan dan kecelakaan hanya terjadi kalau perawatan diabaikan.
  const dirty = open && selling.find(st => GOODS[st.type].food && st.kondisi < 20);
  if (dirty) {
    fine += (posko ? 25000 : 60000) * scale;
    rep -= posko ? 0.5 : 1;
    s.warga -= 8;
    notes.push(`Pembeli sakit perut setelah jajan di lapak ${GOODS[dirty.type].name}. Bersihkan lapak sebelum terlalu kotor.`);
  }
  if (open) selling.filter(st => isRide(st.type) && st.kondisi > 0).forEach(st => {
    st.kondisi = clamp(st.kondisi - (s.weather === 'gerimis' ? 14 : 9) * (1 - 0.2 * skillAt(s, s.stalls.indexOf(st), 'teliti')));
    if (st.kondisi >= 40 || random() >= (40 - st.kondisi) / 40) return;
    st.kondisi = 0;
    fine += (posko ? 75000 : 200000) * scale;
    rep -= posko ? 1 : 1.5;
    s.warga -= 15;
    notes.push(`${GOODS[st.type].name} rusak saat beroperasi dan disegel. Servis wahana sebelum kelaikannya di bawah 40.`);
  });
  // Lapak dibersihkan seadanya tiap malam.
  s.stalls.forEach(st => {
    if (st && GOODS[st.type].food) st.kondisi = clamp(st.kondisi + 8 + (s.policy.latih ? 10 : 0) + (has(s, 'wastafel') ? 6 : 0) + (s.libur ? 30 : 0));
  });

  if (open && s.parking) other += Math.round(night.visitors * 0.4) * PARKIR[s.tarif];
  if (open && has(s, 'banksampah')) other += night.sold * 150 * count(s, 'banksampah');
  const cleanedBy = 20 + 45 * count(s, 'sampah') + 35 * count(s, 'banksampah') + (s.libur ? 30 : 0);
  s.bersih = clamp(s.bersih + cleanedBy);

  // Dibatasi 12, supaya pasar besar masih bisa diimbangi Kas RT (+6) dan lapangan kerja (+7).
  const noise = open ? Math.min(12, noiseOf(s)) : 0;
  const trash = s.bersih < 50 ? 6 : 0;
  const parking = !open ? 0 : s.parking ? (s.tarif === 'mahal' ? 5 : 0) : night.visitors > 60 ? 4 : 0;
  const good = open ? Math.min(6, Math.floor(stallCount(s) / 2)) + 1 : 5;
  s.warga = clamp(s.warga + good + (s.policy.kas ? 6 : 0) - noise - trash - parking);

  s.lelah = clamp(s.libur ? s.lelah - 60 : open ? s.lelah + (s.policy.shift ? 3 : 10) : s.lelah - 20);
  // Yang sudah terlalu lelah beristirahat sendiri (tanpa bonus) sampai pulih; pemain tidak perlu mengurusnya.
  const tired = [];
  s.staff.forEach(p => {
    const before = p.stamina;
    p.stamina = clamp(before + (s.libur ? 60 : p.plot === null || before < TIRED ? 40 : !open ? 20 : s.policy.shift ? -5 : -12));
    if (before >= TIRED && p.stamina < TIRED) tired.push(p.name);
  });
  if (tired.length) notes.push(`${tired.slice(0, 3).join(', ')}${tired.length > 3 ? ` dan ${tired.length - 3} lainnya` : ''} kelelahan dan akan memulihkan diri dulu.`);
  if (night.sesak) notes.push(`${night.sesak} pembeli terjebak di blok yang sesak. Sebar lapak laris ke blok lain atau pakai lorong searah.`);
  return { notes, fine, rep, other };
}

// ---------- kejadian mendadak ----------
const INCIDENT_MINUTES = 60;
const INCIDENTS = {
  anak: { title: 'Seorang anak terpisah dari keluarganya', options: s => [
    ...(has(s, 'info') ? [{ id: 'umumkan', label: 'Umumkan lewat pos informasi', cost: 0, rep: 0.5, text: 'Orang tuanya langsung datang. Anak itu pulang dengan selamat.' }] : []),
    { id: 'cari', label: 'Cari keluarganya keliling pasar', cost: 0, rep: 0, text: 'Setelah berkeliling, keluarganya ketemu. Anak itu selamat.' },
    { id: 'tunggu', label: 'Minta penjual terdekat menjaganya', cost: 0, rep: -0.5, text: 'Keluarganya lama datang, tapi anak itu aman.', last: true },
  ] },
  copet: { title: 'Ada copet di keramaian', options: s => [
    ...(has(s, 'keamanan') ? [{ id: 'satpam', label: 'Kerahkan petugas pos keamanan', cost: 0, rep: 0.5, text: 'Copet tertangkap, dompet kembali.' }] : []),
    { id: 'sewa', label: 'Sewa satpam tambahan', cost: 40000, rep: 0, text: 'Copetnya kabur, pasar kembali tenang.' },
    { id: 'biar', label: 'Biarkan saja', cost: 0, rep: -0.5, text: 'Pengunjung kecewa merasa tidak aman.', last: true },
  ] },
  listrik: { title: 'Listrik padam', options: () => [
    { id: 'genset', label: 'Nyalakan genset cadangan', cost: 60000, rep: 0, text: 'Lampu menyala lagi, pasar tetap ramai.' },
    { id: 'tunggu', label: 'Tunggu PLN', cost: 0, rep: -0.5, slow: 0.4, text: 'Sejam gelap, banyak yang pulang.', last: true },
  ] },
  kebakaran: { title: 'Api menyambar kompor lapak!', when: s => stallCount(s) >= 4 && s.stalls.some(st => isStall(st) && GOODS[st.type].fire), options: s => [
    ...(has(s, 'damkar') ? [{ id: 'apar', label: 'Padamkan dengan APAR', cost: 0, rep: 0.5, text: 'Api padam dalam hitungan detik.' }] : []),
    { id: 'damkar', label: 'Panggil damkar kota', cost: 80000, rep: -0.5, text: 'Api padam, tapi pengunjung sempat panik.' },
    { id: 'seadanya', label: 'Siram seadanya', cost: 0, rep: -1, slow: 0.5, warga: -10, text: 'Api merembet sebelum padam. Banyak yang pulang.', last: true },
  ] },
  korsleting: { title: 'Kabel panas, listrik hampir korsleting', when: s => overload(s), options: () => [
    { id: 'teknisi', label: 'Panggil teknisi', cost: 75000, rep: 0, text: 'Sambungan dirapikan, aman untuk malam ini.' },
    { id: 'padamkan', label: 'Padamkan sebagian lampu', cost: 0, rep: 0, slow: 0.7, text: 'Pasar remang-remang, tapi aman.' },
    { id: 'biar', label: 'Biarkan', cost: 0, rep: -1, slow: 0.4, warga: -12, text: 'Kabel meletup dan seorang anak nyaris tersengat. Warga marah.', last: true },
  ] },
  preman: { title: 'Preman meminta "uang keamanan"', when: s => s.day > 3, options: s => [
    ...(has(s, 'keamanan') && permitDays(s) > 0 ? [{ id: 'lapor', label: 'Tunjukkan izin, panggil petugas', cost: 0, rep: 0.5, warga: 5, text: 'Pedagang lain lega: pungli ditolak bersama petugas.' }] : []),
    { id: 'bayar', label: 'Bayar saja', cost: 30000, rep: 0, warga: -4, text: 'Mereka pergi, dan pasti akan kembali.' },
    { id: 'tolak', label: 'Tolak mentah-mentah', cost: 0, rep: -0.5, slow: 0.6, text: 'Terjadi keributan, sebagian pengunjung pergi.', last: true },
  ] },
  warga: { title: 'Warga sekitar mengeluh bising dan macet', when: s => s.warga < 45, options: s => [
    { id: 'sembako', label: 'Bagikan sembako', cost: 100000 * (s.city + 1), rep: 0, warga: 25, text: 'Warga tersenyum lagi.' },
    { id: 'kecilkan', label: 'Kecilkan suara dan minta maaf', cost: 0, rep: 0, slow: 0.7, warga: 12, text: 'Suasana mereda walau pasar agak sepi.' },
    { id: 'abaikan', label: 'Abaikan', cost: 0, rep: -0.5, warga: -12, text: 'Keluhan warga sampai ke kelurahan.', last: true },
  ] },
  razia: { title: 'Satpol PP: izin keramaian sudah habis', when: () => false, options: s => [
    { id: 'urus', label: 'Urus izin di tempat (denda dua kali lipat)', cost: permitCost(s) * 2, rep: 0, izin: true, text: 'Izin terbit, pasar lanjut.' },
    { id: 'tutup', label: 'Tutup lebih awal', cost: 0, rep: -0.5, slow: 0, until: CLOSE, warga: -5, text: 'Pasar dibubarkan lebih awal.', last: true },
  ] },
  hujan: { title: 'Hujan deras turun', options: () => [
    { id: 'terpal', label: 'Pasang terpal tambahan', cost: 45000, rep: 0.5, text: 'Pengunjung berteduh dan tetap belanja.' },
    { id: 'tunggu', label: 'Tunggu reda', cost: 0, rep: 0, slow: 0.4, text: 'Sejam sepi sampai hujan reda.', last: true },
  ] },
};

function resolve(s, id) {
  if (!s.incident) return null;
  const options = INCIDENTS[s.incident.type].options(s);
  const choice = options.find(o => o.id === id);
  if (!choice || !(choice.cost === 0 || pay(s, choice.cost, 'bills'))) return null;
  s.rep = Math.min(5, Math.max(1, s.rep + choice.rep));
  if (choice.slow !== undefined) s.slow = { until: choice.until ?? s.time + 60, factor: choice.slow };
  s.warga = clamp(s.warga + (choice.warga ?? 0));
  if (choice.izin) s.izin = s.day - 1 + IZIN_DAYS;
  s.night.incident = { type: s.incident.type, text: choice.text };
  s.incident = null;
  return choice;
}

// ---------- biaya harian dan koperasi ----------
const isStall = st => !!st && !st.work && !GOODS[st.type].facility;
function bills(s) {
  const rent = s.lots.reduce((sum, own, i) => sum + (own && s.stalls[i] ? 1000 * sizeOf(i) : 0), 0);
  const wages = s.stalls.reduce((sum, st) => sum + (!st ? 0 : GOODS[st.type].facility ? FACILITY_WAGE : st.level === MAX_LEVEL ? 10000 : 0), 0);
  return rent + wages + policyCost(s) + wagesOf(s);
}
function borrow(s) {
  if (s.debt > 0) return false;
  s.money += LOAN;
  s.today.loan += LOAN;
  s.debt = Math.round(LOAN * 1.1);
  return true;
}
function repay(s) {
  const amount = Math.min(s.money, s.debt);
  if (!amount) return false;
  s.debt -= amount;
  return pay(s, amount, 'bills');
}

// ---------- pindah kota ----------
const canMove = s => s.city < CITIES.length - 1 && s.money >= cityOf(s).target && s.rep >= MOVE_REP;
const branchIncome = s => Math.round(Math.max(0, s.profits.reduce((a, b) => a + b, 0) / Math.max(1, s.profits.length)) * 0.4);
// 30% uang dibawa, dibatasi supaya kota baru tidak langsung terbeli semua.
const carryOver = s => Math.max(500000, Math.min(Math.round(s.money * 0.3), 3000000 * (s.city + 1) ** 2));
function moveCity(s) {
  if (!canMove(s)) return false;
  s.branches.push({ city: s.city, income: branchIncome(s), level: 1 });
  const fresh = newState();
  Object.assign(s, {
    city: s.city + 1, money: carryOver(s), blocks: fresh.blocks, lots: fresh.lots, stalls: fresh.stalls,
    stock: fresh.stock, orders: [], night: fresh.night, lines: {}, traffic: {}, staff: [], profits: [], parking: false, won: false, incident: null, slow: null, rep: 3, time: MORNING,
    bersih: 100, warga: 70, lelah: 0, libur: false, izin: s.day + IZIN_DAYS - 1,
  });
  s.today = emptyDay(s.money);
  s.last = null;
  return true;
}
const branchUpgradeCost = branch => branch.income * 10;
function upgradeBranch(s, n) {
  const branch = s.branches[n];
  if (!branch || branch.level >= MAX_LEVEL || !branch.income || !pay(s, branchUpgradeCost(branch))) return false;
  branch.level++;
  branch.income = Math.round(branch.income * 1.25);
  return true;
}

// Lama pengerjaan (menit game) menurut ukuran; peningkatan ke level 3 dua kali lebih lama.
const BUILD_MINUTES = { 2: 60, 3: 120, 4: 180 };
const buildTime = type => BUILD_MINUTES[GOODS[type].size];
const upgradeTime = st => buildTime(st.type) * st.level;
const working = st => !!st && st.work > 0;

function complete(s, st) {
  delete st.work;
  delete st.total;
  if (!st.next) return;
  const fair = fairPrice(st);
  st.level = st.next;
  delete st.next;
  s.recipes[st.type] = Math.max(st.level, s.recipes[st.type] ?? 1);
  // Harga jual ikut naik sebanding, dibulatkan ke 500.
  st.price = Math.round((st.price * fairPrice(st)) / fair / 500) * 500;
}

// Memajukan semua pekerjaan; mengembalikan petak yang baru selesai.
function advanceWork(s, minutes, events = []) {
  s.stalls.forEach((st, plot) => {
    if (!working(st)) return;
    st.work -= minutes;
    if (st.work > 0) return;
    const upgraded = !!st.next;
    complete(s, st);
    events.push({ kind: 'built', plot, upgraded, mission: claim(s) });
  });
  return events;
}
const finishWork = s => advanceWork(s, Infinity);

const BLOCKS = [
  { name: 'Lapangan Kampung', price: 0, lot: 30000 },
  { name: 'Pelataran Pasar', price: 300000, lot: 60000 },
  { name: 'Tepi Sungai', price: 900000, lot: 100000 },
  { name: 'Alun-Alun', price: 2200000, lot: 150000 },
  { name: 'Dermaga Timur', price: 4000000, lot: 200000 },
  { name: 'Taman Lampion', price: 6000000, lot: 250000 },
  { name: 'Gang Kuliner', price: 9000000, lot: 300000 },
  { name: 'Plaza Utama', price: 13000000, lot: 400000 },
  { name: 'Pelataran Stasiun', price: 18000000, lot: 500000 },
  { name: 'Arena Wahana', price: 25000000, lot: 550000 },
  { name: 'Promenade Lampu', price: 34000000, lot: 600000 },
  { name: 'Taman Budaya', price: 45000000, lot: 700000 },
];
// Posisi petak di dalam blok (kolom, baris, sisi). Sengaja beda ukuran dan berjarak.
const LAYOUT = [[1, 1, 2], [5, 1, 3], [11, 1, 2], [1, 6, 4], [7, 7, 2], [11, 6, 3]];
const BLOCK_SIZE = LAYOUT.length, PLOTS = BLOCKS.length * BLOCK_SIZE;
const blockOf = i => Math.floor(i / BLOCK_SIZE);
const sizeOf = i => LAYOUT[i % BLOCK_SIZE][2];
const lotPrice = i => BLOCKS[blockOf(i)].lot * { 2: 1, 3: 2, 4: 4 }[sizeOf(i)];

// demand = seberapa dicari tiap jualan; crowd = pengali jumlah pengunjung.
const WEATHER = {
  cerah:   { name: 'Cerah', icon: '☀️', crowd: 1, demand: {}, tip: 'Hari biasa.' },
  gerah:   { name: 'Gerah', icon: '🥵', crowd: 1, demand: { esteh: 3 }, tip: 'Es Teh diserbu.' },
  gerimis: { name: 'Gerimis', icon: '🌧️', crowd: 0.65, demand: { cilok: 3, nasgor: 2 }, tip: 'Sepi, yang hangat dicari.' },
  minggu:  { name: 'Malam Minggu', icon: '🎉', crowd: 1.6, demand: { komidi: 2, bianglala: 2, pancing: 2, mainan: 2 }, tip: 'Ramai keluarga!' },
};
const HOUR_WEIGHT = [1, 1.6, 2, 1.7, 1.1, 0.6]; // jam 17..22

const stallCount = s => s.stalls.filter(isStall).length;
const MISSIONS = [
  { text: 'Punya 2 lapak', reward: 20000, done: s => stallCount(s) >= 2 },
  { text: 'Layani 20 pembeli dalam semalam', reward: 40000, done: (s, n) => n?.sold >= 20 },
  { text: 'Omzet Rp250.000 dalam semalam', reward: 60000, done: (s, n) => n?.revenue >= 250000 },
  { text: 'Dirikan lapak petak 3x3', reward: 75000, done: s => s.stalls.some(st => st && GOODS[st.type].size === 3) },
  { text: 'Tingkatkan lapak sampai level 3', reward: 75000, done: s => s.stalls.some(st => st?.level === MAX_LEVEL) },
  { text: 'Beli blok lahan kedua', reward: 100000, done: s => s.blocks[1] },
  { text: 'Pasang wahana petak 4x4', reward: 150000, done: s => s.stalls.some(st => st && GOODS[st.type].size === 4) },
  { text: 'Bangun parkiran', reward: 150000, done: s => s.parking },
  { text: 'Raih reputasi 5 bintang', reward: 150000, done: s => s.rep === 5 },
  { text: 'Kuasai keempat blok lahan', reward: 500000, done: s => s.blocks.slice(0, 4).every(Boolean) },
  { text: 'Jual 6 jenis jualan sekaligus', reward: 250000, done: s => variety(s) >= 6 },
  { text: 'Layani 150 pembeli dan pasar tetap bersih (70+)', reward: 300000, done: (s, n) => n?.sold >= 150 && s.bersih >= 70 },
  { text: 'Dipercaya warga: hubungan warga 90', reward: 300000, done: s => s.warga >= 90 },
  { text: 'Pasang 3 wahana', reward: 600000, done: s => s.stalls.filter(st => st && GOODS[st.type].size === 4).length >= 3 },
  { text: 'Kuasai 8 blok lahan', reward: 2000000, done: s => s.blocks.slice(0, 8).every(Boolean) },
];

const TALLY = ['visitors', 'sold', 'revenue', 'soldOut', 'pricey', 'browsing', 'queued', 'cost'];
const tally = () => Object.fromEntries(TALLY.map(k => [k, 0]));
const emptyNight = () => ({ ...tally(), sesak: 0, hours: [0, 0, 0, 0, 0, 0], stalls: {} });
const emptyDay = money => ({ start: money, supplies: 0, invest: 0, refund: 0, bills: 0, loan: 0, other: 0 });
const newState = () => ({
  v: 2, money: 250000, day: 1, time: MORNING, rep: 3, weather: 'cerah', mission: 0, won: false, parking: false,
  blocks: BLOCKS.map((_, b) => b === 0), lots: Array.from({ length: PLOTS }, (_, i) => i === 0 || i === 2),
  stalls: Array(PLOTS).fill(null), stock: Object.fromEntries(Object.keys(ITEMS).map(k => [k, 0])),
  orders: [], night: emptyNight(), queue: 0, group: 1, lines: {}, traffic: {}, staff: [],
  bersih: 100, warga: 70, lelah: 0, libur: false, izin: IZIN_DAYS, tarif: 'resmi', policy: Object.fromEntries(Object.keys(POLICIES).map(k => [k, false])),
  city: 0, branches: [], recipes: {}, profits: [], debt: 0, incident: null, slow: null, history: [], today: emptyDay(250000), last: null,
});

// kind: 'supplies' = belanja bahan, 'invest' = lahan, lapak, dan fasilitas.
function pay(s, amount, kind = 'invest') {
  if (s.money < amount) return false;
  s.money -= amount;
  s.today[kind] += amount;
  return true;
}
const buyBlock = (s, b) => b < cityOf(s).blocks && !s.blocks[b] && !!s.blocks[b - 1] && pay(s, BLOCKS[b].price) && (s.blocks[b] = true);
const buyLot = (s, i) => !s.lots[i] && s.blocks[blockOf(i)] && pay(s, lotPrice(i)) && (s.lots[i] = true);
const buyParking = s => !s.parking && pay(s, PARKING_PRICE) && (s.parking = true);

const fairPrice = st => Math.round(GOODS[st.type].fair * FAIR_BY_LEVEL[st.level - 1]);
const serveTime = st => Math.round(GOODS[st.type].serve * SPEED_BY_LEVEL[st.level - 1]);
// Level 3 menambah satu karyawan.
const servers = st => (GOODS[st.type].seats ?? 1) + (st.level === MAX_LEVEL ? 1 : 0);
const stallName = st => (st.level === MAX_LEVEL ? GOODS[st.type].deluxe : GOODS[st.type].name);
const upgradeCost = st => GOODS[st.type].build * st.level;
const fits = (type, i) => GOODS[type].size <= sizeOf(i);

function build(s, i, type) {
  if (!s.lots[i] || s.stalls[i] || !fits(type, i) || !pay(s, GOODS[type].build)) return false;
  const level = GOODS[type].facility ? 1 : s.recipes[type] ?? 1;
  const work = buildTime(type);
  s.stalls[i] = { type, level, price: GOODS[type].facility ? 0 : fairPrice({ type, level }), kondisi: 100, work, total: work };
  return true;
}

function upgrade(s, i) {
  const st = s.stalls[i];
  if (GOODS[st.type].facility || st.work || st.level >= MAX_LEVEL || !pay(s, upgradeCost(st))) return false;
  st.work = st.total = upgradeTime(st);
  st.next = st.level + 1;
  return true;
}

function demolish(s, i) {
  if (!s.stalls[i]) return false;
  s.money += GOODS[s.stalls[i].type].build / 2;
  s.today.refund += GOODS[s.stalls[i].type].build / 2;
  s.stalls[i] = null;
  s.staff.forEach(p => { if (p.plot === i) p.plot = null; });
  return true;
}

function setPrice(s, i, delta) {
  const st = s.stalls[i];
  st.price = Math.max(500, st.price + delta);
}

// Harga grosir naik-turun tiap hari (80%..120%), sama sepanjang hari itu.
function marketPrice(item, day) {
  const n = [...item].reduce((a, c) => a * 31 + c.charCodeAt(0), day * 7919) >>> 0;
  return Math.round(ITEMS[item].cost * (0.8 + (n % 41) / 100) / 100) * 100;
}
const deliveryPrice = (item, day, qty, express = false) =>
  Math.round(marketPrice(item, day) * (express ? 1.4 : 1.15)) * qty + (express ? EXPRESS_FEE : DELIVERY_FEE);
const validQty = qty => Number.isInteger(qty) && qty > 0 && qty <= 999;
const marketOpen = s => s.time >= MARKET_OPEN && s.time < MARKET_CLOSE;

function buyMarket(s, item, qty) {
  if (!validQty(qty) || !marketOpen(s) || !pay(s, marketPrice(item, s.day) * qty, 'supplies')) return false;
  s.stock[item] += qty;
  return true;
}

const clockOf = s => s.day * 1440 + s.time;

function orderDelivery(s, item, qty, express = false) {
  if (!validQty(qty) || !pay(s, deliveryPrice(item, s.day, qty, express), 'supplies')) return false;
  const dur = express ? EXPRESS_MINUTES : DELIVERY_MINUTES;
  s.orders.push({ item, qty, dur, at: clockOf(s) + dur });
  return true;
}

// Makin mahal dari harga wajar, makin jarang dibeli; 1,6x harga wajar = tidak laku.
const buyChance = (price, fair) => Math.min(1, Math.max(0, 1.6 - price / fair));

function claim(s, night) {
  const m = MISSIONS[s.mission];
  if (!m || !m.done(s, night)) return null;
  s.money += m.reward;
  s.mission++;
  return m;
}

function visit(s, random) {
  const weather = WEATHER[s.weather];
  const open = s.stalls.map((st, i) => (isOpen(st) ? i : -1)).filter(i => i >= 0);
  const weights = open.map(i => {
    const o = s.stalls[i], queue = Math.min(...(s.lines[i] ?? [0])) - s.time;
    return (1 + 0.3 * (o.level - 1)) * (weather.demand[o.type] ?? 1) * (cityOf(s).demand[o.type] ?? 1) * pull(s, i) *
      (queue > 0 && queue <= patience(s) ? 1.1 : 1) * // antrean pendek terlihat laris
      (1 + 0.1 * skillAt(s, i, 'ramah')) * (crowded(s, blockOf(i)) ? 0.6 : 1) * // orang menghindari blok sesak
      (GOODS[o.type].food && o.kondisi < 45 ? 0.6 : 1);
  });
  let pick = random() * weights.reduce((a, b) => a + b, 0), n = 0;
  while (n < open.length - 1 && pick >= weights[n]) pick -= weights[n++];
  const plot = open[n], st = s.stalls[plot], item = GOODS[st.type].item;
  const event = { kind: 'visit', plot, price: 0, reason: '' };
  const row = (s.night.stalls[plot] ??= { type: st.type, ...tally() });
  const count = (key, amount = 1) => { s.night[key] += amount; row[key] += amount; };
  // Antrean: tiap pelayan menyimpan menit kapan ia kosong lagi.
  const line = (s.lines[plot] ??= []);
  while (line.length < servers(st)) line.push(0);
  const next = line.indexOf(Math.min(...line)), wait = Math.max(0, line[next] - s.time);
  event.wait = wait;
  count('visitors');
  const block = blockOf(plot), stuck = crowded(s, block);
  if (stuck) s.night.sesak++;
  s.traffic[block] = [...(s.traffic[block] ?? []).filter(t => t > s.time - CROWD_WINDOW), s.time];
  s.night.hours[Math.min(5, Math.max(0, Math.floor((s.time - 1 - OPEN) / 60)))]++;
  if (!s.stock[item]) { count('soldOut'); event.reason = 'habis'; }
  else if (wait > patience(s) - (stuck ? 10 : 0)) { count('queued'); event.reason = 'antre'; }
  else if (random() < buyChance(st.price, fairPrice(st))) {
    line[next] = Math.max(s.time, line[next]) + Math.round(serveTime(st) * slowness(s) * serveSpeed(s, plot));
    s.bersih = clamp(s.bersih - (GOODS[st.type].food ? 0.4 : 0.15));
    if (GOODS[st.type].food) st.kondisi = clamp(st.kondisi - 0.25 * (has(s, 'wastafel') ? 0.5 : 1) * (s.policy.latih ? 0.6 : 1) * (s.lelah > 60 ? 1.5 : 1) * (1 - 0.2 * skillAt(s, plot, 'rapi')));
    s.stock[item]--;
    s.money += st.price;
    count('sold');
    count('revenue', st.price);
    count('cost', marketPrice(item, s.day));
    event.price = st.price;
  } else {
    // Di harga wajar atau lebih murah, batal beli bukan salah harga: cuma lihat-lihat.
    const pricey = st.price > fairPrice(st);
    count(pricey ? 'pricey' : 'browsing');
    event.reason = pricey ? 'mahal' : 'lihat';
  }
  return event;
}

function deliver(s, until, events) {
  s.orders = s.orders.filter(o => {
    if (o.at > until) return true;
    s.stock[o.item] += o.qty;
    events.push({ kind: 'delivery', item: o.item, qty: o.qty });
    return false;
  });
}

// Saran dari angka malam itu, yang paling banyak merugikan disebut duluan.
function advice(report) {
  const tips = [];
  const rows = report.rows ?? [];
  [...rows].filter(r => r.soldOut).sort((a, b) => b.soldOut - a.soldOut).forEach(r => {
    const item = ITEMS[GOODS[r.type].item];
    tips.push({ lost: r.soldOut, text: `${GOODS[r.type].name}: ${r.soldOut} pembeli kecewa karena ${item.name} habis. Siapkan minimal ${r.visitors} untuk besok.` });
  });
  rows.filter(r => r.queued).forEach(r => tips.push({
    lost: r.queued, text: `${GOODS[r.type].name}: ${r.queued} pergi karena antre terlalu lama. Tingkatkan lapak atau tambah satu lagi.`,
  }));
  rows.filter(r => r.pricey && r.price > r.fair).forEach(r => tips.push({
    lost: r.pricey, text: `${GOODS[r.type].name}: ${r.pricey} batal karena harga Rp${r.price.toLocaleString('id-ID')} di atas wajar Rp${r.fair.toLocaleString('id-ID')}.`,
  }));
  tips.sort((a, b) => b.lost - a.lost);
  const spoiledValue = (report.spoiled ?? []).reduce((sum, x) => sum + x.value, 0);
  if (spoiledValue) tips.push({ lost: 0, text: `Bahan basi senilai Rp${spoiledValue.toLocaleString('id-ID')}. Beli bahan segar secukupnya, atau bangun Gudang Es.` });
  if (report.incident) tips.push({ lost: 0, text: report.incident.text });
  (report.notes ?? []).forEach(text => tips.push({ lost: 0, text }));
  (report.warnings ?? []).forEach(text => tips.push({ lost: 0, text }));
  if (report.agenda && !report.agenda.won) tips.push({ lost: 0, text: `${report.agenda.name}: persiapan belum lengkap, bonus terlewat.` });
  if (!report.visitors) tips.push({ lost: 0, text: 'Tidak ada pengunjung. Pastikan ada lapak sebelum jam 17.00.' });
  else if (!tips.length) tips.push({ lost: 0, text: 'Tidak ada yang kecewa. Saatnya menambah atau meningkatkan lapak.' });
  return tips.map(t => t.text);
}

// Peringatan dini untuk besok, supaya hukuman tidak datang tiba-tiba.
function warnings(s) {
  const out = [];
  if (permitDays(s) <= 2) out.push(permitDays(s) <= 0 ? 'Izin keramaian sudah habis. Urus di panel Kelola sebelum Satpol PP datang.' : `Izin keramaian tinggal ${permitDays(s)} malam.`);
  s.stalls.forEach(st => {
    if (!st || st.work) return;
    if (isRide(st.type) && st.kondisi < 50) out.push(`${GOODS[st.type].name}: kelaikan ${Math.round(st.kondisi)}. Servis dulu.`);
    if (GOODS[st.type].food && st.kondisi < 65) // jauh di atas batas keracunan (20)
      out.push(`${GOODS[st.type].name}: lapak kotor (${Math.round(st.kondisi)}). Bersihkan.`);
  });
  if (s.bersih < 50) out.push('Sampah menumpuk. Tambah Pos Kebersihan atau Bank Sampah.');
  if (s.warga < 45) out.push('Warga mulai keberatan. Kurangi bising, rapikan parkir, atau ikut Kas RT.');
  if (s.lelah > 60) out.push('Penjual kelelahan, layanan melambat. Liburkan semalam atau pakai shift bergilir.');
  if (overload(s)) out.push(`Listrik kelebihan beban (${powerUse(s)}/${powerCap(s)}). Bangun Genset atau beli blok.`);
  return [...new Set(out)];
}

function closeNight(s, random, events) {
  const night = s.night, before = s.rep;
  if (night.visitors) {
    const unhappy = (night.soldOut + night.pricey + night.queued) / night.visitors;
    s.rep = Math.min(5, Math.max(1, s.rep + (unhappy <= 0.1 ? 0.5 : unhappy >= 0.35 ? -0.5 : 0)));
  }
  const spoiled = [];
  Object.entries(ITEMS).forEach(([k, item]) => {
    const lost = Math.floor(s.stock[k] * (item.spoil ?? 0) * (has(s, 'pendingin') ? 0.5 : 1));
    s.stock[k] -= lost;
    if (lost) spoiled.push({ item: k, qty: lost, value: lost * marketPrice(k, s.day) });
  });
  if (s.incident) resolve(s, INCIDENTS[s.incident.type].options(s).find(o => o.last).id);
  const noCleaner = night.visitors > 20 && stallCount(s) >= FACILITY_MIN_STALLS && !has(s, 'sampah');
  if (noCleaner || s.bersih < 35) s.rep = Math.max(1, s.rep - 0.5);
  const event = eventOn(s.day);
  let agenda = null;
  if (event) {
    const won = ready(s, event) && night.visitors > 0;
    if (won) {
      const reward = EVENT_REWARD * (s.city + 1);
      s.money += reward;
      s.rep = Math.min(5, s.rep + 0.5);
      agenda = { name: event.name, won, reward };
    } else agenda = { name: event.name, won, reward: 0 };
  }
  const { notes, fine, rep, other } = settle(s, night, random);
  s.rep = Math.min(5, Math.max(1, s.rep + rep));
  s.money += other;
  s.today.other += other;
  const done = claim(s, night);
  // Sewa dan gaji; kekurangannya jadi utang koperasi.
  const due = (s.libur ? bills(s) - policyCost(s) : bills(s) + policyCost(s, night.revenue) - policyCost(s)) + fine, paid = Math.min(s.money, due);
  pay(s, paid, 'bills');
  s.debt += Math.round((due - paid) * 1.1);
  // Cicilan otomatis 10% dari omzet.
  const installment = Math.min(s.money, s.debt, Math.round(night.revenue * 0.1));
  if (installment) { pay(s, installment, 'bills'); s.debt -= installment; }
  // Kehabisan modal total: warga patungan kalau hubungannya baik.
  if (s.money < 20000 && s.warga >= 50 && s.stalls.some(isStall) && s.stalls.every(st => !isStall(st) || !s.stock[GOODS[st.type].item])) {
    s.money += 50000;
    s.today.other += 50000;
    notes.push('Modalmu habis. Warga patungan Rp50.000 supaya lapak tetap jalan.');
  }
  const branches = s.branches.reduce((sum, b) => sum + b.income, 0);
  s.money += branches;
  s.profits = [...s.profits, night.revenue - night.cost + other - due].slice(-7);
  // Baris per lapak dilengkapi harga saat tutup supaya saran bisa menyebut angkanya.
  const byType = {};
  Object.entries(night.stalls).forEach(([plot, row]) => {
    const total = (byType[row.type] ??= { type: row.type, count: 0, price: 0, fair: 0, ...tally() });
    total.count++;
    TALLY.forEach(k => { total[k] += row[k]; });
    const st = s.stalls[plot]?.type === row.type ? s.stalls[plot] : null;
    // Harga yang paling jauh di atas wajar dipakai untuk saran.
    if (st && (!total.fair || st.price / fairPrice(st) > total.price / total.fair)) Object.assign(total, { price: st.price, fair: fairPrice(st) });
  });
  const rows = Object.values(byType).sort((a, b) => b.revenue - a.revenue);
  const { start, supplies, invest, refund, bills: spent, loan, other: extra } = s.today;
  const report = {
    kind: 'close', day: s.day, ...night, rows, spoiled, mission: done, last: s.last,
    rep: s.rep, repChange: s.rep - before,
    agenda, debt: s.debt, notes, libur: s.libur, warnings: warnings(s),
    kondisi: { bersih: Math.round(s.bersih), warga: Math.round(s.warga), lelah: Math.round(s.lelah), izin: permitDays(s) - 1 },
    money: { start, end: s.money, supplies, invest, refund, bills: spent, loan, branches, other: extra,
      rewards: s.money - start - night.revenue + supplies + invest + spent - refund - loan - branches - extra },
  };
  report.tips = advice(report);
  events.push(report);
  // Catatan penjualan harian, dipakai halaman Riwayat.
  s.history = [...s.history, {
    day: s.day, city: s.city, visitors: night.visitors, sold: night.sold, revenue: night.revenue, cost: night.cost,
    spent: report.money.supplies + report.money.invest + report.money.bills, soldOut: night.soldOut, pricey: night.pricey,
    queued: night.queued, rep: s.rep, money: s.money,
    browsing: night.browsing, spoiled, tips: report.tips,
    items: Object.fromEntries(rows.map(r => [r.type, { sold: r.sold, revenue: r.revenue, soldOut: r.soldOut, pricey: r.pricey, queued: r.queued }])),
  }].slice(-HISTORY_DAYS);
  s.last = { revenue: night.revenue, sold: night.sold, visitors: night.visitors };
  s.today = emptyDay(s.money);
  // Pemain tidur; kiriman yang masih di jalan sudah sampai saat pagi.
  s.day++;
  s.time = MORNING;
  s.night = emptyNight();
  s.queue = 0;
  s.group = 1;
  s.lines = {};
  s.traffic = {};
  s.slow = null;
  s.libur = false;
  deliver(s, clockOf(s), events);
  advanceWork(s, Infinity, events); // tukang menyelesaikan sisanya semalaman
  const roll = random();
  s.weather = s.day % 7 === 0 ? 'minggu' : roll < 0.5 ? 'cerah' : roll < 0.75 ? 'gerah' : 'gerimis';
}

// Memajukan waktu; mengembalikan kejadian untuk dianimasikan. Berhenti setelah pasar tutup.
function tick(s, minutes, random = Math.random) {
  const events = [];
  for (let m = 0; m < minutes; m++) {
    s.time++;
    deliver(s, clockOf(s), events);
    advanceWork(s, 1, events);
    if (s.time === OPEN) events.push({ kind: 'open' });
    if (s.time > OPEN && s.time <= CLOSE && !s.libur && s.stalls.some(isOpen)) {
      const nightly = (10 + stallCount(s) * 7) * WEATHER[s.weather].crowd * (0.7 + 0.1 * s.rep) * (s.parking ? 1.25 : 1) *
        (1 + 0.08 * Math.min(4, s.stalls.filter(st => st?.level === MAX_LEVEL).length));
      const hour = Math.min(5, Math.floor((s.time - 1 - OPEN) / 60));
      let factor = factors(s, hour).reduce((total, f) => total * f.value, 1);
      if (s.slow && s.time < s.slow.until) factor *= s.slow.factor;
      s.queue += (nightly * factor * HOUR_WEIGHT[hour]) / 8 / 60;
      // Pengunjung datang berombongan 1-3 orang, supaya antrean bisa terbentuk.
      while (s.queue >= s.group) {
        for (let n = 0; n < s.group; n++) events.push(visit(s, random));
        s.queue -= s.group;
        s.group = 1 + Math.floor(random() * 3);
      }
    }
    // Paling banyak satu kejadian per malam; kalau tidak dijawab, pilihan terakhir yang berlaku.
    if (s.time === 18 * 60 && s.day > 2 && !s.libur && stallCount(s) >= 2 && random() < 0.5) s.night.at = 18 * 60 + 15 + Math.floor(random() * 180);
    if (s.night.at && s.time === s.night.at) {
      const eligible = Object.keys(INCIDENTS).filter(k => INCIDENTS[k].when?.(s) ?? true);
      const type = eligible[Math.floor(random() * eligible.length)];
      s.incident = { type, until: s.time + INCIDENT_MINUTES };
      events.push({ kind: 'incident', type });
    }
    if (s.time === RAZIA_AT && permitDays(s) <= 0 && !s.libur && !s.incident && stallCount(s)) {
      s.incident = { type: 'razia', until: s.time + INCIDENT_MINUTES };
      events.push({ kind: 'incident', type: 'razia' });
    }
    if (s.incident && s.time >= s.incident.until) {
      const fallback = INCIDENTS[s.incident.type].options(s).find(o => o.last);
      events.push({ kind: 'expired', text: resolve(s, fallback.id).text });
    }
    if (s.time >= CLOSE) { closeNight(s, random, events); break; }
  }
  return events;
}

function loadNight(n) {
  const num = v => (Number.isFinite(v) && v >= 0 ? v : 0);
  const counts = row => Object.fromEntries(TALLY.map(k => [k, num(row?.[k])]));
  return {
    ...counts(n),
    sesak: num(n?.sesak),
    hours: emptyNight().hours.map((_, h) => num(n?.hours?.[h])),
    stalls: Object.fromEntries(Object.entries(n?.stalls ?? {}).filter(([plot, row]) => plot < PLOTS && Object.hasOwn(GOODS, row?.type))
      .map(([plot, row]) => [plot, { type: row.type, ...counts(row) }])),
  };
}

// Save dari localStorage bisa rusak atau diedit; kalau tidak valid, mulai baru.
function load(json) {
  const fresh = newState();
  try {
    const s = JSON.parse(json);
    const num = n => Number.isFinite(n) && n >= 0;
    if (!num(s.money) || !num(s.day) || !Array.isArray(s.stalls)) return fresh;
    const common = {
      money: s.money, day: s.day, won: s.won === true, parking: s.parking === true,
      rep: s.rep >= 1 && s.rep <= 5 ? s.rep : 3,
      weather: Object.hasOwn(WEATHER, s.weather) ? s.weather : 'cerah',
      blocks: fresh.blocks.map((own, b) => own || s.blocks?.[b] === true),
    };
    if (s.v !== 2) {
      // Denah lama tidak cocok lagi: biaya lapak lama dikembalikan.
      const refund = s.stalls.reduce((sum, st) => sum + (Object.hasOwn(GOODS, st?.type) ? GOODS[st.type].build : 0), 0);
      return { ...fresh, ...common, money: s.money + refund, today: emptyDay(s.money + refund) };
    }
    const okStall = (st, i) => st === null || (Object.hasOwn(GOODS, st.type) && fits(st.type, i) &&
      num(st.price) && (st.kondisi === undefined || num(st.kondisi)) && [1, 2, 3].includes(st.level) && (st.work === undefined || (num(st.work) && num(st.total))) &&
      (st.next === undefined || [2, 3].includes(st.next)));
    // Save dengan blok lebih sedikit dilengkapi petak kosong.
    if (s.stalls.length < 4 * BLOCK_SIZE || s.stalls.length > PLOTS || s.stalls.length % BLOCK_SIZE || !s.stalls.every(okStall) || !num(s.time) || s.time >= CLOSE) return fresh;
    const stalls = fresh.stalls.map((_, i) => (s.stalls[i] ? { ...s.stalls[i], kondisi: clamp(s.stalls[i].kondisi ?? 100) } : null));
    const meter = (v, fallback) => (num(v) ? clamp(v) : fallback);
    const city = Number.isInteger(s.city) && s.city >= 0 && s.city < CITIES.length ? s.city : 0;
    return {
      ...fresh, ...common, time: Math.floor(s.time), stalls, city, debt: num(s.debt) ? s.debt : 0,
      bersih: meter(s.bersih, 100), warga: meter(s.warga, 70), lelah: meter(s.lelah, 0), libur: s.libur === true,
      izin: num(s.izin) ? s.izin : s.day + IZIN_DAYS - 1, // save lama dapat izin baru
      tarif: Object.hasOwn(PARKIR, s.tarif) ? s.tarif : 'resmi',
      policy: Object.fromEntries(Object.keys(POLICIES).map(k => [k, s.policy?.[k] === true])),
      staff: (Array.isArray(s.staff) ? s.staff : []).filter(p => typeof p?.id === 'string' && typeof p.name === 'string' && Object.hasOwn(TRAITS, p.trait) &&
        [1, 2, 3].includes(p.skill) && num(p.wage) && num(p.stamina)).slice(0, MAX_STAFF)
        .map(p => ({ id: p.id, name: p.name, trait: p.trait, skill: p.skill, wage: p.wage, stamina: clamp(p.stamina), plot: isStall(stalls[p.plot]) || stalls[p.plot]?.work ? p.plot : null })),
      branches: (Array.isArray(s.branches) ? s.branches : []).filter(b => CITIES[b.city] && num(b.income) && [1, 2, 3].includes(b.level)),
      recipes: Object.fromEntries(Object.entries(s.recipes ?? {}).filter(([k, v]) => Object.hasOwn(GOODS, k) && [1, 2, 3].includes(v))),
      profits: (Array.isArray(s.profits) ? s.profits : []).filter(Number.isFinite).slice(-7),
      incident: Object.hasOwn(INCIDENTS, s.incident?.type) && num(s.incident.until) ? s.incident : null,
      slow: num(s.slow?.until) && num(s.slow?.factor) ? s.slow : null,
      history: (Array.isArray(s.history) ? s.history : []).filter(d => HISTORY_KEYS.every(k => num(d?.[k])) && CITIES[d.city])
        .map(d => ({
          ...Object.fromEntries(HISTORY_KEYS.map(k => [k, d[k]])),
          // Catatan lama belum punya rincian ini; dibiarkan kosong, bukan diisi nol.
          ...(num(d.browsing) ? { browsing: d.browsing } : {}),
          ...(Array.isArray(d.spoiled) ? { spoiled: d.spoiled.filter(x => Object.hasOwn(ITEMS, x?.item) && num(x.qty) && num(x.value)) } : {}),
          tips: (Array.isArray(d.tips) ? d.tips : []).filter(t => typeof t === 'string'),
          items: Object.fromEntries(Object.entries(d.items ?? {}).filter(([k, v]) => Object.hasOwn(GOODS, k) && num(v?.sold) && num(v?.revenue))),
        })).slice(-HISTORY_DAYS),
      mission: Number.isInteger(s.mission) && s.mission >= 0 ? s.mission : 0,
      lots: fresh.lots.map((own, i) => own || s.lots?.[i] === true),
      stock: Object.fromEntries(Object.keys(ITEMS).map(k => [k, num(s.stock?.[k]) ? Math.floor(s.stock[k]) : 0])),
      orders: (s.orders ?? []).filter(o => Object.hasOwn(ITEMS, o.item) && num(o.qty) && num(o.at))
        .map(o => ({ item: o.item, qty: Math.floor(o.qty), at: o.at, dur: o.dur === EXPRESS_MINUTES ? EXPRESS_MINUTES : DELIVERY_MINUTES })),
      night: loadNight(s.night),
      today: Object.fromEntries(Object.entries(emptyDay(s.money)).map(([k, v]) => [k, num(s.today?.[k]) ? s.today[k] : v])),
      last: s.last && ['revenue', 'sold', 'visitors'].every(k => num(s.last[k])) ? s.last : null,
      queue: num(s.queue) ? s.queue : 0,
    };
  } catch {}
  return fresh;
}

if (typeof module !== 'undefined') {
  module.exports = {
    MORNING, OPEN, CLOSE, TARGET, PLOTS, BLOCK_SIZE, ITEMS, GOODS, BLOCKS, LAYOUT, MISSIONS, DELIVERY_MINUTES,
    CITIES, EVENTS, INCIDENTS, cityOf, eventOn, upcoming, eventCrowd, resolve, bills, borrow, repay, canMove, moveCity, branchIncome,
    upgradeBranch, branchUpgradeCost, MOVE_REP, carryOver,
    buildTime, upgradeTime, finishWork,
    newState, load, tick, advice, serveTime, servers, stallName, upgradeCost, EXPRESS_MINUTES, PATIENCE, claim, build, upgrade, demolish, setPrice, fairPrice, fits, sizeOf, lotPrice,
    buyBlock, buyLot, buyParking, buyMarket, orderDelivery, marketPrice, deliveryPrice, marketOpen, buyChance,
    VENDORS, POLICIES, PARKIR, IZIN_DAYS, factors, pull, powerUse, powerCap, overload, payday, permitDays, permitCost,
    renewPermit, care, careCost, togglePolicy, rest, warnings, variety, patience,
    TRAITS, MAX_STAFF, candidates, hire, assign, dismiss, wagesOf, blockCapacity, crowded, noiseOf, NOISE_BY_BLOCK, loudness, GATE_PULL,
  };
}
