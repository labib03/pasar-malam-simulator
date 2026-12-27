// Acara terjadwal.
import { GOODS } from './constants.js';
import { fairPrice, has } from './stalls.js';

export const stockAll = (s, n) => s.stalls.every(st => !st || GOODS[st.type].facility || s.stock[GOODS[st.type].item] >= n);

export const need = (text, ok) => ({ text, ok });

export const EVENTS = [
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

export const EVENT_EVERY = 6, NOTICE = 3, EVENT_REWARD = 150000;

// Acara yang berlangsung pada hari itu (acara ke-n mulai di hari ke 6n).
export function eventOn(day) {
  const slot = Math.floor(day / EVENT_EVERY);
  if (!slot) return null;
  const event = EVENTS[(slot - 1) % EVENTS.length];
  return day - slot * EVENT_EVERY < event.days ? event : null;
}

// Acara berikutnya yang sudah boleh diumumkan.
export function upcoming(day) {
  for (let ahead = 1; ahead <= NOTICE; ahead++) {
    const event = eventOn(day + ahead);
    if (event && event !== eventOn(day)) return { event, ahead };
  }
  return null;
}

export const ready = (s, event) => event.needs(s).every(n => n.ok);

export function eventCrowd(s) {
  const event = eventOn(s.day);
  if (!event) return 1;
  if (!event.rival) return ready(s, event) ? 1.9 : 1.4;
  const met = event.needs(s).filter(n => n.ok).length;
  return [0.6, 0.75, 0.9, 1.1][met];
}
