// Lahan bebas: bangunan boleh di ubin mana saja dalam komplek, asal semua tetap bisa didatangi.
import { GOODS, ROTATABLE } from './constants.js';
import { BH, BLOCK_SIZE, BW, LAYOUT, blockOf, gatesAt } from './places.js';

const key = (c, r) => r * BW + c;

export const sizeOfType = type => GOODS[type].size;

// Persegi yang dipakai bangunan, dalam ubin lokal komplek.
export const areaOf = st => ({ c: st.c, r: st.r, n: GOODS[st.type].size, dir: st.dir ?? 0 });

const stallsIn = (s, b, ignore) => s.stalls.slice(b * BLOCK_SIZE, (b + 1) * BLOCK_SIZE)
  .filter((st, k) => st && b * BLOCK_SIZE + k !== ignore);

const cellsOf = ({ c, r, n }) => Array.from({ length: n * n }, (_, k) => key(c + (k % n), r + Math.floor(k / n)));
// Baris di depan muka bangunan: tempat antre, harus tetap kosong.
export const frontCells = ({ c, r, n, dir = 0 }) => Array.from({ length: n }, (_, k) => [[c + k, r + n], [c + n, r + k], [c + k, r - 1], [c - 1, r + k]][dir]);
const frontOf = area => frontCells(area).map(([c, r]) => key(c, r));

const gateCells = b => {
  const g = gatesAt(b);
  return [g.in - 1, g.in, g.out - 1, g.out].map(c => key(c, g.row));
};

// Jarak dari pintu masuk ke semua ubin kosong; -1 = tidak terjangkau. parent dipakai untuk menyusun jalur.
function flood(taken, start) {
  const parent = new Int16Array(BW * BH).fill(-1), queue = [start];
  parent[start] = start;
  for (let n = 0; n < queue.length; n++) {
    const at = queue[n], c = at % BW, r = Math.floor(at / BW);
    for (const [x, y] of [[c, r + 1], [c, r - 1], [c + 1, r], [c - 1, r]]) {
      const to = key(x, y);
      if (x < 0 || y < 0 || x >= BW || y >= BH || parent[to] !== -1 || taken.has(to)) continue;
      parent[to] = at;
      queue.push(to);
    }
  }
  return parent;
}

// Alasan tidak bisa menaruh bangunan di situ ('' = boleh). ignore = petak yang sedang dipindahkan.
export function placeBlock(s, b, type, c, r, ignore, dir = 0) {
  const n = sizeOfType(type), area = { c, r, n, dir };
  if (dir && !ROTATABLE.has(type)) return 'Bangunan ini belum bisa diputar';
  if (!Number.isInteger(c) || !Number.isInteger(r) || c < 0 || r < 0 || c + n > BW || r + n > BH || frontCells(area).some(([x, y]) => x < 0 || y < 0 || x >= BW || y >= BH)) return 'Keluar dari komplek (depan bangunan juga butuh ruang)';
  const others = stallsIn(s, b, ignore).map(areaOf);
  const taken = new Set(others.flatMap(cellsOf)), mine = cellsOf(area);
  if (mine.some(cell => taken.has(cell))) return 'Menimpa bangunan lain';
  const gates = gateCells(b);
  if (mine.some(cell => gates.includes(cell))) return 'Menutup pintu komplek';
  if (frontOf(area).some(cell => taken.has(cell)) || others.some(o => frontOf(o).some(cell => mine.includes(cell)))) return 'Bagian depan bangunan harus kosong';
  mine.forEach(cell => taken.add(cell));
  const reach = flood(taken, gates[0]);
  return [...gates, ...[area, ...others].flatMap(frontOf)].some(cell => reach[cell] === -1) ? 'Menutup jalan pengunjung' : '';
}

// Ubin yang dilewati dari pintu masuk (atau keluar) sampai ubin tujuan: [[c, r], ...].
export function pathTo(s, b, col, row, exit = false) {
  const g = gatesAt(b), start = key(exit ? g.out - 1 : g.in - 1, g.row), goal = key(col, row);
  return walkable(s, b, start, goal);
}

// Jalur di dalam komplek antara dua ubin kosong, untuk petugas yang tidak lewat pintu.
export const pathBetween = (s, b, from, to) => walkable(s, b, key(...from), key(...to));

function walkable(s, b, start, goal) {
  const parent = flood(new Set(stallsIn(s, b).map(areaOf).flatMap(cellsOf)), start);
  if (parent[goal] === -1) return [[start % BW, Math.floor(start / BW)], [goal % BW, Math.floor(goal / BW)]];
  const path = [];
  for (let at = goal; ; at = parent[at]) {
    path.unshift([at % BW, Math.floor(at / BW)]);
    if (at === start) return path;
  }
}

// Posisi untuk petak i: tata letak bawaan kalau masih muat, selain itu ubin kosong pertama.
export function spotFor(s, i, type) {
  const b = blockOf(i), preset = LAYOUT[i % BLOCK_SIZE];
  if (preset && sizeOfType(type) <= preset[2] && !placeBlock(s, b, type, preset[0], preset[1])) return { c: preset[0], r: preset[1] };
  for (let r = 0; r < BH; r++) for (let c = 0; c < BW; c++) if (!placeBlock(s, b, type, c, r)) return { c, r };
  return null;
}

// Nomor petak kosong di komplek itu, atau -1.
export function freeSlot(s, b) {
  for (let i = b * BLOCK_SIZE; i < (b + 1) * BLOCK_SIZE; i++) if (!s.stalls[i]) return i;
  return -1;
}
