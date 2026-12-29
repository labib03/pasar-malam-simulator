// Grosir dan pasar sebelah: ditentukan dari nomor hari, seperti event pasar.
import { GOODS, OPEN } from './constants.js';
import { pay, validQty, wholesale } from './economy.js';
import { TASTES, tasteIdOf } from './market-events.js';
import { isStall } from './stalls.js';

export const GROSIR = { off: 0.25, max: 50 }, RIVAL_WILLING = 0.9;

const hash = (day, salt) => Math.imul(day, salt) >>> 8;

// Golongan yang didiskon pasar sebelah hari itu, atau null.
export function rivalOn(day) {
  if (day < 4 || hash(day, 3266489917) % 5) return null;
  return TASTES[hash(day, 668265263) % TASTES.length];
}

// Pengali kerelaan bayar; dipakai kunjungan pembeli dan saran harga.
export const rivalWilling = (day, type) => (rivalOn(day)?.id === tasteIdOf(type) && tasteIdOf(type) ? RIVAL_WILLING : 1);

// Tawaran hari ini untuk bahan yang dipakai lapakmu, atau null.
export function grosirOffer(s) {
  if (s.day < 4 || hash(s.day, 374761393) % 3) return null;
  const items = [...new Set(s.stalls.filter(isStall).map(st => GOODS[st.type].item))].filter(Boolean).sort();
  if (!items.length) return null;
  const item = items[hash(s.day, 2246822519) % items.length];
  const price = Math.round((wholesale(s, item) * (1 - GROSIR.off)) / 100) * 100;
  return { item, price, left: GROSIR.max - (s.grosir.day === s.day ? s.grosir.qty : 0) };
}

export function buyGrosir(s, qty) {
  const offer = grosirOffer(s);
  if (!offer || !validQty(qty) || qty > offer.left || s.time >= OPEN || !pay(s, offer.price * qty, 'supplies')) return false;
  s.stock[offer.item] += qty;
  s.grosir = { day: s.day, qty: GROSIR.max - offer.left + qty };
  return true;
}
