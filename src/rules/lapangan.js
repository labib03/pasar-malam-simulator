// Lapangan Acara: tempat acara terjadwal berlangsung. Dibangun bertahap sebelum acara, dibongkar sesudahnya,
// dan penontonnya mampir ke pasar. Semuanya diturunkan dari nomor hari; yang disimpan hanya dukungan pemain.
import { CLOSE, OPEN } from './constants.js';
import { pay } from './economy.js';
import { NOTICE, eventOn, ready } from './events.js';
import { HOUR_WEIGHT } from './places.js';
import { crowdPerHour } from './simulation.js';
import { fairPrice, isStall } from './stalls.js';

export const SHOW = { start: 19 * 60, end: 21 * 60 };
const WORK = { start: 10 * 60, end: 17 * 60 }; // jam kerja tukang panggung
export const inWork = time => time >= WORK.start && time < WORK.end;

// Penonton menahan diri selama acara utama, lalu bubar ke pasar. Totalnya semalam tetap sama.
const RAW = [0.8, 0.9, 0.7, 0.7, 1.9, 1.6];
const mean = HOUR_WEIGHT.reduce((sum, w, h) => sum + w * RAW[h], 0) / HOUR_WEIGHT.reduce((a, b) => a + b, 0);
const SHAPE = RAW.map(v => v / mean);

const TONIGHT = event => event && !event.rival; // pasar saingan punya tempatnya sendiri di seberang sungai

// Hari pertama acara yang sedang berlangsung.
function firstDay(day) {
  const event = eventOn(day);
  while (eventOn(day - 1) === event) day--;
  return day;
}

// Keadaan lapangan: { event, start, phase: 'siap' | 'acara' | 'bongkar', ahead, progress 0..1 }, atau null kalau kosong.
export function venue(day, time = 0) {
  const now = eventOn(day), done = Math.min(1, Math.max(0, (time - WORK.start) / (WORK.end - WORK.start)));
  if (TONIGHT(now)) return { event: now, start: firstDay(day), phase: 'acara', ahead: 0, progress: 1 };
  const before = eventOn(day - 1);
  let next = null;
  for (let ahead = 1; ahead <= NOTICE && !next; ahead++) {
    const event = eventOn(day + ahead);
    if (TONIGHT(event)) next = { event, start: day + ahead, phase: 'siap', ahead, progress: (NOTICE - ahead + done) / NOTICE };
  }
  // Sisa acara semalam dibereskan dulu; kalau acara berikutnya sudah dekat, cukup sampai tukang mulai bekerja.
  if (TONIGHT(before) && !(next && done > 0)) return { event: before, start: firstDay(day - 1), phase: 'bongkar', ahead: 0, progress: 1 - done };
  return next;
}

// Tahap bangunan utama: 0 bahan datang, 1 rangka, 2 hampir jadi, 3 jadi.
export const venueStage = v => (v.phase === 'bongkar' ? (v.progress > 0.5 ? 1 : 0) : v.progress >= 0.95 ? 3 : v.progress >= 0.5 ? 2 : v.progress >= 0.15 ? 1 : 0);

// Acara berikutnya untuk lapangan, sejauh apa pun.
export function nextVenue(day) {
  for (let ahead = 1; ahead <= 30; ahead++) if (TONIGHT(eventOn(day + ahead)) && eventOn(day + ahead) !== eventOn(day)) return { event: eventOn(day + ahead), ahead };
  return null;
}

// ---------- dukungan pemain: satu per acara ----------
// rate = biaya per malam acara, sebagai bagian dari omzet yang mungkin di malam tanpa acara (ikut ukuran pasar).
export const SUPPORT = {
  spanduk: { name: 'Umbul-umbul ke pasar', rate: 0.025, guests: 1.15, text: 'Penonton yang mampir +15%.' },
  sponsor: { name: 'Sponsor utama', rate: 0.06, guests: 1.35, text: 'Penonton yang mampir +35%, namamu di panggung.' },
  arus: { name: 'Petugas pengatur arus', rate: 0.012, guests: 1.08, text: 'Penonton yang mampir +8% dan datang merata, tidak menumpuk saat bubar.' },
};

export function supportOf(s) {
  const v = venue(s.day, s.time);
  return v && v.phase !== 'bongkar' && s.dukung?.hari === v.start ? s.dukung.id : null;
}

export function supportCost(s, id) {
  const v = venue(s.day, s.time), nights = v ? v.start + v.event.days - Math.max(v.start, s.day) : 1;
  const stalls = s.stalls.filter(isStall), price = stalls.reduce((sum, st) => sum + fairPrice(st), 0) / (stalls.length || 1);
  const visitors = HOUR_WEIGHT.reduce((sum, _, hour) => sum + crowdPerHour(s, hour), 0) / eventCrowd(s);
  return Math.max(5000, Math.round((price * visitors * SUPPORT[id].rate) / 500) * 500) * nights;
}

// Alasan belum bisa mendukung, atau '' kalau bisa.
export function supportBlock(s) {
  const v = venue(s.day, s.time);
  if (!v || v.phase === 'bongkar') return 'Belum ada acara';
  if (supportOf(s)) return 'Sudah mendukung acara ini';
  if (v.phase === 'acara' && s.time >= OPEN) return 'Acara malam ini sudah mulai';
  return s.stalls.some(isStall) ? '' : 'Bangun lapak dulu';
}

export function support(s, id) {
  if (!Object.hasOwn(SUPPORT, id) || supportBlock(s) || !pay(s, supportCost(s, id), 'bills')) return false;
  s.dukung = { hari: venue(s.day, s.time).start, id };
  return true;
}

export const loadSupport = d => (Number.isInteger(d?.hari) && d.hari > 0 && Object.hasOwn(SUPPORT, d.id) ? { hari: d.hari, id: d.id } : null);

// ---------- pengaruh ke pasar ----------
// Pengali pengunjung karena acara. Tanpa jam = rata-rata semalam.
export function eventCrowd(s, hour) {
  const event = eventOn(s.day);
  if (!event) return 1;
  if (event.rival) return [0.6, 0.75, 0.9, 1.1][event.needs(s).filter(n => n.ok).length];
  const helped = supportOf(s), extra = (ready(s, event) ? 0.9 : 0.4) * (SUPPORT[helped]?.guests ?? 1);
  return 1 + extra * (hour === undefined || helped === 'arus' ? 1 : SHAPE[hour]);
}

// Bagian pengunjung jam itu yang datang dari Lapangan Acara.
export const venueShare = (s, hour) => (TONIGHT(eventOn(s.day)) ? 1 - 1 / eventCrowd(s, hour) : 0);

// Penonton di lapangan, 0..1, sepanjang malam acara.
export function audience(day, time) {
  if (venue(day, time)?.phase !== 'acara' || time < OPEN || time >= CLOSE) return 0;
  if (time < SHOW.start) return 0.3 + (0.7 * (time - OPEN)) / (SHOW.start - OPEN);
  return time < SHOW.end ? 1 : Math.max(0, 1 - (time - SHOW.end) / 45);
}
