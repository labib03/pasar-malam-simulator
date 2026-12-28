// Petugas keliling: kebersihan, satpam, medis, dan manajer stok (di Pangkalan Kurir).
import { GOODS } from './constants.js';
import { deliveryCost, orderDelivery } from './economy.js';
import { resolve } from './incidents.js';
import { stockTargets } from './offline.js';
import { BH, BW, blockOf } from './places.js';
import { isStall } from './stalls.js';

// Petugas yang mendatangi lapak: kebersihan ke lapak makanan mana pun, teknisi ke wahana sekompleknya.
const WORKERS = {
  sampah: { event: 'cleaned', needs: o => GOODS[o.type].food && o.kondisi < CLEAN_BELOW },
  bengkel: { event: 'repaired', needs: (o, i, plot) => GOODS[o.type].size === 4 && o.kondisi < REPAIR_BELOW && blockOf(i) === blockOf(plot) },
};

export const REPAIR_BELOW = 80, CLEAN_BELOW = 70, CLEAN_MINUTES = 15, TRAVEL_MIN = 2, TRAVEL_MAX = 40, BLOCK_PENALTY = 10, LEVEL_CUT = 0.07;
export const REORDER_EVERY = 60, REORDER_UNTIL = 21 * 60; // kurir yang dipesan lebih malam keburu pasar tutup

// Kejadian yang ditangani petugas sendiri: jenis pos dan id pilihan di incidents.js.
export const DISPATCH = { copet: { post: 'keamanan', option: 'satpam' }, pingsan: { post: 'posko', option: 'posko' } };

export const paceOf = level => 1 - LEVEL_CUT * (level - 1);
export const workMinutes = level => Math.round(CLEAN_MINUTES * paceOf(level));

// Menit jalan antara dua tempat { block, c, r }.
export function travelMinutes(a, b, level) {
  const tiles = Math.abs(a.c - b.c) + Math.abs(a.r - b.r) + (a.block === b.block ? 0 : BLOCK_PENALTY);
  return Math.max(1, Math.round(Math.min(TRAVEL_MAX, Math.max(TRAVEL_MIN, tiles)) * paceOf(level)));
}

// Tempat adegan kejadian: di depan komplek pertama.
export const INCIDENT_AT = { block: 0, c: Math.floor(BW / 2), r: BH };

const at = (plot, st) => ({ block: blockOf(plot), c: st.c, r: st.r });

// Di bawah angka ini petugas yang menganggur keliling menyapu (tontonan; angka kebersihan tetap dihitung saat tutup).
export const SWEEP_BELOW = 60;

// Tempat yang disapu: depan tiap bangunan di komplek yang sudah dibuka.
export const sweepTargets = s => (s.bersih >= SWEEP_BELOW ? [] : s.stalls.flatMap((st, i) => (st && s.blocks[blockOf(i)] ? [i] : [])));

// Pos yang sedang ditingkatkan tetap bekerja di level lamanya; yang baru dibangun belum.
export const activePosts = (s, type) => s.stalls.flatMap((st, plot) => (st?.type === type && (!st.work || st.next) ? [{ st, plot }] : []));

// Komplek yang dilayani pos jenis ini -> tingkat tertingginya (beberapa pos sekomplek tidak menumpuk).
const served = (s, type) => activePosts(s, type).reduce((map, { st, plot }) => map.set(blockOf(plot), Math.max(st.level, map.get(blockOf(plot)) ?? 0)), new Map());
const strength = (s, type, base, step) => {
  const blocks = served(s, type);
  return plot => (blocks.has(blockOf(plot)) ? base + step * (blocks.get(blockOf(plot)) - 1) : 0);
};
// Rata-rata efek di semua lapak yang berjualan: bagian pasar yang terlayani.
const share = (s, of) => {
  const plots = s.stalls.flatMap((st, i) => (isStall(st) ? [i] : []));
  return plots.length ? plots.reduce((sum, i) => sum + of(i), 0) / plots.length : 0;
};
export const promoBoost = (s, plot) => strength(s, 'promosi', 0.1, 0.01)(plot);
export const promoCrowd = s => share(s, strength(s, 'promosi', 0.1, 0.01));
export const drinkRelief = (s, plot) => strength(s, 'airminum', 0.4, 0.04)(plot);
export const drinkShare = s => share(s, strength(s, 'airminum', 0.4, 0.04));

function dispatch(s, type, st, plot) {
  const taken = new Set(activePosts(s, type).map(p => p.st.job?.plot));
  let target = -1;
  s.stalls.forEach((o, i) => {
    if (isStall(o) && WORKERS[type].needs(o, i, plot) && !taken.has(i) && (target < 0 || o.kondisi < s.stalls[target].kondisi)) target = i;
  });
  if (target < 0) return;
  const trip = travelMinutes(at(plot, st), at(target, s.stalls[target]), st.level);
  st.job = { plot: target, type: s.stalls[target].type, trip, walk: trip, work: workMinutes(st.level) };
}

// Manajer stok memesan kurir biasa (dengan ongkir) kalau stok tinggal seperempat kebutuhan.
function reorder(s, events) {
  if (!s.autoStock || s.libur || s.time % REORDER_EVERY || s.time > REORDER_UNTIL || !activePosts(s, 'pangkalan').length) return;
  for (const [item, target] of Object.entries(stockTargets(s))) {
    const have = s.stock[item] + s.orders.reduce((n, o) => n + (o.item === item ? o.qty : 0), 0);
    if (have >= target / 4) continue;
    const qty = Math.min(999, target - have), cost = deliveryCost(s, item, qty);
    if (orderDelivery(s, item, qty)) events.push({ kind: 'reorder', item, qty, cost });
  }
}

// Dipanggil sekali tiap menit game.
export function officersTick(s, events, away = false) {
  for (const type of Object.keys(WORKERS)) {
    for (const { st, plot } of activePosts(s, type)) {
      const job = st.job;
      if (!job) { dispatch(s, type, st, plot); continue; }
      const target = s.stalls[job.plot];
      if (!isStall(target) || target.type !== job.type || target.kondisi >= 100) { delete st.job; continue; }
      if (job.walk > 0) job.walk--;
      else if (--job.work <= 0) {
        target.kondisi = 100;
        delete st.job;
        events.push({ kind: WORKERS[type].event, plot: job.plot });
      }
    }
  }
  if (!away) reorder(s, events); // saat game ditutup, belanja otomatis tetap milik langganan jasa antar
  const guard = s.incident?.guard;
  if (guard && s.time >= guard.at) {
    const type = s.incident.type, done = resolve(s, DISPATCH[type].option);
    if (done) events.push({ kind: 'guard', type, text: done.text });
    else delete s.incident.guard; // posnya sudah dibongkar
  }
}

// Petugas dari pos terdekat berangkat sendiri: satpam untuk copet, medis untuk yang pingsan.
export function sendGuard(s) {
  const job = DISPATCH[s.incident?.type];
  if (!job) return;
  const best = activePosts(s, job.post)
    .map(({ st, plot }) => ({ plot, trip: travelMinutes(at(plot, st), INCIDENT_AT, st.level) }))
    .sort((a, b) => a.trip - b.trip)[0];
  if (best) s.incident.guard = { ...best, at: s.time + best.trip };
}
