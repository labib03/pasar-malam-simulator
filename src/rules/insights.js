// Ramalan pembeli dan saran: belanja, harga, dan bangunan berikutnya.
import { rivalWilling } from './pasar.js';
import { KHAS, TWIN } from './khas.js';
import { UNLOCK, buildBlock, upgradeBlock } from './balai.js';
import { FAIR_BY_LEVEL, FACILITY_MIN_STALLS, GOODS, ITEMS, OPEN, PATIENCE } from './constants.js';
import { buyChance, wholesale, wageIfSold } from './economy.js';
import { TASTES, marketEventOn, marketFactor, tasteIdOf, tasteOf } from './market-events.js';
import { HALL_GAIN, factors, restEase, staffBoost } from './conditions.js';
import { deliveryFee, deliveryMinutes } from './economy.js';
import { eventCrowd } from './events.js';
import { HOUR_WEIGHT, WEATHER, cityOf } from './places.js';
import { freeSlot, spotFor } from './land.js';
import { paceOf } from './officers.js';
import { crowdPerHour, stallWeights } from './simulation.js';
import { buildCost, fairPrice, has, isOpen, isStall, stallCount, upgradeCost } from './stalls.js';

// Manfaat fasilitas bertingkat pada satu tingkat, dihitung dengan aturan yang sama dengan permainannya.
export function facilityBenefit(type, level) {
  const at = { stalls: [{ type, level }], antar: 0, day: 1 };
  if (type === 'promosi') return `pengunjung lapak sekomplek +${10 + level - 1}%`;
  if (type === 'airminum') return `penjual sekomplek ${40 + 4 * (level - 1)}% lebih jarang lelah`;
  if (GOODS[type].aktif && type !== 'pangkalan') return level > 1 ? `petugas ${Math.round((1 - paceOf(level)) * 100)}% lebih cepat` : 'petugas berkecepatan dasar';
  if (type === 'poskaryawan') return `layanan ${Math.round(staffBoost(at) * 100)}% lebih cepat, lelah ${Math.round((1 - restEase(at)) * 100)}% lebih sedikit`;
  if (type === 'pangkalan') return `antar ${deliveryMinutes(at)} menit (kilat ${deliveryMinutes(at, true)}), ongkir Rp${deliveryFee(at).toLocaleString('id-ID')}`;
  if (type === 'balaiwarga') return `hubungan warga +${HALL_GAIN[level]} tiap malam`;
  if (type === 'genset') return level >= 2 ? 'senyap, warga tidak terganggu' : 'bising bagi warga';
  return '';
}

// Perkiraan pengunjung satu malam, dengan rentang ±12%.
export function forecast(s) {
  if (!s.stalls.some(isOpen) || s.libur) return { expected: 0, low: 0, high: 0 };
  let expected = 0;
  for (let hour = 0; hour < 6; hour++) expected += crowdPerHour(s, hour);
  expected = Math.round(expected);
  return { expected, low: Math.floor(expected * 0.88), high: Math.ceil(expected * 1.12) };
}

// Ringkasan hari ini: cuaca, tanggal, event, jualan yang dicari, dan semua pengaruh ke jumlah pembeli.
export function today(s) {
  const weather = WEATHER[s.weather], bazaar = marketEventOn(s.day);
  const all = factors(s, 2);
  const lines = [{ name: weather.name, value: weather.crowd }, { name: bazaar?.name, value: marketFactor(s.day, 'crowd') }, ...all].filter(f => f.value !== 1);
  // Dampak yang berasal dari harinya sendiri, bukan dari keadaan pasar pemain.
  const pay = all.find(f => f.name.startsWith('Tanggal'))?.value ?? 1;
  const wanted = Object.entries({ ...cityOf(s).demand, ...weather.demand }).sort((a, b) => b[1] - a[1])
    .map(([type, value]) => ({ type: KHAS[s.city]?.stalls.find(([id]) => TWIN[id] === type)?.[0] ?? type, value })); // sebut jualan yang ada di kota ini
  return { weather, bazaar, tomorrow: marketEventOn(s.day + 1), lines, wanted,
    crowd: weather.crowd * marketFactor(s.day, 'crowd') * pay * eventCrowd(s),
    peak: 17 + HOUR_WEIGHT.indexOf(Math.max(...HOUR_WEIGHT)) };
}

// Petunjuk selera malam ini; menyebut jualan milik pemain supaya bisa langsung disiapkan.
export function tasteHint(s) {
  const taste = tasteOf(s.day);
  if (!taste) return '';
  const [a, b] = taste.pair.map(id => {
    const mine = [...new Set(s.stalls.filter(st => isStall(st) && tasteIdOf(st.type) === id).map(st => GOODS[st.type].name))];
    return `${TASTES.find(t => t.id === id).name}${mine.length ? ` (${mine.join(', ')})` : ' (kamu belum punya)'}`;
  });
  return `Malam ini pembeli condong ke ${a} atau ${b}. Satu akan laris dan mau bayar lebih, satu lesu.`;
}

// Perkiraan peminat tiap bahan malam ini.
export function demand(s) {
  const { expected } = forecast(s), open = s.stalls.map((st, i) => (isOpen(st) ? i : -1)).filter(i => i >= 0);
  const weights = stallWeights(s, open), total = weights.reduce((a, b) => a + b, 0), need = {};
  open.forEach((plot, n) => {
    const item = GOODS[s.stalls[plot].type].item;
    need[item] = (need[item] ?? 0) + (expected * weights[n]) / total;
  });
  if (s.pesanan) need[GOODS[s.pesanan.type].item] = (need[GOODS[s.pesanan.type].item] ?? 0) + s.pesanan.qty;
  return need;
}

