import test from 'node:test';
import assert from 'node:assert';
import { ambientAt } from './src/game/ambient.js';

test('siang tanpa pewarnaan, malam gelap dengan lampu penuh, senja bertahap', () => {
  assert.deepEqual(ambientAt(720), { rgb: [255, 255, 255], lit: 0 });
  assert.equal(ambientAt(1200).lit, 1);
  assert.equal(ambientAt(360).lit, 0, 'hari mulai jam 06.00 sudah terang');
  assert.ok(ambientAt(1200).rgb[2] > ambientAt(1200).rgb[0]);
  for (let t = 930; t < 1200; t += 10) assert.ok(ambientAt(t + 10).lit >= ambientAt(t).lit);
  assert.deepEqual(ambientAt(0), ambientAt(1440));
});
