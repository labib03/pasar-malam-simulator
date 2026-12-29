// Lapak: bangun, tingkatkan, bongkar, dan hitungannya.
import { WORK_MINUTES, buildBlock, freeBuilders, upgradeBlock } from './balai.js';
import { ACTIVE_COST, ACTIVE_TIME, DELUXE_LEVEL, FAIR_BY_LEVEL, GOODS, OPEN, SPEED_BY_LEVEL, UPGRADE_FACTOR, isRide } from './constants.js';
import { perk } from './perks.js';
import { pay } from './economy.js';
import { claim } from './missions.js';
import { freeSlot, placeBlock, spotFor } from './land.js';
import { blockOf } from './places.js';

// ---------- acara ----------
export const has = (s, type) => s.stalls.some(st => st?.type === type && !st.work);

export const count = (s, type) => s.stalls.filter(st => st?.type === type && !st.work).length;

// Wahana dengan kelaikan habis disegel: tidak menerima penumpang sampai diservis.
export const isOpen = st => isStall(st) && !(isRide(st.type) && st.kondisi <= 0);

// Tingkat fasilitas yang sedang bekerja (0 = belum ada). Yang sedang ditingkatkan tetap bekerja di tingkat lamanya.
export const facilityLevel = (s, type) => Math.max(0, ...s.stalls.filter(st => st?.type === type && (!st.work || st.next)).map(st => st.level));

export const variety = s => new Set(s.stalls.filter(isStall).map(st => st.type)).size;

// ---------- biaya harian dan koperasi ----------
export const isStall = st => !!st && !st.work && !GOODS[st.type].facility;

// Lama pembangunan (menit game) menurut ukuran; lama peningkatan menurut level (lihat balai.js).
export const BUILD_MINUTES = { 2: 60, 3: 120, 4: 180 };

export const buildTime = type => BUILD_MINUTES[GOODS[type].size];

export const upgradeTime = st => WORK_MINUTES[st.level - 1] * (GOODS[st.type].aktif ? ACTIVE_TIME : 1);

export const working = st => !!st && st.work > 0;

export function complete(s, st) {
  delete st.work;
  delete st.total;
  delete st.pindah;
  if (!st.next) return;
  const fair = GOODS[st.type].facility ? 0 : fairPrice(st);
  st.level = st.next;
  delete st.next;
  s.recipes[st.type] = Math.max(st.level, s.recipes[st.type] ?? 1);
  if (!fair) return;
  // Harga jual ikut naik sebanding, dibulatkan ke 500.
  st.price = Math.round((st.price * fairPrice(st)) / fair / 500) * 500;
}

// Memajukan semua pekerjaan; mengembalikan petak yang baru selesai.
export function advanceWork(s, minutes, events = []) {
  if (s.balaiWork && (s.balaiWork.work -= minutes) <= 0) {
    s.balaiWork = null;
    s.balai++;
    events.push({ kind: 'balai', level: s.balai });
  }
  for (const kind of ['motor', 'mobil']) {
    const job = s[`${kind}Work`];
    if (job && (job.work -= minutes) <= 0) {
      s[`${kind}Work`] = null;
      s[`${kind}Lv`]++;
      events.push({ kind: 'parking', lot: kind, level: s[`${kind}Lv`] });
    }
  }
  s.stalls.forEach((st, plot) => {
    if (!working(st)) return;
    st.work -= minutes;
    if (st.work > 0) return;
    const upgraded = !!st.next, moved = !!st.pindah;
    complete(s, st);
    events.push({ kind: 'built', plot, upgraded, moved, mission: claim(s) });
  });
  return events;
}

export const finishWork = s => advanceWork(s, Infinity);

export const stallCount = s => s.stalls.filter(isStall).length;

export const fairPrice = st => Math.round(GOODS[st.type].fair * FAIR_BY_LEVEL[st.level - 1] * (1 + perk(st, 'harga')));

export const serveTime = st => Math.round(GOODS[st.type].serve * SPEED_BY_LEVEL[st.level - 1] * (1 - perk(st, 'cepat')));

// Level 3, 6, dan 9 menambah satu pelayan.
export const servers = st => (GOODS[st.type].seats ?? 1) + Math.floor(st.level / 3) + perk(st, 'kursi');

export const stallName = st => (st.level >= DELUXE_LEVEL && GOODS[st.type].deluxe) || GOODS[st.type].name;

export const upgradeCost = st => GOODS[st.type].build * UPGRADE_FACTOR[st.level - 1] * (GOODS[st.type].aktif ? ACTIVE_COST : 1);

