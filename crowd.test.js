import test from 'node:test';
import assert from 'node:assert';
import { GAP, REACH, blocked, keepRight, nudge } from './src/game/crowd.js';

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
