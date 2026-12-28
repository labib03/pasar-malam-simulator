// Warna lapak khas lima kota (Teluk Biru dimodelkan sendiri di pack2.js). Urutannya mengikuti SLOTS.
import { khasStall } from './pack2.js';
import { KHAS } from '../../src/rules/khas.js';

// [badan gerobak, atap dan garisnya, bentuk atap], lalu [warna papan, warna makanan, warna hiasan] tiap slot.
const STYLE = {
  2: [['#2f8a5a', ['#d8433b', '#ffd23f'], 'gable'], [['#1f6b45', '#ff86ad', '#7fc24a'], ['#c4302b', '#f2b441', '#c4302b'], ['#8a5a2f', '#fff1d0', '#d8433b'], ['#1f6b45', '#e8a43a', '#7fc24a']]],
  3: [['#9c2f45', ['#e8b04a', '#9c2f45'], 'flat'], [['#7a2036', '#c9894a', '#e4483f'], ['#2f7a6a', '#f2c25a', '#8a5233'], ['#7a2036', '#f6d79a', '#e8943a'], ['#2f7a6a', '#8fd06a', '#e4483f']]],
  4: [['#7a3fa0', ['#f07a2a', '#ffd23f'], 'gable'], [['#c4622a', '#f08a3a', '#35b7a4'], ['#2f7a4a', '#f2c25a', '#7fc24a'], ['#c4622a', '#ffd23f', '#fff6e6'], ['#7a3fa0', '#e8943a', '#ff6a5a']]],
  5: [['#35435e', ['#c4302b', '#fff1d0'], 'dome'], [['#8a2f2f', '#c9a27a', '#3b2a2f'], ['#35435e', '#e8b04a', '#7fc24a'], ['#8a2f2f', '#fff6e6', '#f2d29a'], ['#35435e', '#c4623a', '#7fc24a']]],
  6: [['#c4302b', ['#22304f', '#ff6a8a'], 'flat'], [['#22304f', '#e8c48c', '#c4302b'], ['#8a1f4a', '#fff1d0', '#e8a43a'], ['#22304f', '#f2c25a', '#8a5233'], ['#8a1f4a', '#fdf0d8', '#ff86ad']]],
};

// { id: [pembuat model, tulisan papan, warna papan, lebar papan belakang] }, bentuk yang dipakai set 'khas'.
export const KHAS_STALLS = Object.fromEntries(Object.entries(STYLE).flatMap(([city, [[body, roof, top], slots]]) =>
  KHAS[city].stalls.map(([id, name], n) => {
    const [board, food, alt] = slots[n], text = name.toUpperCase().replace(' TAIPEI', ''), width = n === 3 ? 2.3 : 2.0;
    return [id, [() => khasStall(n, { body, roof, top, board, food, alt, sign: text, width }), text, board, n === 3 ? 1.7 : 1.5]];
  })));

// Ikon bahan: [slot, warna makanan] per id bahan.
export const KHAS_ITEMS = Object.fromEntries(Object.entries(STYLE).flatMap(([city, [, slots]]) => KHAS[city].stalls.map(([, , , item], n) => [item, [n, slots[n][1], slots[n][2]]])));
