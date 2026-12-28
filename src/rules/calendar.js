// Penanggalan game dan tanda di kalender. Semuanya diturunkan dari nomor hari, tidak ada yang disimpan.
// Hari ke-1 = Minggu, 1 Juli. Tiap bulan 30 hari, sama dengan aturan tanggal muda dan tua.
import { monthDay, payday } from './conditions.js';
import { eventOn } from './events.js';
import { marketEventOn } from './market-events.js';
import { atCap } from './progress.js';
import { GOODS } from './constants.js';
import { tenantInfo } from './tenants.js';

export const WEEKDAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
export const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const FIRST_MONTH = 6; // Juli

// Bulan game ke-n (0 = Juli tahun pertama).
export const monthIndex = day => Math.floor((day - 1) / 30);
export const monthInfo = index => ({ month: (index + FIRST_MONTH) % 12, year: 1 + Math.floor((index + FIRST_MONTH) / 12), first: index * 30 + 1 });

export function dateOf(day) {
  const { month, year } = monthInfo(monthIndex(day));
  return { date: monthDay(day), month, year, weekday: (day - 1) % 7 };
}

export const dateLabel = day => {
  const d = dateOf(day);
  return `${WEEKDAYS[d.weekday]}, ${d.date} ${MONTHS[d.month]}`;
};

// Yang jatuh pada satu hari. Event harga hanya diketahui sampai besok, supaya Koran Pagi tetap berguna.
export function marksOn(s, day) {
  const marks = [], add = (kind, text) => marks.push({ kind, text });
  const event = eventOn(day), bazaar = day <= s.day + 1 && marketEventOn(day);
  if (event) add('acara', event.name);
  if (bazaar) add('pasar', `${bazaar.name}: ${bazaar.tip}`);
  if (day % 7 === 0) add('minggu', 'Malam Minggu: pengunjung ramai, wahana dicari.');
  if (day >= s.day && s.stalls.some(Boolean) && day === s.izin) add('tenggat', 'Malam terakhir izin keramaian. Perpanjang di Kelola.');
  s.stalls.forEach(st => {
    if (st?.tenant && st.tenant.until === day) add('tenggat', `Kontrak ${tenantInfo(st.tenant.id).name} di ${GOODS[st.type].name} berakhir.`);
  });
  if (day > s.day && day === s.examAfter && atCap(s)) add('tenggat', 'Malam Ujian boleh diulang.');
  return marks;
}

export const payLabel = day => ({ muda: 'Tanggal muda: pembeli lebih royal.', tua: 'Tanggal tua: pembeli berhemat.' })[payday(day)] ?? '';

// Acara yang layak diumumkan besar: 3 hari sebelum, sehari sebelum, dan pada hari pertamanya.
export function eventNotice(day) {
  const now = eventOn(day);
  if (now && eventOn(day - 1) !== now) return { event: now, ahead: 0 };
  for (const ahead of [1, 3]) {
    const event = eventOn(day + ahead);
    if (event && event !== eventOn(day + ahead - 1) && event !== now) return { event, ahead };
  }
  return null;
}
