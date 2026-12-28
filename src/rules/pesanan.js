// Pesanan khusus: tawaran opsional. Porsinya diambil dari sisa gudang saat tutup, jadi harus belanja lebih.
import { GOODS, OPEN } from './constants.js';
import { fairPrice, isStall } from './stalls.js';

export const ORDER_PAY = 1.25, ORDER_COINS = 5; // bayaran per porsi = harga wajar x ORDER_PAY

const hash = day => Math.imul(day, 1597334677) >>> 8;

// Tawaran hari ini, atau null. Porsi mengikuti penjualan jenis itu semalam.
export function orderOffer(s) {
  if (s.day < 4 || hash(s.day) % 3) return null;
  const stalls = s.stalls.filter(st => isStall(st) && GOODS[st.type].food);
  if (stalls.length < 2) return null;
  const types = [...new Set(stalls.map(st => st.type))].sort();
  const type = types[Math.floor(hash(s.day) / 3) % types.length];
  const last = s.history.findLast(d => d.city === s.city)?.items[type]?.sold ?? 0;
  const qty = Math.min(999, Math.max(15, Math.round(last * 0.8)));
  const price = Math.min(...stalls.filter(st => st.type === type).map(fairPrice));
  return { day: s.day, type, qty, pay: Math.round((price * qty * ORDER_PAY) / 1000) * 1000 };
}

export function acceptOrder(s) {
  const offer = orderOffer(s);
  if (!offer || s.pesanan || s.libur || s.time >= OPEN) return false;
  s.pesanan = offer;
  return true;
}

export function cancelOrder(s) {
  if (!s.pesanan || s.time >= OPEN) return false;
  s.pesanan = null;
  return true;
}

// Dipanggil saat tutup, sebelum bahan basi. Libur, sepi total, atau game ditutup tidak merugikan.
export function settleOrder(s, night, away = false) {
  const order = s.pesanan;
  if (!order) return null;
  s.pesanan = null;
  const g = GOODS[order.type], have = s.stock[g.item];
  if (!night.visitors || (away && have < order.qty)) return `Pesanan ${order.qty} ${g.name} dibatalkan, tidak ada kerugian.`;
  s.stock[g.item] -= Math.min(have, order.qty);
  if (have < order.qty) return `Pesanan ${g.name} gagal: gudang hanya ${have} dari ${order.qty}. Bahan yang sudah disiapkan hangus.`;
  s.money += order.pay;
  s.today.other += order.pay;
  s.coins += ORDER_COINS;
  return `Pesanan ${order.qty} ${g.name} terpenuhi: +Rp${order.pay.toLocaleString('id-ID')} dan ${ORDER_COINS} Koin Lentera.`;
}
