// Denah blok dan rute pengunjung, dalam koordinat ubin [kolom, baris]. Tanpa Phaser supaya bisa dites.
import { areaOf, pathTo } from '../rules/land.js';
import { BH, BW, blockOf, gatesAt } from '../rules/places.js';

export { BH, BW };

// Denah: dua blok di utara jalan, dua di selatan, dan seterusnya ke timur.
export const ROAD = [BH + 2, BH + 3];
// GAP = jarak antar komplek ke arah timur; komplek selatan mulai tiga ubin sesudah jalan.
const GAP = 4;
const at = (col, south) => ({ c: 1 + col * (BW + GAP), r: south ? ROAD[1] + 3 : 0 });
export const BLOCK_AT = [at(0), at(1), at(0, true), at(1, true), ...[2, 3, 4, 5].flatMap(col => [at(col), at(col, true)])];

export const plotRect = (i, st) => {
  const b = BLOCK_AT[blockOf(i)], { c, r, n } = areaOf(st);
  return { c: b.c + c, r: b.r + r, w: n, h: n };
};

export const GATE_HALF = 0.8;

// Tiap blok punya pintu masuk dan pintu keluar di sisi yang menghadap jalan.
export function gatesOf(b) {
  const g = gatesAt(b);
  return { ...g, edge: g.north ? BH : 0, lane: g.north ? ROAD[0] - 0.5 : ROAD[1] + 1.5 };
}

// Titik antre ke-k di depan lapak (koordinat lokal blok): berjajar di depan meja, lalu baris kedua.
function localSpot(st, k) {
  const { c, r, n, dir } = areaOf(st), perRow = 2 * n, at = Math.min(k, perRow * 2 - 1);
  const along = (at % perRow) * 0.48, out = 0.25 + Math.floor(at / perRow) * 0.4;
  return [[c + n - 0.25 - along, r + n + out], [c + n + out, r + n - 0.25 - along], [c + 0.25 + along, r - out], [c - out, r + 0.25 + along]][dir];
}

export function queueSpot(s, plot, k) {
  const at = BLOCK_AT[blockOf(plot)], [c, r] = localSpot(s.stalls[plot], k);
  return [at.c + c, at.r + r];
}

// Buang titik tengah pada ruas lurus.
const straighten = points => points.filter((p, n) => {
  const a = points[n - 1], b = points[n + 1];
  return !a || !b || !((a[0] === p[0] && p[0] === b[0]) || (a[1] === p[1] && p[1] === b[1]));
});

// Rute masuk (dari jalan sampai depan lapak) dan keluar (dari depan lapak sampai jalan).
export function routesFor(s, plot, slot = 0) {
  const b = blockOf(plot), at = BLOCK_AT[b], g = gatesOf(b), st = s.stalls[plot];
  const [col, row] = localSpot(st, slot), front = Math.floor(row), cell = Math.floor(col);
  // Dari tengah ubin depan ke titik antre: muka atas/bawah turun dulu, muka samping menyamping dulu.
  const step = areaOf(st).dir % 2 ? [cell + 0.5, row] : [col, front + 0.5];
  // Jalur antar-tengah ubin, lalu menyamping ke titik antre di baris depan lapak.
  const walk = exit => pathTo(s, b, cell, front, exit).map(([c, r]) => [c + 0.5, r + 0.5]);
  const stitch = (gate, cells) => [[gate, g.edge], [gate, cells[0][1]], ...cells, step, [col, row]];
  const world = points => straighten(points.filter((p, n) => !n || p[0] !== points[n - 1][0] || p[1] !== points[n - 1][1]))
    .map(([c, r]) => [at.c + c, at.r + r]);
  return {
    enter: [[at.c + g.in, g.lane], ...world(stitch(g.in, walk(false)))],
    leave: [...world(stitch(g.out, walk(true))).reverse(), [at.c + g.out, g.lane]],
  };
}

// Titik pada bagian t (0..1) dari panjang jalur.
export function pointAlong(points, t) {
  const lengths = points.slice(1).map((p, n) => Math.hypot(p.x - points[n].x, p.y - points[n].y));
  let left = Math.min(1, Math.max(0, t)) * lengths.reduce((a, b) => a + b, 0), n = 0;
  while (n < lengths.length - 1 && left > lengths[n]) left -= lengths[n++];
  if (!lengths.length) return points[0];
  const k = lengths[n] ? left / lengths[n] : 0, a = points[n], b = points[n + 1];
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
}
