// Langganan jasa antar dan progres saat game tidak dibuka.
import { CLOSE, GOODS, MORNING } from './constants.js';
import { clockOf, marketPrice, pay, deliveryMinutes, cityCost } from './economy.js';
import { tick } from './simulation.js';
import { isOpen } from './stalls.js';

// ---------- langganan jasa antar ----------
// Lama sewa dalam hari game. Harga per tingkat kota; paket panjang lebih murah per harinya.
export const PLANS = [
  { id: 'hari', name: '1 hari', days: 1, price: 15000 },
  { id: 'minggu', name: '1 minggu', days: 7, price: 90000 },
  { id: 'bulan', name: '1 bulan', days: 30, price: 330000 },
  { id: 'triwulan', name: '3 bulan', days: 90, price: 900000 },
];

export const planPrice = (s, plan) => plan.price * (s.city + 1);

export const subscriptionDays = s => Math.max(0, s.antar - s.day + 1); // termasuk hari ini

export function subscribe(s, id) {
  const plan = PLANS.find(p => p.id === id);
  if (!plan || !pay(s, planPrice(s, plan), 'bills')) return false;
  s.antar = Math.max(s.antar, s.day - 1) + plan.days; // membeli lagi memperpanjang
  return true;
}

// Stok yang dikejar: permintaan malam terakhir di kota ini plus 20%; lapak baru dianggap butuh 30.
export function stockTargets(s) {
  const stalls = {}, targets = {};
  s.stalls.filter(isOpen).forEach(st => { stalls[st.type] = (stalls[st.type] ?? 0) + 1; });
  const last = s.history.findLast(d => d.city === s.city);
  Object.entries(stalls).forEach(([type, n]) => {
    const seen = last?.items[type];
    const want = seen ? Math.ceil((seen.sold + (seen.soldOut ?? 0)) * 1.2) + 5 : 30 * n;
    targets[GOODS[type].item] = (targets[GOODS[type].item] ?? 0) + want;
  });
  if (s.pesanan) targets[GOODS[s.pesanan.type].item] = (targets[GOODS[s.pesanan.type].item] ?? 0) + s.pesanan.qty;
  return targets;
}

// Kurir langganan: tanpa ongkir, harga antar biasa, tiba sejam kemudian, sebatas uang yang ada.
export function restock(s) {
  const bought = { kind: 'restock', qty: 0, cost: 0 };
  if (subscriptionDays(s) <= 0) return bought;
  Object.entries(stockTargets(s)).forEach(([item, target]) => {
    const have = s.stock[item] + s.orders.reduce((n, o) => n + (o.item === item ? o.qty : 0), 0);
    if (have >= target / 4) return;
    const price = Math.round(marketPrice(item, s.day) * cityCost(s, item) * 1.05);
    const qty = Math.min(999, target - have, Math.floor(s.money / price));
    if (qty <= 0 || !pay(s, price * qty, 'supplies')) return;
    const dur = deliveryMinutes(s);
    s.orders.push({ item, qty, dur, at: clockOf(s) + dur });
    bought.qty += qty;
    bought.cost += price * qty;
  });
  return bought;
}

// Waktu selama game tidak dibuka. Kejadian mendadak tidak muncul karena pemain tidak bisa menjawabnya.
// Stok dibeli otomatis hanya kalau langganan jasa antar aktif.
// Jauh lebih lambat daripada main aktif (1 hari pasar ±8,5 menit di 1x): 1 jam nyata = 1 hari pasar,
// paling banyak 4 jam, jadi sekali pulang paling banyak 4 malam.
export const MS_PER_MINUTE = 500; // di kecepatan 1x: satu menit game = setengah detik
export const AWAY_HOURS = 4;
export const DAY_MINUTES = CLOSE - MORNING; // satu hari pasar; malam di luarnya dilompati
export const AWAY_MAX = AWAY_HOURS * DAY_MINUTES;
export const awayMinutes = ms => Math.max(0, Math.floor((ms * DAY_MINUTES) / 3600000) || 0);

export function catchUp(s, minutes, random = Math.random) {
  const total = Math.min(AWAY_MAX, Math.max(0, Math.floor(minutes) || 0));
  const money = s.money, sold = s.night.sold, revenue = s.night.revenue, reports = [];
  const bought = { qty: 0, cost: 0 };
  const buy = e => { bought.qty += e.qty; bought.cost += e.cost; };
  if (total) buy(restock(s));
  for (let left = total; left > 0;) {
    const before = s.time, events = tick(s, left, random, true), report = events.find(e => e.kind === 'close');
    events.filter(e => e.kind === 'restock').forEach(buy);
    if (!report) break;
    reports.push(report);
    left -= Math.max(1, CLOSE - before); // hari berganti, sisanya lanjut dari pagi
  }
  const sum = key => reports.reduce((n, r) => n + r[key], 0);
  return { minutes: total, capped: minutes > AWAY_MAX, money: s.money - money, reports, bought,
    sold: sum('sold') + s.night.sold - sold, revenue: sum('revenue') + s.night.revenue - revenue };
}
