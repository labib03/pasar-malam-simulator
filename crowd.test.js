import test from 'node:test';
import assert from 'node:assert';
import { GAP, REACH, blocked, keepRight, mustWait, nudge } from './src/game/crowd.js';
import { ROAD } from './src/game/routes.js';

const at = (id, x, y, hx = 1, hy = 0, moving = true) => ({ id, x, y, hx, hy, moving });

test('menahan langkah hanya di belakang pejalan searah', () => {
  const me = at(2, 0, 0);
  assert(blocked(me, [at(1, GAP - 2, 0)]));
  assert(!blocked(me, [at(1, -8, 0)]), 'di belakang');
  assert(!blocked(me, [at(1, GAP + 5, 0)]), 'masih jauh');
  assert(!blocked(me, [at(1, 8, 0, 1, 0, false)]), 'yang berdiri dilewati');
  assert(!blocked(me, [at(1, 8, 0, -1, 0)]), 'berhadapan dilewati');
  assert(blocked(me, [at(1, 1, 0)]) && !blocked(at(1, 1, 0), [me]), 'menumpuk: hanya satu yang menunggu');
});

test('menghindar menjauh dari orang dekat, tidak lebih dari jangkauan', () => {
  const [x, y] = nudge(at(1, 0, 0), [at(2, 5, 0)]);
  assert(x < 0 && y === 0);
  const [sx, sy] = nudge(at(1, 0, 0), [at(2, 0, 0)]);
  assert(Math.hypot(sx, sy * 2) > 1, 'tepat menumpuk tetap berpisah');
  const many = nudge(at(1, 0, 0), [at(2, 2, 0), at(3, 3, 0), at(4, 4, 0)]);
  assert(Math.hypot(many[0], many[1] * 2) <= REACH + 1e-9);
  assert.deepEqual(nudge(at(1, 0, 0), [at(2, 40, 0)]), [0, 0]);
});

test('titik belok digeser ke kanan, ujung tetap', () => {
  const [start, mid, end] = keepRight([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 200, y: 0 }]);
  assert.deepEqual([start, end], [{ x: 0, y: 0 }, { x: 200, y: 0 }]);
  assert(mid.y > 0, 'menghadap timur, kanannya ke bawah');
});

test('menyeberang hanya saat tidak ada kendaraan yang akan melintas', () => {
  const [north, south] = ROAD, V = 0.0047; // laju motor di peta, ubin per ms
  const down = { c: 10, r: north - 0.3, dr: 1, pace: 1 }, up = { c: 10, r: south + 1.3, dr: -1, pace: 1 };
  const car = (c, row, v) => [{ c, r: row + 0.5, v }];
  for (const me of [down, up]) for (const row of ROAD) {
    assert(mustWait(me, car(6, row, V)) && mustWait(me, car(14, row, -V)), 'mendekat');
    assert(mustWait(me, car(10, row, 0)), 'berhenti tepat di depannya');
    assert(!mustWait(me, car(12, row, V)) && !mustWait(me, car(8, row, -V)), 'sudah lewat');
    assert(!mustWait(me, car(-8, row, V)), 'masih jauh');
  }
  assert(!mustWait(down, []) && !mustWait(down, car(10, south + 4, 0)), 'kendaraan di parkiran');
  assert(!mustWait({ ...down, dr: 0 }, car(9, north, V)), 'menyusuri trotoar');
  assert(!mustWait({ ...down, r: north - 2 }, car(9, north, V)), 'belum di tepi');
  assert(!mustWait({ ...down, r: south + 1.3 }, car(9, south, V)), 'sudah di seberang');
  const middle = { ...up, r: south + 0.3, lane: true };
  assert(mustWait(middle, car(9, north, V)) && !mustWait(middle, car(9, south, V)), 'di tengah: hanya lajur sisanya');
  assert(!mustWait({ ...middle, lane: false }, car(9, north, V)), 'yang berangkat dari trotoar tidak berhenti di tengah');
  assert(mustWait({ ...down, r: north - 1, reach: 1.2 }, car(9, north, V)), 'langkah besar tidak melompati tepi');
});
