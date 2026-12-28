// Ikon Dunia: satu ikon per kota (urutannya sama dengan CITIES), miniatur lalu bangunan besar.
import { pay } from './economy.js';
import { CITIES } from './places.js';

export const LANDMARK_RANK = 4, MINIATURE_COINS = 100, MINIATURE_CROWD = 0.01, FULL_CROWD = 0.03;

export const LANDMARKS = [
  { id: 'borobudur', name: 'Stupa Borobudur' },
  { id: 'mercusuar', name: 'Mercusuar' },
  { id: 'monas', name: 'Monas' },
  { id: 'kembar', name: 'Menara Kembar' },
  { id: 'watarun', name: 'Wat Arun' },
  { id: 'taipei', name: 'Taipei 101' },
  { id: 'menarajam', name: 'Menara Jam' },
].map((mark, city) => ({ ...mark, city, price: CITIES[city].target }));

const find = id => LANDMARKS.find(m => m.id === id);

// Miniatur kota yang sudah dilewati tetap bisa dibeli; bangunan besar hanya di kotanya.
export const canMiniature = (s, id) => !!find(id) && s.rank >= LANDMARK_RANK && find(id).city <= s.city && !s.ikon.includes(id);
export const canFull = (s, id) => !!find(id) && s.rank >= LANDMARK_RANK && find(id).city === s.city && s.ikon.includes(id) && !s.megah.includes(id);

export function buyMiniature(s, id) {
  if (!canMiniature(s, id) || s.coins < MINIATURE_COINS) return false;
  s.coins -= MINIATURE_COINS;
  s.ikon.push(id);
  return true;
}

export function buyFull(s, id) {
  if (!canFull(s, id) || !pay(s, find(id).price)) return false;
  s.megah.push(id);
  return true;
}

export const landmarkBonus = s => s.ikon.length * MINIATURE_CROWD + (s.megah.includes(LANDMARKS[s.city].id) ? FULL_CROWD : 0);
