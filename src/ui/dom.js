// Pembantu DOM dan format.
import { FRAMES, SHEETS, SHEET_SIZES } from '../assets/frames.js';
import { GOODS } from '../rules/constants.js';

// Panel HTML, jam berjalan, dan penghubung antara aturan dengan peta.
export const SAVE = 'lentera-malam';

export const rp = n => 'Rp' + n.toLocaleString('id-ID');

export const clock = t => `${String(Math.floor(t / 60)).padStart(2, '0')}.${String(t % 60).padStart(2, '0')}`;

// Isi tombol hanya dibangun ulang kalau berubah: elemen yang diganti saat sedang ditekan membuat klik hilang.
export function redraw(node, key, make) {
  if (node.dataset.shown === key) return;
  node.dataset.shown = key;
  node.replaceChildren(...make());
}

export const $ = id => document.getElementById(id);

// Bangunan pemasukan tidak ada di lembar aset.
const EXTRA = import.meta.glob('../assets/tier/*.png', { eager: true, import: 'default' });

// Gambar dari lembar aset untuk dipakai di panel HTML.
document.head.insertAdjacentHTML('beforeend', `<style>${SHEETS.map((url, n) => `.icon.p${n}{background-image:url("${url}")}`).join('')}</style>`);

export function icon(name, size = 30) {
  if (!FRAMES[name]) return Object.assign(new Image(size, size), { src: EXTRA[`../assets/tier/${name}.png`], alt: '', className: 'art contain' });
  const [x, y, w, h, , , page] = FRAMES[name], k = size / Math.max(w, h);
  const span = document.createElement('span');
  span.className = `icon p${page}`;
  span.setAttribute('aria-hidden', 'true');
  span.style.cssText = `width:${w * k}px;height:${h * k}px;background-size:${SHEET_SIZES[page][0] * k}px ${SHEET_SIZES[page][1] * k}px;background-position:${-x * k}px ${-y * k}px`;
  return span;
}

export const neededItems = s => [...new Set(s.stalls.filter(st => st && !GOODS[st.type].facility).map(st => GOODS[st.type].item))];

export const CATEGORIES = [['all', 'Semua'], ['food', 'Kuliner'], ['fun', 'Permainan'], ['ride', 'Wahana'], ['facility', 'Fasilitas'], ['income', 'Pemasukan']];

export const categoryOf = type => (GOODS[type].income ? 'income' : GOODS[type].facility ? 'facility' : GOODS[type].size === 4 ? 'ride' : GOODS[type].food ? 'food' : 'fun');

export const goodFrame = type => GOODS[type].facility ? type : ({ komidi: 'horse0', bianglala: 'gondola1', hantu: 'hantu_ghost' }[type] ?? `icon_${GOODS[type].item}`);

// Bilah kondisi 0..100 dengan angka, supaya tidak hanya bergantung pada warna.
export function meter(name, value, text = String(Math.round(value))) {
  const row = document.createElement('div');
  row.className = 'meter';
  const label = document.createElement('span'), amount = document.createElement('strong'), bar = document.createElement('meter');
  label.textContent = name;
  amount.textContent = text;
  Object.assign(bar, { min: 0, max: 100, low: 40, high: 70, optimum: 100, value });
  bar.setAttribute('aria-label', `${name}: ${text}`);
  row.append(label, amount, bar);
  return row;
}
