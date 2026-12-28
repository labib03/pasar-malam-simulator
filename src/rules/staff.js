// Karyawan.
import { slowness } from './conditions.js';
import { GOODS, isRide } from './constants.js';
import { pay } from './economy.js';
import { isStall, serveTime, servers } from './stalls.js'

// ---------- karyawan ----------
export const TRAITS = {
  cepat:  { name: 'Cekatan', effect: 'melayani jauh lebih cepat' },
  ramah:  { name: 'Ramah', effect: 'menambah pengunjung pasar (paling banyak 20% dari semua karyawan)' },
  rapi:   { name: 'Rapi', effect: 'lapak makanan jauh lebih lama bersih' },
  teliti: { name: 'Teliti', effect: 'wahana jauh lebih awet' },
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
  return !p || p.stamina < TIRED ? 1 : 1 - (p.trait === 'cepat' ? 0.12 : 0.06) * p.skill;
};

// Menit nyata untuk melayani satu pembeli di petak itu, sudah termasuk kebijakan dan karyawan.
// Dibulatkan ke menit, jadi karyawan segar dijamin memangkas minimal semenit: tanpa itu efeknya sering nol.
export const serveMinutes = (s, plot, st = s.stalls[plot]) => {
  const base = serveTime(st) * slowness(s), speed = serveSpeed(s, plot);
  return Math.max(1, speed < 1 ? Math.min(Math.round(base) - 1, Math.round(base * speed)) : Math.round(base));
};

export const CROWD_PER_STAR = 0.03, CROWD_CAP = 0.2, CARE_PER_STAR = 0.25, CARE_CAP = 0.9;
const careCut = skill => Math.min(CARE_CAP, CARE_PER_STAR * skill);
// Pengali kotor (Rapi) atau aus (Teliti).
export const careFactor = skill => 1 - careCut(skill);
// Tambahan pengunjung dari semua karyawan Ramah yang sedang bertugas.
export const staffCrowd = s => Math.min(CROWD_CAP, s.staff.reduce((sum, p) => sum + (p.plot !== null && isStall(s.stalls[p.plot]) ? CROWD_PER_STAR * skillAt(s, p.plot, 'ramah') : 0), 0));

// Manfaat karyawan yang bertugas di petak itu, dalam angka, untuk ditampilkan.
export function staffBenefit(s, plot) {
  const p = s.staff.find(p => p.plot === plot), st = s.stalls[plot];
  if (!p) return '';
  if (p.stamina < TIRED) return 'terlalu lelah, belum berpengaruh';
  const serve = `layanan ${serveMinutes({ ...s, staff: [] }, plot)} jadi ${serveMinutes(s, plot)} menit`;
  const cut = Math.round(careCut(p.skill) * 100);
  if (p.trait === 'ramah') return `${serve}, pengunjung pasar +${Math.round(CROWD_PER_STAR * p.skill * 100)}%`;
  if (p.trait === 'rapi') return GOODS[st.type].food ? `${serve}, lapak ${cut}% lebih lambat kotor` : `${serve} (sifatnya hanya berguna di lapak makanan)`;
  if (p.trait === 'teliti') return isRide(st.type) ? `${serve}, wahana ${cut}% lebih lambat aus` : `${serve} (sifatnya hanya berguna di wahana)`;
  return serve;
}

// Perkiraan keadaan antrean sekarang, untuk lembar lapak.
export function queueInfo(s, plot) {
  const st = s.stalls[plot], each = serveMinutes(s, plot), count = servers(st);
  const busy = (s.lines[plot] ?? []).map(free => Math.max(0, free - s.time));
  while (busy.length < count) busy.push(0);
  return { each, servers: count, perHour: Math.round((60 / each) * count), wait: Math.min(...busy), people: Math.round(busy.reduce((a, b) => a + b, 0) / each) };
}

export const wagesOf = s => s.staff.reduce((sum, p) => sum + p.wage, 0);
