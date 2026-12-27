import test from 'node:test';
import assert from 'node:assert';
import { BLOCK_SIZE, PLOTS, blockOf } from './src/rules/index.js';
import { BH, ROAD, gatesOf, plotRect, queueSpot, routesFor } from './src/game/routes.js';

test('rute masuk dan keluar lewat pintu, lurus, dan tidak menembus petak mana pun', () => {
  for (let plot = 0; plot < PLOTS; plot++) {
    const b = blockOf(plot), g = gatesOf(b);
    for (let slot = 0; slot <= 16; slot++) {
      const { enter, leave } = routesFor(plot, slot);
      assert.deepEqual(enter.at(-1), leave[0], 'keluar mulai dari tempat membeli');
      assert.deepEqual(enter.at(-1), queueSpot(plot, slot));
      assert.equal(enter[0][1], g.lane, 'datang dari jalan');
      assert.equal(leave.at(-1)[1], g.lane, 'pulang ke jalan');
      for (const path of [enter, leave]) {
        for (let k = 1; k < path.length; k++) {
          const [[x0, y0], [x1, y1]] = [path[k - 1], path[k]];
          assert(Math.abs(x0 - x1) < 1e-9 || Math.abs(y0 - y1) < 1e-9, `ruas miring di petak ${plot}`);
          for (let n = 0; n < BLOCK_SIZE; n++) {
            const a = plotRect(b * BLOCK_SIZE + n);
            const crosses = Math.max(x0, x1) > a.c && Math.min(x0, x1) < a.c + a.w && Math.max(y0, y1) > a.r && Math.min(y0, y1) < a.r + a.h;
            assert(!crosses, `rute petak ${plot} antrean ${slot} menembus petak ${b * BLOCK_SIZE + n}`);
          }
        }
      }
    }
  }
  assert(ROAD[0] > BH);
});
