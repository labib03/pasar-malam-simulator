// Parkiran motor dan mobil, tiga tingkat. Motor Lv1 = parkiran lama (s.parking).
import { PARKIR } from './conditions.js';
import { PARKING_PRICE } from './constants.js';
import { freeBuilders, WORK_MINUTES } from './balai.js';
import { pay } from './economy.js';

// Indeks = tingkat - 1. slots = kendaraan yang terlihat; bayar = bagian pengunjung yang membayar parkir.
export const PARKING = {
  motor: { name: 'Parkiran motor', fee: 1, levels: [
    { price: PARKING_PRICE, balai: 1, slots: 8, crowd: 0.25, bayar: 0.4 },
    { price: 5000000, balai: 4, slots: 12, crowd: 0.28, bayar: 0.45 },
    { price: 50000000, balai: 7, slots: 16, crowd: 0.31, bayar: 0.5 },
  ] },
  mobil: { name: 'Parkiran mobil', fee: 2, levels: [
    { price: 25000000, balai: 3, slots: 4, crowd: 0.04, bayar: 0.1 },
    { price: 200000000, balai: 6, slots: 6, crowd: 0.07, bayar: 0.15 },
    { price: 1500000000, balai: 9, slots: 8, crowd: 0.1, bayar: 0.2 },
  ] },
};

export const parkingLevel = (s, kind) => (!s.parking ? 0 : kind === 'motor' ? s.motorLv : s.mobilLv);
const rowOf = (s, kind) => PARKING[kind].levels[parkingLevel(s, kind) - 1];
export const parkingCrowd = s => Object.keys(PARKING).reduce((sum, kind) => sum + (rowOf(s, kind)?.crowd ?? 0), 0);

// Uang parkir di atas parkiran dasar (tingkat dan mobil); ikut batas pemasukan non-lapak.
export const parkingExtra = (s, visitors) => Object.entries(PARKING).reduce((sum, [kind, p]) => {
  const row = rowOf(s, kind);
  if (!row) return sum;
  return sum + Math.round(visitors * (row.bayar - (kind === 'motor' ? p.levels[0].bayar : 0))) * PARKIR[s.tarif] * p.fee;
}, 0);

// Alasan tidak bisa membangun atau menaikkan ('' = boleh, di luar soal uang).
export function parkingBlock(s, kind) {
  const level = parkingLevel(s, kind), next = PARKING[kind].levels[level];
  if (s[`${kind}Work`]) return 'Sedang dikerjakan';
  if (!next) return 'Sudah level tertinggi';
  if (kind === 'mobil' && !s.parking) return 'Bangun parkiran motor dulu';
  if (s.balai < next.balai) return `Perlu Balai Pasar Lv${next.balai}`;
  return level && freeBuilders(s) <= 0 ? 'Semua tukang sedang sibuk' : '';
}

// Tingkat 1 langsung jadi; sesudahnya dikerjakan tukang dan parkiran tetap buka.
export function buildParking(s, kind) {
  const level = parkingLevel(s, kind);
  if (parkingBlock(s, kind) || !pay(s, PARKING[kind].levels[level].price)) return false;
  if (!level) {
    if (kind === 'motor') s.parking = true;
    else s.mobilLv = 1;
  } else s[`${kind}Work`] = { work: WORK_MINUTES[level - 1], total: WORK_MINUTES[level - 1] };
  return true;
}
