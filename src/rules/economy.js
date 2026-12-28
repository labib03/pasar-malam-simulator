// Uang: tagihan, koperasi, belanja, pengiriman, dan kebijakan.
import { DELIVERY_FEE, DELIVERY_MARKUP, DELIVERY_MINUTES, EXPRESS_FEE, EXPRESS_MARKUP, EXPRESS_MINUTES, FACILITY_WAGE, FAIR_BY_LEVEL, GOODS, ITEMS, LOAN, MARKET_CLOSE, MARKET_OPEN, DELUXE_LEVEL } from './constants.js';
import { BLOCKS, BLOCK_SIZE, cityOf } from './places.js';
import { need } from './events.js';
import { wagesOf } from './staff.js';
import { marketFactor } from './market-events.js';
import { rankBonus } from './progress.js';
import { facilityLevel, fairPrice, isStall, stallCount } from './stalls.js';

export const POLICIES = {
  qris:  { name: 'Terima QRIS', effect: 'Transaksi 15% lebih cepat. Potongan 0,7% dari omzet.' },
  shift: { name: 'Shift bergilir', effect: 'Penjual jauh lebih jarang kelelahan. Upah Rp8.000 per lapak per malam.' },
  latih: { name: 'Pelatihan higiene', effect: 'Lapak makanan lebih lama bersih. Rp4.000 per lapak makanan per malam.' },
  kas:   { name: 'Kas RT & warga', effect: 'Hubungan warga naik tiap malam. Iuran Rp20.000 dikali tingkat kota.' },
  searah: { name: 'Lorong searah', effect: 'Tiap blok menampung 50% lebih banyak orang. Petugas Rp15.000 dikali tingkat kota.' },
};

export function togglePolicy(s, key) {
  if (!Object.hasOwn(POLICIES, key)) return false;
  s.policy[key] = !s.policy[key];
  return true;
}

// Upah, iuran, dan potongan dari kebijakan yang aktif.
export function policyCost(s, revenue = 0) {
  const food = s.stalls.filter(st => isStall(st) && GOODS[st.type].food).length;
  return (s.policy.shift ? 8000 * stallCount(s) : 0) + (s.policy.latih ? 4000 * food : 0) +
    (s.policy.kas ? 20000 * (s.city + 1) : 0) + (s.policy.searah ? 15000 * (s.city + 1) : 0) + (s.policy.qris ? Math.round(revenue * 0.007) : 0);
}

// Upah tambahan per level, dalam porsi harga wajar. Disetel supaya bahan + biaya sekitar 45-50% omzet.
export const UPKEEP_PORTIONS = [0, 0.4, 0.7, 1.1, 1.4, 1.8, 2.1, 2.5, 2.8, 3.2];
export const upkeep = st => (GOODS[st.type].facility ? 0 : Math.round(fairPrice(st) * UPKEEP_PORTIONS[st.level - 1] / 500) * 500);

export const wageIfSold = st => upkeep(st) + (st.level >= DELUXE_LEVEL ? 10000 : 0);

// sales = night.stalls: upah tambahan hanya untuk lapak yang laku, supaya libur atau stok kosong tidak menumpuk utang.
// Tanpa sales: perkiraan tertinggi untuk ditampilkan.
export function bills(s, sales) {
  const levelWages = s.stalls.reduce((sum, st, i) => sum + (st && (sales ? sales[i]?.sold : !st.work) ? upkeep(st) : 0), 0);
  const rent = s.stalls.reduce((sum, st) => sum + (st ? 1000 * GOODS[st.type].size * (cityOf(s).sewa ?? 1) : 0), 0);
  const wages = s.stalls.reduce((sum, st) => sum + (!st ? 0 : GOODS[st.type].facility ? FACILITY_WAGE : st.level >= DELUXE_LEVEL ? 10000 : 0), 0);
  return rent + wages + levelWages + policyCost(s) + wagesOf(s);
}

export function borrow(s) {
  if (s.debt > 0) return false;
  s.money += LOAN;
  s.today.loan += LOAN;
  s.debt = Math.round(LOAN * 1.1);
  return true;
}

export function repay(s) {
  const amount = Math.min(s.money, s.debt);
  if (!amount) return false;
  s.debt -= amount;
  return pay(s, amount, 'bills');
}

// kind: 'supplies' = belanja bahan, 'invest' = lahan, lapak, dan fasilitas.
export function pay(s, amount, kind = 'invest') {
  if (s.money < amount) return false;
  s.money -= amount;
  s.today[kind] += amount;
  return true;
}

// Komplek berikutnya: Balai cukup tinggi dan komplek sebelumnya sudah dipakai.
export const BLOCK_BALAI = [1, 2, 3, 4, 5, 5, 6, 6, 7, 7, 8, 8], BLOCK_FILL = 8;

export function blockNeeds(s, b) {
  const used = s.stalls.slice((b - 1) * BLOCK_SIZE, b * BLOCK_SIZE).filter(Boolean).length;
  return [need(`Balai Pasar Lv${BLOCK_BALAI[b]}`, s.balai >= BLOCK_BALAI[b]), need(`${BLOCK_FILL} bangunan di ${BLOCKS[b - 1].name} (sekarang ${used})`, used >= BLOCK_FILL)];
}

