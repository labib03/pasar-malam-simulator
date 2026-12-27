// Penyewa Kios Sewa: pelamar bernama, tawar-menawar, kontrak, dan ceritanya.
import { FAIR_BY_LEVEL, GOODS } from './constants.js';

export const CONTRACT_DAYS = 7, MAX_HAGGLE = 3, HAGGLE_STEP = 0.1, SHARE_PREMIUM = 1.15, CHAPTER_NIGHTS = 3;
// Sewa punya batas sendiri, lebih longgar daripada pemasukan non-lapak lain (INCOME_SHARE).
export const RENT_SHARE = 0.4;

// sabar = berapa kali tawaran boleh dinaikkan sebelum pergi (bisa +1 tergantung harinya). telat = peluang tidak bayar semalam.
export const TEMPERS = {
  santai: { name: 'Santai', text: 'enak diajak tawar', sabar: 2, telat: 0.08 },
  teliti: { name: 'Teliti', text: 'jarang telat bayar', sabar: 1, telat: 0.02 },
  keras:  { name: 'Keras', text: 'sulit ditawar', sabar: 0, telat: 0.04 },
  royal:  { name: 'Royal', text: 'berani bayar, kadang telat', sabar: 2, telat: 0.15 },
};

// rate = pengali sewa; crowd = tambahan pengunjung pasar. Yang meramaikan membayar lebih murah.
export const TENANTS = [
  { id: 'ratna', name: 'Bu Ratna', trade: 'Kerupuk', temper: 'teliti', rate: 1, crowd: 0.02, story: [
    'Menata kerupuknya per warna. Katanya biar anaknya mau bantu jualan.', 'Anaknya sekarang ikut menghitung kembalian.', 'Pelanggan tetap mulai memesan untuk hajatan.', 'Kerupuk Bu Ratna kini dicari sampai kampung sebelah.'] },
  { id: 'darto', name: 'Pak Darto', trade: 'Akik', temper: 'santai', rate: 1.2, crowd: 0, story: [
    'Menggelar batu akik sambil bercerita soal masa mudanya.', 'Bapak-bapak mulai nongkrong di kiosnya.', 'Seorang kolektor dari kota datang mencarinya.', 'Kiosnya jadi tempat kumpul pecinta batu setiap malam.'] },
  { id: 'mira', name: 'Kak Mira', trade: 'Aksesori', temper: 'royal', rate: 1.35, crowd: 0.01, story: [
    'Modal pinjaman, tapi berani menawar sewa tinggi.', 'Gelang buatannya habis dalam semalam, lalu sepi seminggu.', 'Belajar mencatat uang, akhirnya tahu mana yang laku.', 'Pinjamannya lunas. Ia mentraktir semua tetangga kios.'] },
  { id: 'jono', name: 'Mas Jono', trade: 'Pengamen dan CD', temper: 'santai', rate: 0.75, crowd: 0.05, story: [
    'Bernyanyi di depan kios; CD-nya jarang laku.', 'Orang berhenti mendengar, lalu jajan di sekitarnya.', 'Lagunya tentang pasar malam ini mulai diputar di warung.', 'Jono punya penonton sendiri yang datang tiap malam.'] },
  { id: 'lilis', name: 'Teh Lilis', trade: 'Ramal dan jamu', temper: 'keras', rate: 1.4, crowd: 0.01, story: [
    'Tidak pernah mau menurunkan harga jamunya.', 'Ternyata jamunya manjur untuk masuk angin pedagang.', 'Ia diam-diam memberi gratis untuk yang tidak mampu.', 'Seluruh pasar memanggilnya "apotek malam".'] },
  { id: 'bimo', name: 'Bimo', trade: 'Sablon kaus', temper: 'royal', rate: 1.15, crowd: 0.02, story: [
    'Mahasiswa yang mencetak kaus pesanan di tempat.', 'Kaus bergambar lampion jadi oleh-oleh.', 'Skripsinya tentang pasar malam ini.', 'Lulus, tapi tetap memilih berjualan di sini.'] },
  { id: 'wak', name: 'Wak Haji Samin', trade: 'Barang bekas', temper: 'teliti', rate: 0.9, crowd: 0.03, story: [
    'Menjual radio dan lampu tua yang masih menyala.', 'Anak-anak belajar memperbaiki barang di kiosnya.', 'Menemukan foto lama pasar malam ini.', 'Fotonya dipajang di gapura; warga terharu.'] },
  { id: 'nia', name: 'Nia', trade: 'Tanaman hias', temper: 'keras', rate: 1.1, crowd: 0.02, story: [
    'Membawa pot kecil dengan sepeda motor.', 'Kiosnya paling hijau, banyak yang berfoto.', 'Mulai menerima pesanan taman rumah.', 'Membuka kebun sendiri, tapi kiosnya tidak ditinggal.'] },
];

const hash = (...n) => n.reduce((h, v) => (Math.imul(h ^ v, 2654435761) >>> 0), 17) >>> 4;
export const tenantInfo = id => TENANTS.find(t => t.id === id);
const kios = (s, plot) => (s.stalls[plot]?.type === 'kiossewa' && !s.stalls[plot].work ? s.stalls[plot] : null);
const rented = s => new Set(s.stalls.map(st => st?.tenant?.id).filter(Boolean));
const patienceOf = (s, plot, t) => Math.min(MAX_HAGGLE, TEMPERS[t.temper].sabar + (hash(s.day, plot, TENANTS.indexOf(t)) % 2));

