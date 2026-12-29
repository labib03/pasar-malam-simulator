// Grup Lapak: pesan karyawan diturunkan dari keadaan (tidak disimpan), dan traktiran.
// Terpisah dari ponsel.js karena memakai insights, yang ikut bergantung pada ponsel.js.
import { careCost, overload } from './conditions.js';
import { GOODS, ITEMS, OPEN, clamp, isRide } from './constants.js';
import { pay } from './economy.js';
import { shoppingList } from './insights.js';

export const TREAT = { price: 5000, stamina: 15 }, COMPLAIN_BELOW = 50;

export const treatCost = s => TREAT.price * s.staff.length * (s.city + 1);

export const canTreat = s => s.time < OPEN && s.traktir !== s.day && s.staff.some(p => p.stamina < 100);

export function treat(s) {
  if (!canTreat(s) || !pay(s, treatCost(s), 'bills')) return false;
  s.traktir = s.day;
  s.staff.forEach(p => { p.stamina = clamp(p.stamina + TREAT.stamina); });
  return true;
}

// go = lembar yang dibuka tombolnya; care = petak yang dibersihkan atau diservis.
export function groupChat(s) {
  if (!s.staff.length) return [];
  const out = [];
  // Yang bertugas di petak itu yang melapor; kalau tidak ada, bergiliran.
  const who = plot => (s.staff.find(p => p.plot === plot) ?? s.staff[(s.day + out.length) % s.staff.length]).name;
  s.staff.filter(p => p.stamina < COMPLAIN_BELOW).forEach(p => out.push({ who: p.name, text: 'Badanku pegal, Bos. Kalau bisa gantian dulu.', go: 'staff' }));
  const handled = new Set(s.stalls.map(st => st?.job?.plot));
  s.stalls.forEach((st, plot) => {
    if (!st || st.work || handled.has(plot)) return;
    const ride = isRide(st.type);
    if ((ride && st.kondisi < 50) || (GOODS[st.type].food && st.kondisi < 65)) {
      out.push({ who: who(plot), text: ride ? `${GOODS[st.type].name} bunyinya aneh. Kelaikannya ${Math.round(st.kondisi)}.` : `Lapak ${GOODS[st.type].name} sudah kotor (${Math.round(st.kondisi)}).`, care: plot, cost: careCost(st) });
    }
  });
  const short = shoppingList(s);
  if (short.length) out.push({ who: who(), text: `Stok kurang: ${short.map(x => `${x.qty} ${ITEMS[x.item].name}`).join(', ')}.`, go: 'delivery' });
  if (overload(s)) out.push({ who: who(), text: 'Lampunya kedip-kedip, listrik kelebihan beban.', go: 'manage' });
  return out;
}
