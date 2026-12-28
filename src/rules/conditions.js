// Kondisi pasar: listrik, izin, perawatan, kepadatan, bising, dan pengaruh ke pengunjung.
import { FACILITY_MIN_STALLS, GOODS, OPEN, PATIENCE, clamp, isRide } from './constants.js';
import { pay } from './economy.js';
import { eventCrowd } from './events.js';
import { marketPerk } from './perks.js';
import { blockOf, cityOf } from './places.js';
import { count, has, stallCount, variety } from './stalls.js';

export const IZIN_DAYS = 10, RAZIA_AT = 20 * 60;

export const PARKIR = { resmi: 2000, mahal: 5000 };

export const powerUse = s => s.stalls.reduce((sum, st) => sum + (st && !st.work ? GOODS[st.type].daya ?? 1 : 0), 0);

export const powerCap = s => 18 + 10 * (s.blocks.filter(Boolean).length - 1) + 24 * count(s, 'genset') + marketPerk(s, 'daya');

export const overload = s => powerUse(s) > powerCap(s);

export const monthDay = day => (day - 1) % 30 + 1;

export const payday = day => (monthDay(day) <= 7 ? 'muda' : monthDay(day) >= 23 ? 'tua' : '');

export const permitDays = s => s.izin - s.day + 1; // termasuk hari ini

export const permitCost = s => 40000 * s.blocks.filter(Boolean).length * (s.city + 1) * (s.warga < 30 ? 2 : 1);

export function renewPermit(s) {
  if (!pay(s, permitCost(s), 'bills')) return false;
  s.izin = Math.max(s.izin, s.day - 1) + IZIN_DAYS;
  return true;
}

export const careCost = st => (isRide(st.type) ? Math.round(GOODS[st.type].build * 0.12) : 10000);

export function care(s, i) {
  const st = s.stalls[i];
  if (!st || st.work || !(GOODS[st.type].food || isRide(st.type)) || st.kondisi >= 100 || !pay(s, careCost(st), 'bills')) return false;
  st.kondisi = 100;
  return true;
}

// Libur semalam: diputuskan sebelum pasar dibuka.
export function rest(s) {
  if (s.time >= OPEN || s.libur || s.festival) return false;
  s.libur = true;
  return true;
}

// Promo malam ini: semua harga dipotong, pengunjung bertambah. Dipilih sebelum buka.
export const PROMO = { off: 0.15, crowd: 1.25 }, BUZZ_CROWD = 0.12;

export function promo(s) {
  if (s.time >= OPEN) return false;
  s.promo = !s.promo;
  return true;
}

// Semua yang menaik-turunkan jumlah pengunjung pada jam tertentu; dipakai aturan dan panel.
export function factors(s, hour = 2) {
  const list = [], add = (name, value) => value !== 1 && list.push({ name, value });
  const missing = type => stallCount(s) >= FACILITY_MIN_STALLS && !has(s, type);
  add(cityOf(s).name, cityOf(s).crowd);
  add('Acara', eventCrowd(s));
  if (s.festival) add('Festival Akbar', 2);
  if (s.promo) add('Promo malam ini', PROMO.crowd);
  if (s.buzz) add('Kabar mulut ke mulut', 1 + BUZZ_CROWD * s.buzz);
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
export const GATE_PULL = [1.15, 1.15, 1.1, 1.1, 1, 1, 0.95, 0.95, 0.9, 0.9, 0.85, 0.85];

export const isAnchor = st => !!st && !st.work && (isRide(st.type) || st.type === 'panggung');

export function pull(s, plot) {
  const b = blockOf(plot), st = s.stalls[plot];
  const anchored = !isRide(st.type) && s.stalls.some((o, i) => blockOf(i) === b && isAnchor(o));
  return GATE_PULL[b] * (anchored ? 1.2 : 1);
}

// Bantuan sementara dari kejadian antrean: nomor antrean (sabar) atau tenaga dadakan (cepat).
const help = s => (s.help && s.time < s.help.until ? s.help : {});
export const patience = s => PATIENCE + (has(s, 'lesehan') ? 15 : 0) + marketPerk(s, 'sabar') + (help(s).patience ?? 0);

export const slowness = s => (s.lelah > 60 ? 1.25 : 1) * (s.policy.qris ? 0.85 : 1) * (help(s).speed ?? 1);

// ---------- kepadatan dan bising ----------
export const CROWD_WINDOW = 15;

// Orang per 15 menit yang masih nyaman di satu blok.
export const blockCapacity = s => Math.round(16 * cityOf(s).crowd * (s.policy.searah ? 1.5 : 1));

export const recentIn = (s, b) => (s.traffic[b] ?? []).filter(t => t > s.time - CROWD_WINDOW).length;

export const crowded = (s, b) => recentIn(s, b) >= blockCapacity(s);

// Kampung warga ada di sisi barat: blok barat paling terasa bisingnya.
export const NOISE_BY_BLOCK = [2, 1.5, 2, 1.5, 1, 1, 0.8, 0.8, 0.5, 0.5, 0.4, 0.4];

export const loudness = type => (type === 'panggung' ? 3 : type === 'genset' || GOODS[type].size === 4 ? 2 : 0);

export const noiseOf = s => Math.round(s.stalls.reduce((sum, st, i) => sum + (st && !st.work ? loudness(st.type) * NOISE_BY_BLOCK[blockOf(i)] : 0), 0));
