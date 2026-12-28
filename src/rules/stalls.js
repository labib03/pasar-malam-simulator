// Lapak: bangun, tingkatkan, bongkar, dan hitungannya.
import { WORK_MINUTES, buildBlock, upgradeBlock } from './balai.js';
import { ACTIVE_COST, ACTIVE_TIME, DELUXE_LEVEL, FAIR_BY_LEVEL, GOODS, OPEN, SPEED_BY_LEVEL, UPGRADE_FACTOR, isRide } from './constants.js';
import { perk } from './perks.js';
import { pay } from './economy.js';
import { claim } from './missions.js';
import { placeBlock, spotFor } from './land.js';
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
  s.stalls.forEach((st, plot) => {
    if (!working(st)) return;
    st.work -= minutes;
    if (st.work > 0) return;
    const upgraded = !!st.next;
    complete(s, st);
    events.push({ kind: 'built', plot, upgraded, mission: claim(s) });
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
  if (!spot || placeBlock(s, b, type, spot.c, spot.r) || !pay(s, buildCost(s, type))) return false;
  const level = GOODS[type].facility ? 1 : Math.min(s.balai, s.recipes[type] ?? 1);
  const work = buildTime(type);
  s.stalls[i] = { type, level, price: GOODS[type].facility ? 0 : fairPrice({ type, level }), kondisi: 100, work, total: work, c: spot.c, r: spot.r };
  return true;
}

export function upgrade(s, i) {
  const st = s.stalls[i];
  if (!st || st.work || upgradeBlock(s, st) || !pay(s, upgradeCost(st))) return false;
  st.work = st.total = upgradeTime(st);
  st.next = st.level + 1;
  return true;
}

// Memindahkan bangunan gratis, hanya siang hari dan tidak sedang dikerjakan.
export function moveStall(s, i, c, r) {
  const st = s.stalls[i];
  if (!st || st.work || s.time >= OPEN || placeBlock(s, blockOf(i), st.type, c, r, i)) return false;
  Object.assign(st, { c, r });
  return true;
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
