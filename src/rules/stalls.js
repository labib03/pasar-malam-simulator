// Lapak: bangun, tingkatkan, bongkar, dan hitungannya.
import { FAIR_BY_LEVEL, GOODS, MAX_LEVEL, SPEED_BY_LEVEL, isRide } from './constants.js';
import { pay } from './economy.js';
import { claim } from './missions.js';
import { sizeOf } from './places.js';

// ---------- acara ----------
export const has = (s, type) => s.stalls.some(st => st?.type === type && !st.work);

export const count = (s, type) => s.stalls.filter(st => st?.type === type && !st.work).length;

// Wahana dengan kelaikan habis disegel: tidak menerima penumpang sampai diservis.
export const isOpen = st => isStall(st) && !(isRide(st.type) && st.kondisi <= 0);

export const variety = s => new Set(s.stalls.filter(isStall).map(st => st.type)).size;

// ---------- biaya harian dan koperasi ----------
export const isStall = st => !!st && !st.work && !GOODS[st.type].facility;

// Lama pengerjaan (menit game) menurut ukuran; peningkatan ke level 3 dua kali lebih lama.
export const BUILD_MINUTES = { 2: 60, 3: 120, 4: 180 };

export const buildTime = type => BUILD_MINUTES[GOODS[type].size];

export const upgradeTime = st => buildTime(st.type) * st.level;

export const working = st => !!st && st.work > 0;

export function complete(s, st) {
  delete st.work;
  delete st.total;
  if (!st.next) return;
  const fair = fairPrice(st);
  st.level = st.next;
  delete st.next;
  s.recipes[st.type] = Math.max(st.level, s.recipes[st.type] ?? 1);
  // Harga jual ikut naik sebanding, dibulatkan ke 500.
  st.price = Math.round((st.price * fairPrice(st)) / fair / 500) * 500;
}

// Memajukan semua pekerjaan; mengembalikan petak yang baru selesai.
export function advanceWork(s, minutes, events = []) {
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

export const fairPrice = st => Math.round(GOODS[st.type].fair * FAIR_BY_LEVEL[st.level - 1]);

export const serveTime = st => Math.round(GOODS[st.type].serve * SPEED_BY_LEVEL[st.level - 1]);

// Level 3 menambah satu karyawan.
export const servers = st => (GOODS[st.type].seats ?? 1) + (st.level === MAX_LEVEL ? 1 : 0);

export const stallName = st => (st.level === MAX_LEVEL ? GOODS[st.type].deluxe : GOODS[st.type].name);

export const upgradeCost = st => GOODS[st.type].build * st.level;

export const fits = (type, i) => GOODS[type].size <= sizeOf(i);

export function build(s, i, type) {
  if (!s.lots[i] || s.stalls[i] || !fits(type, i) || !pay(s, GOODS[type].build)) return false;
  const level = GOODS[type].facility ? 1 : s.recipes[type] ?? 1;
  const work = buildTime(type);
  s.stalls[i] = { type, level, price: GOODS[type].facility ? 0 : fairPrice({ type, level }), kondisi: 100, work, total: work };
  return true;
}

export function upgrade(s, i) {
  const st = s.stalls[i];
  if (GOODS[st.type].facility || st.work || st.level >= MAX_LEVEL || !pay(s, upgradeCost(st))) return false;
  st.work = st.total = upgradeTime(st);
  st.next = st.level + 1;
  return true;
}

export function demolish(s, i) {
  if (!s.stalls[i]) return false;
  s.money += GOODS[s.stalls[i].type].build / 2;
  s.today.refund += GOODS[s.stalls[i].type].build / 2;
  s.stalls[i] = null;
  s.staff.forEach(p => { if (p.plot === i) p.plot = null; });
  return true;
}

export function setPrice(s, i, delta) {
  const st = s.stalls[i];
  st.price = Math.max(500, st.price + delta);
}
