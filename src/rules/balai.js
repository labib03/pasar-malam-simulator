// Balai Pasar (seperti Town Hall), tukang, dan Koin Lentera untuk mempercepat.
import { KHAS, SLOTS } from './khas.js';
import { GOODS, MAX_LEVEL, maxLevel } from './constants.js';
import { pay } from './economy.js';
import { complete, working } from './stalls.js';

// Level Balai tempat tiap bangunan baru tersedia.
export const UNLOCK = {
  esteh: 1, gulali: 1, cilok: 1, jagung: 1, gelang: 1, nasgor: 1, mainan: 1, pancing: 1,
  toilet: 1, sampah: 1, info: 1, keamanan: 1, lesehan: 1, wastafel: 1,
  bakso: 2, sate: 2, komidi: 2, panggung: 2, mushola: 2, damkar: 2, genset: 2,
  toiletbayar: 1, atm: 2, capit: 2, photobooth: 3, pijat: 4, kiossewa: 3,
  martabak: 3, hantu: 3, posko: 3, banksampah: 3,
  korakora: 4, pendingin: 4, bianglala: 5,
  airminum: 2, promosi: 2, bengkel: 3,
  taman: 1, poskaryawan: 2, pangkalan: 2, balaiwarga: 2,
};

for (const { stalls } of Object.values(KHAS)) for (const [id] of stalls) UNLOCK[id] = 1;

// Indeks = level Balai sekarang (1..9).
export const BALAI_COST = [0, 300000, 900000, 2500000, 6000000, 15000000, 35000000, 80000000, 180000000, 400000000];

// Lama kerja (menit game) menuju level 2..10, untuk bangunan maupun Balai.
const DAY = 1440;
export const WORK_MINUTES = [180, 360, DAY, DAY * 1.5, DAY * 2, DAY * 3, DAY * 4, DAY * 6, DAY * 7];

export const MAX_BUILDERS = 5, BUILDER_COINS = { 2: 50, 3: 150, 4: 400 };

export const buildLimit = s => 2 + Math.floor(s.balai / 2);

export const busyBuilders = s => s.stalls.filter(working).length + [s.balaiWork, s.motorWork, s.mobilWork].filter(Boolean).length;

export const freeBuilders = s => s.builders - busyBuilders(s);

// Alasan tidak bisa membangun jenis ini ('' = boleh, di luar soal uang dan petak).
// Jualan khas hanya ada di kotanya, dan menggantikan jualan umum tertentu di sana.
export const sold = (s, type) => (GOODS[type].city === undefined ? !(KHAS[s.city] && SLOTS.some(slot => slot.replaces === type)) : GOODS[type].city === s.city);

export function buildBlock(s, type) {
  if (!sold(s, type)) return 'Tidak dijual di kota ini';
  if (UNLOCK[type] > s.balai) return `Perlu Balai Pasar Lv${UNLOCK[type]}`;
  if (GOODS[type].unik && s.stalls.some(st => st?.type === type)) return 'Cukup satu di kota ini';
  if (s.stalls.filter(st => st?.type === type).length >= buildLimit(s)) return `Sudah ${buildLimit(s)} buah; naikkan Balai Pasar`;
  return freeBuilders(s) > 0 ? '' : 'Semua tukang sedang sibuk';
}

export function upgradeBlock(s, st) {
  if (st.level >= maxLevel(st.type)) return 'Sudah level tertinggi';
  const need = (st.level + 1) * (GOODS[st.type].balaiPer ?? 1);
  if (s.balai < need) return `Perlu Balai Pasar Lv${need}`;
  return freeBuilders(s) > 0 ? '' : 'Semua tukang sedang sibuk';
}

export function balaiBlock(s) {
  if (s.balaiWork) return 'Sedang dikerjakan';
  if (s.balai >= MAX_LEVEL) return 'Sudah level tertinggi';
  if (s.rank < s.balai) return `Perlu pangkat ${s.balai}`;
  return freeBuilders(s) > 0 ? '' : 'Semua tukang sedang sibuk';
}

export function upgradeBalai(s) {
  if (balaiBlock(s) || !pay(s, BALAI_COST[s.balai])) return false;
  const work = WORK_MINUTES[s.balai - 1];
  s.balaiWork = { work, total: work };
  return true;
}

export function hireBuilder(s) {
  const price = BUILDER_COINS[s.builders];
  if (!price || s.coins < price) return false;
  s.coins -= price;
  s.builders++;
  return true;
}

export const rushCost = minutes => Math.max(1, Math.ceil(minutes / 240));

// Selesaikan sekarang dengan koin. target: nomor petak, 'balai', 'motor', atau 'mobil'.
export function rush(s, target) {
  const job = { balai: s.balaiWork, motor: s.motorWork, mobil: s.mobilWork }[target] ?? s.stalls[target];
  if (!job?.work) return false;
  const price = rushCost(job.work);
  if (s.coins < price) return false;
  s.coins -= price;
  if (target === 'balai') {
    s.balaiWork = null;
    s.balai++;
  } else if (target === 'motor' || target === 'mobil') {
    s[`${target}Work`] = null;
    s[`${target}Lv`]++;
  } else complete(s, job);
  return true;
}

export const canBuildNow = (s, type) => !buildBlock(s, type) && s.money >= GOODS[type].build;