export const buyBlock = (s, b) => b < cityOf(s).blocks && !s.blocks[b] && !!s.blocks[b - 1] && blockNeeds(s, b).every(n => n.ok) && pay(s, BLOCKS[b].price) && (s.blocks[b] = true);


// Harga grosir naik-turun tiap hari (80%..120%), sama sepanjang hari itu.
export function marketPrice(item, day) {
  const n = [...item].reduce((a, c) => a * 31 + c.charCodeAt(0), day * 7919) >>> 0;
  return Math.round(ITEMS[item].cost * (0.8 + (n % 41) / 100) * marketFactor(day, 'cost') / 100) * 100;
}

// discount = potongan pangkat (lihat rankBonus).
export const deliveryPrice = (item, day, qty, express = false, discount = 0) =>
  Math.round(marketPrice(item, day) * (1 - discount) * (express ? EXPRESS_MARKUP : DELIVERY_MARKUP)) * qty + (express ? EXPRESS_FEE : DELIVERY_FEE);

// Pelanggan jasa antar membayar ongkir setengahnya, biasa maupun kilat.
export const SUBSCRIBER_FEE = 0.5;

export const deliveryFee = (s, express = false) =>
  Math.round((express ? EXPRESS_FEE : DELIVERY_FEE) * (s.antar >= s.day ? SUBSCRIBER_FEE : 1) * (1 - 0.1 * facilityLevel(s, 'pangkalan')));

// Pangkalan Kurir mempercepat antaran.
const RIDE_MINUTES = [DELIVERY_MINUTES, 50, 42, 35, 28, 20], RUSH_MINUTES = [EXPRESS_MINUTES, 13, 12, 10, 9, 7];
export const deliveryMinutes = (s, express = false) => (express ? RUSH_MINUTES : RIDE_MINUTES)[facilityLevel(s, 'pangkalan')];

export const CHEAP = 0.2;
export const cityCost = (s, item) => (cityOf(s).cheap?.includes(item) ? 1 - CHEAP : 1);

// Harga antar yang benar-benar dibayar pemain ini.
export const deliveryCost = (s, item, qty, express = false) =>
  deliveryPrice(item, s.day, qty, express, 1 - (1 - rankBonus(s)) * cityCost(s, item)) - (express ? EXPRESS_FEE : DELIVERY_FEE) + deliveryFee(s, express);

// Harga kios hari ini untuk pemain ini.
export const wholesale = (s, item) => Math.round(marketPrice(item, s.day) * (1 - rankBonus(s)) * cityCost(s, item));

export const validQty = qty => Number.isInteger(qty) && qty > 0 && qty <= 999;

export const marketOpen = s => s.time >= MARKET_OPEN && s.time < MARKET_CLOSE;

export function buyMarket(s, item, qty) {
  if (!validQty(qty) || !marketOpen(s) || !pay(s, wholesale(s, item) * qty, 'supplies')) return false;
  s.stock[item] += qty;
  return true;
}

export const clockOf = s => s.day * 1440 + s.time;

export function orderDelivery(s, item, qty, express = false) {
  if (!validQty(qty) || !pay(s, deliveryCost(s, item, qty, express), 'supplies')) return false;
  const dur = deliveryMinutes(s, express);
  s.orders.push({ item, qty, dur, at: clockOf(s) + dur });
  return true;
}

// Makin mahal dari harga wajar, makin jarang dibeli; 1,6x harga wajar = tidak laku.
export const buyChance = (price, fair) => Math.min(1, Math.max(0, 1.6 - price / fair));

export function deliver(s, until, events) {
  s.orders = s.orders.filter(o => {
    if (o.at > until) return true;
    s.stock[o.item] += o.qty;
    events.push({ kind: 'delivery', item: o.item, qty: o.qty });
    return false;
  });
}

// Omzet kalau qty bahan ini habis terjual, memakai harga lapak termurah yang memakainya.
export function saleValue(s, item, qty) {
  const prices = s.stalls.filter(st => st && GOODS[st.type].item === item).map(st => st.price);
  return prices.length ? Math.min(...prices) * qty : null;
}


// Pemasukan bangunan non-lapak semalam. Salinan kedua dan seterusnya hanya setengahnya.
export function incomeOf(s, visitors) {
  const seen = {};
  return s.stalls.reduce((sum, st) => {
    if (!st || st.work || st.tenant || !GOODS[st.type].income) return sum;
    const share = seen[st.type] ? 0.5 : 1;
    seen[st.type] = true;
    return sum + Math.round(visitors * GOODS[st.type].income * FAIR_BY_LEVEL[st.level - 1] * share);
  }, 0);
}

// Bangunan non-lapak paling banyak seperempat laba lapak: berjualan tetap inti permainan.
export const INCOME_SHARE = 0.25;

export const branchCap = (revenue, cost) => Math.round(Math.max(0, revenue - cost) * INCOME_SHARE);

// Setoran sudah mentok menurut malam terakhir di kota ini: menaikkan cabang belum menambah apa pun.
export function branchesCapped(s) {
  const last = s.history.findLast(d => d.city === s.city);
  return s.branches.reduce((sum, b) => sum + b.income, 0) >= branchCap(last?.revenue ?? 0, last?.cost ?? 0);
}