const perVisitor = (st, t) => GOODS.kiossewa.income * FAIR_BY_LEVEL[st.level - 1] * t.rate;

// Tawaran awal; sewa tetap dihitung dari keramaian semalam.
export function baseOffer(s, plot, id) {
  const st = s.stalls[plot], t = tenantInfo(id);
  return {
    tetap: Math.round((perVisitor(st, t) * Math.max(60, s.last?.visitors ?? 0)) / 1000) * 1000,
    hasil: Math.round((perVisitor(st, t) * SHARE_PREMIUM) / 50) * 50,
  };
}

const nego = (s, st) => (st.nego?.day === s.day ? st.nego : { day: s.day, steps: {}, gone: [] });

// Tiga pelamar per kios per hari, tanpa yang sudah menyewa atau sudah tersinggung.
export function applicants(s, plot) {
  const st = kios(s, plot);
  if (!st || st.tenant) return [];
  const taken = rented(s), talk = nego(s, st);
  const order = TENANTS.map((t, n) => [hash(s.day, plot, n, 7), t]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  return order.filter(t => !taken.has(t.id)).slice(0, 3).filter(t => !talk.gone.includes(t.id)).map(t => {
    const step = talk.steps[t.id] ?? 0, up = 1 + HAGGLE_STEP * step, base = baseOffer(s, plot, t.id);
    return { ...t, step, tetap: Math.round((base.tetap * up) / 1000) * 1000, hasil: Math.round((base.hasil * up) / 50) * 50 };
  });
}

// Minta sewa lebih tinggi. 'naik' = disetujui, 'pergi' = tersinggung, false = tidak bisa ditawar lagi.
export function haggle(s, plot, id) {
  const st = kios(s, plot);
  if (!st) return false;
  if (st.tenant) {
    const lease = st.tenant;
    if (!lease.tawar || lease.id !== id || lease.step >= MAX_HAGGLE) return false;
    if (lease.step >= patienceOf(s, plot, tenantInfo(id))) { delete st.tenant; return 'pergi'; }
    lease.step++;
    lease.amount = Math.round(lease.amount * (1 + HAGGLE_STEP));
    return 'naik';
  }
  const a = applicants(s, plot).find(x => x.id === id);
  if (!a || a.step >= MAX_HAGGLE) return false;
  const talk = (st.nego = nego(s, st));
  if (a.step >= patienceOf(s, plot, a)) { talk.gone.push(id); return 'pergi'; }
  talk.steps[id] = a.step + 1;
  return 'naik';
}

export function acceptTenant(s, plot, id, mode) {
  const a = applicants(s, plot).find(x => x.id === id);
  if (!a || (mode !== 'tetap' && mode !== 'hasil')) return false;
  const st = s.stalls[plot];
  st.tenant = { id, mode, amount: a[mode], until: s.day + CONTRACT_DAYS, nights: 0, step: 0, tawar: false, senang: false };
  delete st.nego;
  return true;
}

// Saat kontrak bisa ditawar ulang: turunkan sewa (penyewa jadi betah dan tidak telat) atau biarkan.
export function renewTenant(s, plot, lower = false) {
  const lease = kios(s, plot)?.tenant;
  if (!lease?.tawar) return false;
  if (lower) lease.amount = Math.round(lease.amount * (1 - HAGGLE_STEP));
  lease.senang = lower;
  lease.tawar = false;
  return true;
}

export function evict(s, plot) {
  const st = kios(s, plot);
  if (!st?.tenant) return false;
  delete st.tenant;
  return true;
}

export const leases = s => s.stalls.map((st, plot) => ({ st, plot })).filter(x => x.st?.tenant && !x.st.work);

export const chapter = lease => Math.min(3, Math.floor(lease.nights / CHAPTER_NIGHTS));

// Cerita tamat: penyewa punya pelanggan sendiri, daya tariknya dua kali.
export const tenantBonus = s => leases(s).reduce((sum, { st }) => sum + tenantInfo(st.tenant.id).crowd * (chapter(st.tenant) === 3 ? 2 : 1), 0);

// Sewa semalam, sebelum batas RENT_SHARE.
export function collectRent(s, visitors, random) {
  let total = 0;
  const late = [];
  leases(s).forEach(({ st }) => {
    const lease = st.tenant, t = tenantInfo(lease.id);
    if (!lease.senang && random() < TEMPERS[t.temper].telat) late.push(t.name);
    else total += lease.mode === 'tetap' ? lease.amount : lease.amount * visitors;
  });
  return { total, late };
}

// Malam buka selesai: cerita maju, kontrak habis dibuka untuk ditawar. Saat offline tidak ada yang pergi.
export function ageLeases(s, away) {
  const notes = [];
  leases(s).forEach(({ st }) => {
    const lease = st.tenant, t = tenantInfo(lease.id), before = chapter(lease);
    lease.nights++;
    if (chapter(lease) > before) notes.push(`Kabar ${t.name}: ${t.story[chapter(lease)]}`);
    if (s.day < lease.until) return;
    if (!away && s.rep < 2.5) {
      delete st.tenant;
      notes.push(`${t.name} tidak memperpanjang kontrak karena pasar sedang kurang diminati.`);
      return;
    }
    Object.assign(lease, { until: s.day + CONTRACT_DAYS, step: 0, tawar: true });
    notes.push(`Kontrak ${t.name} diperpanjang. Sewanya bisa ditawar ulang di Kios Sewa.`);
  });
  return notes;
}
