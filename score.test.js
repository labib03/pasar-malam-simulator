import test from 'node:test';
import assert from 'node:assert';
import { MOODS, moodOf, noteAt, stepsOf } from './src/score.js';
import { INCIDENTS } from './src/rules/index.js';

test('lagu latar: tiap suasana terisi penuh, berulang, dan siang tanpa bas', () => {
  for (const mood of Object.keys(MOODS)) {
    for (let step = 0; step < stepsOf(mood); step++) {
      const { melody, bass, pluck } = noteAt(step, mood);
      assert.ok([melody, bass, pluck].every(Number.isFinite), `${mood} ${step}`);
      if (mood === 'day') assert.equal(bass, 0);
    }
    assert.deepEqual(noteAt(stepsOf(mood), mood), noteAt(0, mood));
  }
  assert.ok(noteAt(0, 'night').bass > 0);
});

test('setiap kejadian punya suasana musik, dan jenisnya berbeda-beda', () => {
  const moods = Object.entries(INCIDENTS).map(([type, x]) => moodOf(type, x.chance));
  assert.ok(moods.every(mood => MOODS[mood]));
  assert.deepEqual([...new Set(moods)].sort(), ['bahaya', 'cemas', 'cuaca', 'ramai']);
  assert.equal(moodOf('copet'), 'bahaya');
});
