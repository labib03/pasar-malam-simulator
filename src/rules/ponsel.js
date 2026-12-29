// Ponsel Juragan: ulasan pembeli dan Linimasa (keduanya terbuka di pangkat 3).
import { GOODS, OPEN, clamp } from './constants.js';
import { pay } from './economy.js';
import { fairPrice, isOpen } from './stalls.js';

const NAMES = ['Bu Ratna', 'Mas Dimas', 'Mbak Sekar', 'Pak Harun', 'Dik Nanda', 'Bang Ucok', 'Teh Lilis', 'Koh Aming'];
const PROBLEM = { habis: 'soldOut', antre: 'queued', mahal: 'pricey' };
const KEEP = 10;
export const REPLY_BUZZ = { terima: 0.03, voucher: 0.1 }, PROMISE = { kept: 0.15, broken: -0.1 };
export const voucherCost = s => 10000 * (s.city + 1);

// Ulasan malam ini, disimpan supaya bisa dibalas besok.
export function addReviews(s, night) {
  if (s.rank < 3 || !night.visitors) return [];
  const out = [], rows = Object.values(night.stalls);
  const top = [...rows].sort((a, b) => b.sold - a.sold)[0];
  const add = (stars, tag, type, text) => out.push({ stars, tag, type, text });
  const complain = (key, stars, tag, text) => {
    const row = rows.find(r => r[key]);
    if (row) add(stars, tag, row.type, text(GOODS[row.type].name));
  };
  if (top?.sold) add(5, null, top.type, `${GOODS[top.type].name}-nya juara, besok ke sini lagi!`);
  complain('soldOut', 2, 'habis', name => `Sudah antre, ${name} malah habis.`);
  complain('queued', 2, 'antre', name => `Antrean ${name} panjang sekali.`);
  complain('pricey', 3, 'mahal', name => `${name} enak, tapi mahal.`);
  if (s.bersih < 60) add(2, 'kotor', null, 'Sampahnya berserakan.');
  else if (s.bersih >= 90) add(5, null, null, 'Pasarnya bersih, anak-anak betah.');
  if (out.length < 2) add(4, null, null, 'Suasananya hangat, lampunya cantik.');
  const reviews = out.slice(0, 3).map((u, n) => ({ id: `${s.day}-${n}`, day: s.day, name: NAMES[(s.day * 3 + n) % NAMES.length], ...u, reply: null, dinilai: false }));
  s.ulasan = [...s.ulasan, ...reviews].slice(-KEEP);
  return reviews;
}

// Hanya ulasan semalam: kalau yang lama ikut bisa dibalas, balasan bisa ditimbun.
export const canReply = (s, u) => !u.reply && u.day === s.day - 1 && s.time < OPEN;

export const pendingReviews = s => (s.rank < 3 ? 0 : s.ulasan.filter(u => canReply(s, u)).length);

const addBuzz = (s, delta) => { s.buzz = Math.round(clamp(s.buzz + delta, -1, 1) * 100) / 100; };

export function replyReview(s, id, kind) {
  const u = s.ulasan.find(u => u.id === id);
  if (!u || !canReply(s, u) || !['terima', 'voucher', 'janji'].includes(kind) || (kind !== 'terima' && !u.tag)) return false;
  if (kind === 'voucher' && !pay(s, voucherCost(s), 'bills')) return false;
  u.reply = kind;
  addBuzz(s, REPLY_BUZZ[kind] ?? 0);
  return true;
}

// Dipanggil saat tutup. Menunggu malam yang dihadiri pemain dan lapaknya benar-benar didatangi.
export function judgePromises(s, night, away = false) {
  if (away || !night.visitors) return 0;
  let total = 0;
  s.ulasan.forEach(u => {
    if (u.reply !== 'janji' || u.dinilai) return;
    const rows = Object.values(night.stalls).filter(r => r.type === u.type);
    if (u.tag !== 'kotor' && !rows.length) return;
    const again = u.tag === 'kotor' ? s.bersih < 60 : rows.some(r => r[PROBLEM[u.tag]]);
    u.dinilai = true;
    total += again ? PROMISE.broken : PROMISE.kept;
  });
  addBuzz(s, total);
  return Math.round(total * 100) / 100;
}

export function loadReviews(list) {
  return (Array.isArray(list) ? list : []).filter(u => typeof u?.id === 'string' && typeof u.name === 'string' && typeof u.text === 'string' &&
    Number.isInteger(u.day) && [1, 2, 3, 4, 5].includes(u.stars) && (u.type === null || Object.hasOwn(GOODS, u.type)) &&
    (u.tag === null || u.tag === 'kotor' || Object.hasOwn(PROBLEM, u.tag)) && [null, 'terima', 'voucher', 'janji'].includes(u.reply))
    .slice(-KEEP)
    .map(({ id, day, name, stars, tag, type, text, reply, dinilai }) => ({ id, day, name, stars, tag, type, text, reply, dinilai: dinilai === true }));
}

// ---------- Linimasa: satu unggahan per hari yang menonjolkan satu lapak ----------
export const POST = { crowd: 1.08, weight: 1.3, gagal: -0.15, mahal: -0.05, kewalahan: 0.1 };

// Lapak yang sedang ditonjolkan malam ini, atau -1.
export function featured(s) {
  const u = s.unggah;
  return u && u.day === s.day && s.stalls[u.plot]?.type === u.type && isOpen(s.stalls[u.plot]) ? u.plot : -1;
}

// Mengunggah lapak lain mengganti unggahan; mengetuk yang sama menghapusnya.
export function post(s, plot) {
  if (s.rank < 3 || s.libur || s.time >= OPEN || !isOpen(s.stalls[plot])) return false;
  s.unggah = featured(s) === plot ? null : { day: s.day, plot, type: s.stalls[plot].type, hasil: null };
  return true;
}

// Dipanggil saat tutup. Seperti janji: tidak ada hukuman untuk malam yang tidak dihadiri.
export function judgePost(s, night, away = false) {
  const plot = featured(s), row = night.stalls[plot];
  if (away || plot < 0 || !row?.visitors) return null;
  const st = s.stalls[plot];
  const hasil = { gagal: row.soldOut + row.queued > row.visitors * POST.kewalahan, mahal: st.price > fairPrice(st) };
  s.unggah.hasil = hasil;
  addBuzz(s, (hasil.gagal ? POST.gagal : 0) + (hasil.mahal ? POST.mahal : 0));
  return hasil;
}

export function loadPost(u) {
  if (!Number.isInteger(u?.day) || !Number.isInteger(u.plot) || !Object.hasOwn(GOODS, u.type)) return null;
  const h = u.hasil;
  return { day: u.day, plot: u.plot, type: u.type, hasil: h ? { gagal: h.gagal === true, mahal: h.mahal === true } : null };
}
