// Denah blok dan rute pengunjung, dalam koordinat ubin [kolom, baris]. Tanpa Phaser supaya bisa dites.
import { BLOCK_SIZE, LAYOUT, blockOf } from '../rules/places.js';

// Denah: dua blok di utara jalan, dua di selatan, dan seterusnya ke timur.
export const BW = 15, BH = 11, ROAD = [13, 14];
export const BLOCK_AT = [{ c: 1, r: 0 }, { c: 18, r: 0 }, { c: 1, r: 17 }, { c: 18, r: 17 },
  { c: 35, r: 0 }, { c: 35, r: 17 }, { c: 52, r: 0 }, { c: 52, r: 17 },
  { c: 69, r: 0 }, { c: 69, r: 17 }, { c: 86, r: 0 }, { c: 86, r: 17 }];

export const plotRect = i => {
  const b = BLOCK_AT[blockOf(i)], [c, r, n] = LAYOUT[i % BLOCK_SIZE];
  return { c: b.c + c, r: b.r + r, w: n, h: n };
};

export const GATE_HALF = 0.8;
const CORRIDOR = 5; // lorong mendatar di antara dua baris petak (baris lokal)
const LOW_ROW = BH - 0.4; // lorong di bawah baris petak paling bawah

// Tiap blok punya pintu masuk dan pintu keluar di sisi yang menghadap jalan.
export function gatesOf(b) {
  return BLOCK_AT[b].r < ROAD[0]
    ? { north: true, edge: BH, in: 6, out: 10, lane: ROAD[0] - 0.5 }
    : { north: false, edge: 0, in: 4, out: 10, lane: ROAD[1] + 1.5 };
}

// Titik antre ke-k di depan lapak (koordinat lokal blok): berjajar di depan meja, lalu baris kedua.
function localSpot(plot, k) {
  const [c, r, n] = LAYOUT[plot % BLOCK_SIZE], perRow = 2 * n;
  const at = Math.min(k, perRow * 2 - 1); // lebih dari dua baris menumpuk di ujung
  return [c + n * 0.9 - (at % perRow) * 0.48, Math.min(r + n + 0.2 + Math.floor(at / perRow) * 0.4, BH - 0.3)];
}
export function queueSpot(plot, k) {
  const at = BLOCK_AT[blockOf(plot)], [c, r] = localSpot(plot, k);
  return [at.c + c, at.r + r];
}

// Rute masuk (dari jalan sampai depan lapak) dan keluar (dari depan lapak sampai jalan).
export function routesFor(plot, slot = 0) {
  const b = blockOf(plot), at = BLOCK_AT[b], g = gatesOf(b);
  const [c, r, n] = LAYOUT[plot % BLOCK_SIZE];
  const [col, front] = localSpot(plot, slot);
  const low = r >= CORRIDOR; // petak baris bawah
  let inner; // dari mulut lorong tengah ke depan lapak: [mulut, ...titik]
  if (!low) inner = [[col, CORRIDOR], [col, front]];
  else if (g.north) inner = [[col, LOW_ROW], [col, front]];
  else inner = [[c + n + 0.5, CORRIDOR], [c + n + 0.5, front], [col, front]];
  const mouth = column => [column, low && g.north ? LOW_ROW : CORRIDOR];
  const local = points => points.map(([x, y]) => [at.c + x, at.r + y]);
  return {
    enter: [[at.c + g.in, g.lane], ...local([[g.in, g.edge], mouth(g.in), ...inner])],
    leave: [...local([...inner.slice().reverse(), mouth(g.out), [g.out, g.edge]]), [at.c + g.out, g.lane]],
  };
}
