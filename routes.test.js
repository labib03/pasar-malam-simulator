import test from 'node:test';
import assert from 'node:assert';
import * as r from './src/rules/index.js';
import { BH, ROAD, gatesOf, plotRect, pointAlong, queueSpot, routesFor } from './src/game/routes.js';

test('antrean berada di sisi muka lapak untuk keempat arah', () => {
  for (const dir of [0, 1, 2, 3]) {
    const s = r.newState();
    s.stalls[0] = { type: 'esteh', level: 1, price: 4000, c: 6, r: 4, ...(dir ? { dir } : {}) };
    const a = plotRect(0, s.stalls[0]);
    for (const slot of [0, 3, 7]) {
      const [c, row] = queueSpot(s, 0, slot);
      assert([row > a.r + a.h, c > a.c + a.w, row < a.r, c < a.c][dir], `arah ${dir}`);
      const { enter } = routesFor(s, 0, slot);
      for (let k = 1; k < enter.length; k++) assert(Math.abs(enter[k][0] - enter[k - 1][0]) < 1e-9 || Math.abs(enter[k][1] - enter[k - 1][1]) < 1e-9, 'ruas miring');
    }
  }
});

const rnd = (() => { let seed = 5; return n => (seed = (seed * 16807) % 2147483647) % n; })();

test('rute di komplek acak: lewat pintu, lurus, dan tidak menembus bangunan', () => {
  const types = ['esteh', 'nasgor', 'komidi', 'atm', 'gulali', 'bakso'];
  for (let round = 0; round < 60; round++) {
    const s = r.newState(), b = rnd(4);
    for (let tries = 0, k = 0; tries < 80 && k < r.BLOCK_SIZE; tries++) {
      const type = types[rnd(types.length)], c = rnd(r.BW), row = rnd(r.BH);
      if (!r.placeBlock(s, b, type, c, row)) s.stalls[b * r.BLOCK_SIZE + k++] = { type, c, r: row };
    }
    const built = s.stalls.map((st, i) => (st ? i : -1)).filter(i => i >= 0), g = gatesOf(b);
    for (const plot of built) {
      for (let slot = 0; slot <= 16; slot += 4) {
        const { enter, leave } = routesFor(s, plot, slot);
        assert.deepEqual(enter.at(-1), leave[0], 'keluar mulai dari tempat membeli');
        assert.deepEqual(enter.at(-1), queueSpot(s, plot, slot));
        assert.equal(enter[0][1], g.lane, 'datang dari jalan');
        assert.equal(leave.at(-1)[1], g.lane, 'pulang ke jalan');
        for (const path of [enter, leave]) for (let k = 1; k < path.length; k++) {
          const [[x0, y0], [x1, y1]] = [path[k - 1], path[k]];
          assert(Math.abs(x0 - x1) < 1e-9 || Math.abs(y0 - y1) < 1e-9, 'ruas miring');
          for (const other of built) {
            const a = plotRect(other, s.stalls[other]);
            assert(!(Math.max(x0, x1) > a.c && Math.min(x0, x1) < a.c + a.w && Math.max(y0, y1) > a.r && Math.min(y0, y1) < a.r + a.h),
              `rute ke ${plot} antrean ${slot} menembus ${other} (putaran ${round})`);
          }
        }
      }
    }
  }
  assert(ROAD[0] > BH);
});

test('titik di sepanjang jalur mengikuti panjangnya', () => {
  const line = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 30 }];
  assert.deepEqual(pointAlong(line, 0), { x: 0, y: 0 });
  assert.deepEqual(pointAlong(line, 0.5), { x: 10, y: 10 });
  assert.deepEqual(pointAlong(line, 2), { x: 10, y: 30 });
  assert.deepEqual(pointAlong([{ x: 3, y: 4 }], 0.5), { x: 3, y: 4 });
});

test('jalur antar bangunan dalam satu komplek tidak menembus bangunan', () => {
  const s = r.newState();
  s.stalls[0] = { type: 'sampah', c: 1, r: 1 };
  s.stalls[1] = { type: 'komidi', c: 5, r: 1 };
  s.stalls[2] = { type: 'esteh', c: 11, r: 1 };
  const path = r.pathBetween(s, 0, [2, 3], [12, 3]);
  assert.deepEqual([path[0], path.at(-1)], [[2, 3], [12, 3]]);
  path.forEach(([c, row], n) => {
    assert(!(c >= 5 && c < 9 && row >= 1 && row < 5), 'lewat di atas wahana');
    if (n) assert.equal(Math.abs(c - path[n - 1][0]) + Math.abs(row - path[n - 1][1]), 1);
  });
});