// Kekurangan untuk malam ini (atau besok): peminat +10% dikurangi gudang dan kiriman di jalan.
export function shoppingList(s) {
  return Object.entries(demand(s)).map(([item, want]) => {
    const coming = s.orders.filter(o => o.item === item).reduce((sum, o) => sum + o.qty, 0);
    return { item, qty: Math.min(999, Math.ceil(want * 1.1) - s.stock[item] - coming) };
  }).filter(x => x.qty > 0);
}

// Harga yang disarankan: harga wajar hari ini, dibulatkan ke bawah 500.
export const bestPrice = (s, st) => Math.max(500, Math.floor((fairPrice(st) * marketFactor(s.day, 'willing') * rivalWilling(s.day, st.type)) / 500) * 500);

// Harga "ramai": sekitar 80% harga wajar, supaya kira-kira 8 dari 10 yang mampir membeli.
export const crowdPrice = (s, st) => Math.max(500, Math.floor((fairPrice(st) * marketFactor(s.day, 'willing') * rivalWilling(s.day, st.type) * 0.8) / 500) * 500);

// Yang perlu diubah hanya harga kemahalan atau jauh terlalu murah; di antara ramai dan wajar itu pilihan pemain.
export const priceTips = s => s.stalls.map((st, plot) => (isStall(st) && (st.price > bestPrice(s, st) || st.price < crowdPrice(s, st)) ? { plot, type: st.type, from: st.price, to: bestPrice(s, st) } : null)).filter(Boolean);

// Dari 100 yang mampir: berapa membeli dan untungnya, di harga sekarang dan di harga ramai.
export function browserTips(s) {
  const at = (st, price) => {
    const buyers = Math.round(100 * buyChance(price, fairPrice(st) * marketFactor(s.day, 'willing') * rivalWilling(s.day, st.type)));
    return { price, buyers, profit: buyers * (price - wholesale(s, GOODS[st.type].item)) };
  };
  return s.stalls.map((st, plot) => {
    if (!isStall(st) || st.price <= crowdPrice(s, st) || crowdPrice(s, st) <= wholesale(s, GOODS[st.type].item)) return null;
    return { plot, type: st.type, now: at(st, st.price), crowd: at(st, crowdPrice(s, st)) };
  }).filter(Boolean);
}

export function applyCrowdPrices(s) {
  const tips = browserTips(s);
  tips.forEach(t => { s.stalls[t.plot].price = t.crowd.price; });
  return tips.length > 0;
}

export function applyPrices(s) {
  const tips = priceTips(s);
  tips.forEach(t => { s.stalls[t.plot].price = t.to; });
  return tips.length > 0;
}

// Pilihan bangun atau tingkatkan dengan balik modal tercepat (malam).
export function buildTips(s) {
  const visitors = Math.max(20, forecast(s).expected), count = Math.max(1, stallCount(s));
  const tips = [];
  s.stalls.forEach((st, plot) => {
    if (!isStall(st) || upgradeBlock(s, st)) return;
    const gain = (visitors / count) * 0.6 * GOODS[st.type].fair * (FAIR_BY_LEVEL[st.level] - FAIR_BY_LEVEL[st.level - 1] + 0.08) -
      (wageIfSold({ ...st, level: st.level + 1 }) - wageIfSold(st));
    if (gain > 0) tips.push({ kind: 'upgrade', plot, type: st.type, cost: upgradeCost(st), nights: Math.ceil(upgradeCost(st) / gain) });
  });
  const free = s.blocks.map((own, b) => (own ? freeSlot(s, b) : -1)).filter(i => i >= 0);
  Object.keys(UNLOCK).filter(type => !GOODS[type].facility && !buildBlock(s, type)).forEach(type => {
    const plot = free.find(i => spotFor(s, i, type));
    if (plot === undefined) return;
    const g = GOODS[type], have = s.stalls.some(st => st?.type === type);
    const gain = (visitors / (count + 1)) * (have ? 0.3 : 0.7) * (g.fair - ITEMS[g.item].cost), cost = buildCost(s, type);
    tips.push({ kind: 'build', plot, type, cost, nights: Math.ceil(cost / gain) });
  });
  return tips.sort((a, b) => a.nights - b.nights).slice(0, 3);
}

// Masalah yang menunggu sebelum pasar buka.
export function cautions(s) {
  const out = [];
  if (stallCount(s) >= FACILITY_MIN_STALLS - 1) {
    for (const [type, why] of [['sampah', 'pasar cepat kotor'], ['toilet', 'pengunjung pulang cepat'], ['mushola', 'sepi di jam magrib']])
      if (!has(s, type) && UNLOCK[type] <= s.balai) out.push(`Belum ada ${GOODS[type].name}: ${why}.`);
  }
  if (s.time < OPEN && shoppingList(s).length) out.push('Stok belum cukup untuk perkiraan pembeli.');
  const lines = Object.values(s.night.stalls).filter(r => r.queued > 3);
  lines.forEach(r => out.push(`${GOODS[r.type].name}: antrean melewati batas sabar ${PATIENCE} menit. Tingkatkan atau tambah lapak.`));
  return out;
}