// Tiap bangunan sejenis yang sudah ada di kota itu menambah harga 50%.
export const buildCost = (s, type) => GOODS[type].build * (1 + 0.5 * s.stalls.filter(st => st?.type === type).length);

// at = { c, r } pilihan pemain; tanpa itu dipakai ruang kosong pertama.
export function build(s, i, type, at) {
  const b = blockOf(i);
  if (!s.blocks[b] || s.stalls[i] || buildBlock(s, type)) return false;
  const spot = at ?? spotFor(s, i, type);
  if (!spot || placeBlock(s, b, type, spot.c, spot.r, undefined, spot.dir) || !pay(s, buildCost(s, type))) return false;
  const level = GOODS[type].facility ? 1 : Math.min(s.balai, s.recipes[type] ?? 1);
  const work = buildTime(type);
  s.stalls[i] = { type, level, price: GOODS[type].facility ? 0 : fairPrice({ type, level }), kondisi: 100, work, total: work, c: spot.c, r: spot.r, ...(spot.dir ? { dir: spot.dir } : {}) };
  return true;
}

export function upgrade(s, i) {
  const st = s.stalls[i];
  if (!st || st.work || upgradeBlock(s, st) || !pay(s, upgradeCost(st))) return false;
  st.work = st.total = upgradeTime(st);
  st.next = st.level + 1;
  return true;
}

// Pindah komplek dibayar dan butuh tukang; di komplek yang sama gratis dan langsung.
export const MOVE_MINUTES = 120, MOVE_RATE = 0.1;
export const moveCost = st => GOODS[st.type].build * st.level * MOVE_RATE;

// Alasan tidak bisa pindah ke komplek b ('' = boleh, di luar soal posisi).
export function moveBlock(s, i, b) {
  if (b === blockOf(i)) return '';
  if (!s.blocks[b]) return 'Komplek belum dibuka';
  if (freeSlot(s, b) < 0) return 'Komplek ini sudah penuh';
  if (freeBuilders(s) <= 0) return 'Semua tukang sedang sibuk';
  return s.money < moveCost(s.stalls[i]) ? 'Uang tidak cukup' : '';
}

// Hanya siang hari dan tidak sedang dikerjakan.
export function moveStall(s, i, c, r, b = blockOf(i), dir = s.stalls[i]?.dir ?? 0) {
  const st = s.stalls[i];
  if (!st || st.work || s.time >= OPEN || moveBlock(s, i, b) || placeBlock(s, b, st.type, c, r, i, dir)) return false;
  if (b !== blockOf(i)) {
    const to = freeSlot(s, b);
    pay(s, moveCost(st));
    relabel(s, i, to);
    Object.assign(st, { work: MOVE_MINUTES, total: MOVE_MINUTES, pindah: true });
  }
  Object.assign(st, { c, r, dir });
  if (!dir) delete st.dir;
  return true;
}

// Putar di tempat ke arah sah berikutnya (gratis); arah yang menutup jalan dilewati.
export function rotateStall(s, i) {
  const st = s.stalls[i];
  return !!st && [1, 2, 3].some(k => moveStall(s, i, st.c, st.r, blockOf(i), ((st.dir ?? 0) + k) % 4));
}

// Nomor petak ikut komplek, jadi semua yang menunjuk petak lama diarahkan ke yang baru.
function relabel(s, from, to) {
  s.stalls[to] = s.stalls[from];
  s.stalls[from] = null;
  delete s.stalls[to].job;
  s.stalls.forEach(st => { if (st?.job?.plot === from) delete st.job; });
  s.staff.forEach(p => { if (p.plot === from) p.plot = to; });
  if (s.night.stalls[from]) s.night.stalls[to] = s.night.stalls[from];
  delete s.night.stalls[from];
  if (s.night.hot === from) s.night.hot = to;
  if (s.unggah?.plot === from) s.unggah.plot = to;
  if (s.incident?.guard?.plot === from) s.incident.guard.plot = to;
  delete s.lines[from];
}

export function demolish(s, i) {
  if (!s.stalls[i]) return false;
  s.money += GOODS[s.stalls[i].type].build / 2;
  s.today.refund += GOODS[s.stalls[i].type].build / 2;
  if (s.stalls[i].type === 'pangkalan') s.autoStock = false; // persetujuan belanja tidak diwariskan ke pos berikutnya
  s.stalls[i] = null;
  s.staff.forEach(p => { if (p.plot === i) p.plot = null; });
  return true;
}

export function setPrice(s, i, delta) {
  const st = s.stalls[i];
  st.price = Math.max(500, st.price + delta);
}
