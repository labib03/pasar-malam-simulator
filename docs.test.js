import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';

const map = fs.readFileSync('docs/fitur.md', 'utf8');

test('setiap modul tercatat di peta fitur', () => {
  const missing = ['src/rules', 'src/game', 'src/ui', 'src/ui/views', 'src/ui/games', 'src']
    .flatMap(dir => fs.readdirSync(dir).filter(f => f.endsWith('.js')).map(f => `${dir}/${f}`))
    .filter(path => !map.includes(path.split('/').at(-1)));
  assert.deepEqual(missing, []);
});

test('jalur di peta fitur masih ada', () => {
  const gone = [...map.matchAll(/`(src\/[\w\-/.]+\.(?:js|css))`/g)].map(m => m[1]).filter(path => !fs.existsSync(path));
  assert.deepEqual(gone, []);
});
