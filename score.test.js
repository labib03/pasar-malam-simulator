import test from 'node:test';
import assert from 'node:assert';
import { STEPS, noteAt } from './src/score.js';

test('lagu latar: setiap langkah terisi, berulang, dan bas hanya saat pasar buka', () => {
  for (const night of [false, true]) {
    for (let step = 0; step < STEPS; step++) {
      const { melody, bass } = noteAt(step, night);
      assert.ok(Number.isFinite(melody) && Number.isFinite(bass), `langkah ${step}`);
      if (!night) assert.equal(bass, 0);
    }
    assert.deepEqual(noteAt(STEPS, night), noteAt(0, night));
  }
  assert.ok(noteAt(0, true).bass > 0);
});
