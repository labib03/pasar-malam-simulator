// Misi.
import { DELUXE_LEVEL, GOODS } from './constants.js';
import { BLOCK_SIZE } from './places.js';
import { stallCount, variety } from './stalls.js';

const incomeKinds = s => new Set(s.stalls.filter(st => st && !st.work && GOODS[st.type].income).map(st => st.type)).size;
const fullest = s => Math.max(...s.blocks.map((_, b) => s.stalls.slice(b * BLOCK_SIZE, (b + 1) * BLOCK_SIZE).filter(Boolean).length));

export const MISSIONS = [
  { text: 'Punya 2 lapak', reward: 20000, done: s => stallCount(s) >= 2 },
  { text: 'Layani 20 pembeli dalam semalam', reward: 40000, done: (s, n) => n?.sold >= 20 },
  { text: 'Omzet Rp250.000 dalam semalam', reward: 60000, done: (s, n) => n?.revenue >= 250000 },
  { text: 'Dirikan lapak petak 3x3', reward: 75000, done: s => s.stalls.some(st => st && GOODS[st.type].size === 3) },
  { text: 'Tingkatkan lapak sampai level 3', reward: 75000, done: s => s.stalls.some(st => st?.level >= DELUXE_LEVEL) },
  { text: 'Beli blok lahan kedua', reward: 100000, done: s => s.blocks[1] },
  { text: 'Pasang wahana petak 4x4', reward: 150000, done: s => s.stalls.some(st => st && GOODS[st.type].size === 4) },
  { text: 'Bangun parkiran', reward: 150000, done: s => s.parking },
  { text: 'Raih reputasi 5 bintang', reward: 150000, done: s => s.rep === 5 },
  { text: 'Kuasai keempat blok lahan', reward: 25000000, done: s => s.blocks.slice(0, 4).every(Boolean) },
  { text: 'Jual 6 jenis jualan sekaligus', reward: 250000, done: s => variety(s) >= 6 },
  { text: 'Layani 150 pembeli dan pasar tetap bersih (70+)', reward: 300000, done: (s, n) => n?.sold >= 150 && s.bersih >= 70 },
  { text: 'Dipercaya warga: hubungan warga 90', reward: 300000, done: s => s.warga >= 90 },
  { text: 'Pasang 3 wahana', reward: 600000, done: s => s.stalls.filter(st => st && GOODS[st.type].size === 4).length >= 3 },
  { text: 'Kuasai 8 blok lahan', reward: 500000000, done: s => s.blocks.slice(0, 8).every(Boolean) },
  { text: '8 bangunan dalam satu komplek', reward: 250000, done: s => fullest(s) >= 8 },
  { text: 'Punya 2 jenis bangunan pemasukan', reward: 500000, done: s => incomeKinds(s) >= 2 },
  { text: '12 bangunan dalam satu komplek', reward: 1000000, done: s => fullest(s) >= 12 },
  { text: 'Balai Pasar Lv4', reward: 2500000, done: s => s.balai >= 4 },
  { text: 'Omzet Rp10 juta dalam semalam', reward: 3000000, done: (s, n) => n?.revenue >= 10000000 },
  { text: 'Punya 4 jenis bangunan pemasukan', reward: 5000000, done: s => incomeKinds(s) >= 4 },
  { text: 'Layani 500 pembeli dalam semalam', reward: 10000000, done: (s, n) => n?.sold >= 500 },
  { text: '5 bangunan Lv7', reward: 25000000, done: s => s.stalls.filter(st => st?.level >= 7).length >= 5 },
  { text: 'Balai Pasar Lv8', reward: 100000000, done: s => s.balai >= 8 },
  { text: 'Omzet Rp500 juta dalam semalam', reward: 250000000, done: (s, n) => n?.revenue >= 500000000 },
];

export function claim(s, night) {
  const m = MISSIONS[s.mission];
  if (!m || !m.done(s, night)) return null;
  s.money += m.reward;
  s.mission++;
  return m;
}
