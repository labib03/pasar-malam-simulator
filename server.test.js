// Hanya jalan kalau PGTEST=1: menulis ke database PGDATABASE, jadi pakai database kosong khusus tes.
import test from 'node:test';
import assert from 'node:assert';
import http from 'node:http';
import * as rules from './src/rules/index.js';

test('server menyimpan, menolak yang basi atau palsu, dan tidak membocorkan file', { skip: process.env.PGTEST !== '1' && 'set PGTEST=1' }, async () => {
  const { connect, createServer } = await import('./server.js');
  const pool = await connect();
  await pool.query('TRUNCATE saves, nights');
  const server = createServer(pool);
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${server.address().port}`;
  const put = (body, type = 'application/json', known = 1e15) => fetch(base + '/api/save', { method: 'PUT', headers: { 'Content-Type': type, 'X-Base': String(known) }, body });
  const get = async url => (await fetch(base + url)).json();
  try {
    assert.equal((await get('/api/save')).save, null);
    const s = Object.assign(rules.newState(), { run: 7, savedAt: 1000 });
    rules.build(s, 0, 'esteh');
    rules.finishWork(s);
    s.stock.teh = 5;
    s.time = rules.OPEN;
    rules.tick(s, 1000, () => 0);
    assert.equal((await put(JSON.stringify(s))).status, 200);
    assert.deepEqual((await get('/api/save')).save, s);
    assert.equal((await put(JSON.stringify(s))).status, 409, 'simpanan basi ditolak');
    assert.equal((await put(JSON.stringify({ ...s, savedAt: 1500 }), undefined, 0)).status, 409, 'tab yang tidak tahu simpanan terbaru ditolak');
    // Riwayat di save dipangkas, catatan di database tetap ada.
    const next = { ...s, day: 3, savedAt: 2000, history: [] };
    assert.equal((await put(JSON.stringify(next))).status, 200);
    assert.equal((await get('/api/nights?run=7')).nights.length, 1);
    assert.deepEqual((await get('/api/backups')).backups.map(b => b.day), [3, 2]);
    assert.equal((await get('/api/backup?run=7&day=2')).save.savedAt, 1000);
    for (const bad of ['x', '{}', JSON.stringify({ ...next, savedAt: 3000, money: -1 }), JSON.stringify({ ...next, savedAt: 3000, stalls: [1] })]) {
      assert.equal((await put(bad)).status, 400, bad.slice(0, 40));
    }
    assert.equal((await put(JSON.stringify(next), 'text/plain')).status, 415);
    assert.equal((await put('x'.repeat(3e6)).then(r => r.status, () => 413)), 413);
    for (const url of ['/.env', '/server.js', '/..%2f.env', '/.git/config', '/assets/..%2f..%2f.env', '/src/main.js']) assert.equal((await fetch(base + url)).status, 404, url);
    assert.equal((await fetch(base + '/api/backup?run=7;drop&day=2')).status, 404);
    const foreign = await new Promise(done => http.get({ port: server.address().port, path: '/api/save', headers: { host: 'jahat.example' } }, r => done(r.statusCode)));
    assert.equal(foreign, 403);
  } finally {
    server.closeAllConnections();
    server.close();
    await pool.end();
  }
});
