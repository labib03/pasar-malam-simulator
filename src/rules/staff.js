// Karyawan.
import { slowness } from './conditions.js';
import { pay } from './economy.js';
import { isStall, serveTime, servers } from './stalls.js'

// ---------- karyawan ----------
export const TRAITS = {
  cepat:  { name: 'Cekatan', effect: 'melayani jauh lebih cepat' },
  ramah:  { name: 'Ramah', effect: 'menarik lebih banyak pembeli' },
  rapi:   { name: 'Rapi', effect: 'lapak makanan lebih lama bersih' },
  teliti: { name: 'Teliti', effect: 'wahana lebih awet' },
};

export const STAFF_NAMES = ['Sari', 'Budi', 'Wati', 'Joko', 'Rina', 'Agus', 'Dewi', 'Bayu', 'Tari', 'Eko', 'Lina', 'Dodi', 'Maya', 'Raka'];

export const MAX_STAFF = 24, TIRED = 30;

// Tiga pelamar per hari, sama sepanjang hari itu.
export function candidates(day) {
  return [0, 1, 2].map(n => {
    const h = (day * 2654435761 + n * 40503) >>> 0, skill = 1 + ((h >>> 9) % 3);
    return { id: `${day}-${n}`, name: STAFF_NAMES[(day * 3 + n) % STAFF_NAMES.length], trait: Object.keys(TRAITS)[(h >>> 4) % 4], skill, wage: 12000 * skill };
  });
}

export function hire(s, id) {
  const c = candidates(s.day).find(c => c.id === id);
  if (!c || s.staff.length >= MAX_STAFF || s.staff.some(p => p.id === id) || !pay(s, c.wage, 'bills')) return false;
  s.staff.push({ ...c, xp: 0, stamina: 100, plot: null });
  return true;
}

export function assign(s, id, plot) {
  const person = s.staff.find(p => p.id === id);
  if (!person || (plot !== null && !isStall(s.stalls[plot]))) return false;
  if (plot !== null) s.staff.forEach(p => { if (p.plot === plot) p.plot = null; });
  person.plot = plot;
  return true;
}

export function dismiss(s, id) {
  const before = s.staff.length;
  s.staff = s.staff.filter(p => p.id !== id);
  return s.staff.length < before;
}

// Seberapa kuat sifat karyawan di petak itu (0 = tidak ada atau terlalu lelah).
export const skillAt = (s, plot, trait) => {
  const p = s.staff.find(p => p.plot === plot);
  return p && p.stamina >= TIRED && p.trait === trait ? p.skill : 0;
};

export const serveSpeed = (s, plot) => {
  const p = s.staff.find(p => p.plot === plot);
  return !p || p.stamina < TIRED ? 1 : 1 - (p.trait === 'cepat' ? 0.12 : 0.04) * p.skill;
};

// Menit nyata untuk melayani satu pembeli di petak itu, sudah termasuk kebijakan dan karyawan.
export const serveMinutes = (s, plot, st = s.stalls[plot]) => Math.max(1, Math.round(serveTime(st) * slowness(s) * serveSpeed(s, plot)));

// Perkiraan keadaan antrean sekarang, untuk lembar lapak.
export function queueInfo(s, plot) {
  const st = s.stalls[plot], each = serveMinutes(s, plot), count = servers(st);
  const busy = (s.lines[plot] ?? []).map(free => Math.max(0, free - s.time));
  while (busy.length < count) busy.push(0);
  return { each, servers: count, perHour: Math.round((60 / each) * count), wait: Math.min(...busy), people: Math.round(busy.reduce((a, b) => a + b, 0) / each) };
}

export const wagesOf = s => s.staff.reduce((sum, p) => sum + p.wage, 0);
