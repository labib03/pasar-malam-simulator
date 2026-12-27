// Bursa Pasar: saham fiktif. Harga ditentukan dari nomor hari (tanpa acak, tanpa disimpan), seperti event pasar.
import { pay } from './economy.js';
import { marketEventOn } from './market-events.js';

export const BURSA_RANK = 4, STOCK_FEE = 0.02, DIVIDEND_DAYS = 7;
// Modal tertanam paling banyak, per level Balai (indeks = level - 1).
export const CAPITAL_LIMIT = [1e6, 2e6, 4e6, 8e6, 16e6, 32e6, 64e6, 128e6, 256e6, 512e6];

// effects = pengaruh event pasar ke harga hari itu. dividen = bagian nilai yang dibayar tiap 7 hari.
export const STOCKS = [
  { id: 'es', name: 'Es Kristal Nusantara', code: 'ESKN', base: 10000, dividen: 0.01, effects: { jajan: 0.08, wisata: 0.07, pemadaman: -0.1 } },
  { id: 'daging', name: 'Ternak Makmur', code: 'TRNK', base: 25000, dividen: 0.008, effects: { gajian: 0.08, langka: 0.09, paceklik: -0.08 } },
  { id: 'pangan', name: 'Tepung & Gula Jaya', code: 'TGJY', base: 18000, dividen: 0.012, effects: { panen: -0.07, langka: 0.08, obral: -0.06 } },
  { id: 'mainan', name: 'Mainan Ceria', code: 'MNCR', base: 7500, dividen: 0.005, effects: { gajian: 0.1, wisata: 0.08, paceklik: -0.1 } },
  { id: 'energi', name: 'Solar Sentosa', code: 'SLRS', base: 40000, dividen: 0.015, effects: { pemadaman: 0.1, panen: -0.04 } },
];

export const stockInfo = id => STOCKS.find(x => x.id === id);

// Angka -1..1 yang tetap untuk (n, k).
const noise = (n, k) => {
  let h = Math.imul((n * 374761393) ^ (k * 668265263), 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h >>> 0) % 2001) / 1000 - 1;
};

export function stockPrice(id, day) {
  const k = STOCKS.findIndex(x => x.id === id), stock = STOCKS[k];
  // Tren 6 harian yang halus, ditambah gejolak harian, supaya siklusnya tidak bisa dihafal.
  const at = day / 6, n = Math.floor(at), mix = (1 - Math.cos((at - n) * Math.PI)) / 2;
  const trend = noise(n, k + 1) * (1 - mix) + noise(n + 1, k + 1) * mix;
  const effect = stock.effects[marketEventOn(day)?.id] ?? 0;
  return Math.round((stock.base * (1 + 0.22 * trend + 0.05 * noise(day, k + 31) + effect)) / 50) * 50;
}

export const change = (id, day) => stockPrice(id, day) / stockPrice(id, Math.max(1, day - 1)) - 1;

export const invested = s => Object.values(s.saham).reduce((sum, h) => sum + h.modal, 0);
export const portfolioValue = s => Object.entries(s.saham).reduce((sum, [id, h]) => sum + h.n * stockPrice(id, s.day), 0);
export const capitalLimit = s => CAPITAL_LIMIT[s.balai - 1];
export const buyCost = (s, id, n) => Math.round(n * stockPrice(id, s.day) * (1 + STOCK_FEE));
export const sellValue = (s, id, n) => Math.round(n * stockPrice(id, s.day) * (1 - STOCK_FEE));
// Lembar terbanyak yang masih muat di uang dan batas modal.
export const maxBuy = (s, id) => Math.max(0, Math.floor(Math.min(s.money, capitalLimit(s) - invested(s)) / (stockPrice(id, s.day) * (1 + STOCK_FEE))));

export function buyStock(s, id, n) {
  if (s.rank < BURSA_RANK || !stockInfo(id) || !Number.isInteger(n) || n < 1 || n > maxBuy(s, id)) return false;
  const cost = buyCost(s, id, n);
  if (!pay(s, cost, 'sahamBeli')) return false;
  const hold = (s.saham[id] ??= { n: 0, modal: 0 });
  hold.n += n;
  hold.modal += cost;
  return true;
}

export function sellStock(s, id, n) {
  const hold = s.saham[id];
  if (!hold || !Number.isInteger(n) || n < 1 || n > hold.n) return false;
  const value = sellValue(s, id, n);
  s.money += value;
  s.today.sahamJual += value;
  hold.modal -= Math.round((hold.modal * n) / hold.n);
  hold.n -= n;
  if (!hold.n) delete s.saham[id];
  return true;
}

export const sellAll = s => Object.entries(s.saham).forEach(([id, h]) => sellStock(s, id, h.n));

export const dividends = s => (s.day % DIVIDEND_DAYS ? 0
  : Object.entries(s.saham).reduce((sum, [id, h]) => sum + Math.round(h.n * stockPrice(id, s.day) * stockInfo(id).dividen), 0));
