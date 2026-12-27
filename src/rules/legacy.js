// Akhir permainan: warisan dan Festival Akbar.
import { permitDays } from './conditions.js';
import { OPEN, clamp, isRide } from './constants.js';
import { pay } from './economy.js';
import { need } from './events.js';
import { CITIES, cityOf } from './places.js';
import { isOpen, variety } from './stalls.js';

// ---------- akhir permainan: warisan dan Festival Akbar (hanya di kota terakhir) ----------
export const rides = s => s.stalls.filter(st => st && !st.work && isRide(st.type)).length;

export const LEGACY = [
  { id: 'yayasan', name: 'Yayasan Pedagang', cost: 600e6, text: 'Dana bersama untuk kesehatan dan pendidikan keluarga pedagang.',
    needs: s => [need('Uang pernah mencapai target kota ini', s.money >= cityOf(s).target), need('Hubungan warga minimal 70', s.warga >= 70), need('Punya 4 karyawan', s.staff.length >= 4)] },
  { id: 'museum', name: 'Museum Pasar Malam', cost: 1e9, text: 'Menyimpan cerita gerobak pertama dari Sidomulyo.',
    needs: s => [need('Kebersihan pasar minimal 80', s.bersih >= 80), need('Jual 12 jenis jualan sekaligus', variety(s) >= 12), need('Reputasi minimal 4', s.rep >= 4)] },
  { id: 'menara', name: 'Menara Lentera', cost: 1.5e9, text: 'Lentera raksasa yang terlihat dari seberang pelabuhan.',
    needs: s => [need('Miliki semua blok lahan kota ini', s.blocks.filter(Boolean).length >= cityOf(s).blocks), need('Punya 3 wahana', rides(s) >= 3), need('Hubungan warga minimal 80', s.warga >= 80)] },
];

export const inLastCity = s => s.city === CITIES.length - 1;

export function fundLegacy(s) {
  const stage = LEGACY[s.legacy];
  if (!inLastCity(s) || !stage || !stage.needs(s).every(n => n.ok) || !pay(s, stage.cost)) return false;
  s.legacy++;
  return true;
}

// Festival digelar pada malam yang dipilih sebelum pasar dibuka.
export const canFestival = s => inLastCity(s) && s.legacy === LEGACY.length && !s.festival && s.time < OPEN && !s.libur && permitDays(s) > 0 && s.stalls.some(isOpen);

export const startFestival = s => canFestival(s) && (s.festival = true);

export const GRADES = [[85, 'Legenda Pasar Malam'], [70, 'Juragan Besar'], [0, 'Juragan']];

// Nilai 0..100: reputasi 40, warga 20, kebersihan 20, pengunjung yang jadi beli 20.
export function grade(s, night) {
  const score = Math.round(s.rep * 8 + s.warga * 0.2 + s.bersih * 0.2 + (night.sold / Math.max(1, night.visitors)) * 20);
  return { day: s.day, score: clamp(score), title: GRADES.find(([min]) => score >= min)[1], visitors: night.visitors, sold: night.sold, revenue: night.revenue };
}
