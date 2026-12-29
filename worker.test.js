import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import * as rules from './src/rules/index.js';
import { KEEP_BACKUPS, createWorker, makeSession, readSession, verifyGoogle } from './worker/api.js';

// D1 ditiru dengan SQLite bawaan Node.
function fakeD1() {
  const db = new DatabaseSync(':memory:');
  db.exec(fs.readFileSync(new URL('./worker/schema.sql', import.meta.url), 'utf8'));
  const prepare = sql => ({
    bind(...args) {
      const named = Object.fromEntries(args.map((v, i) => [`?${i + 1}`, v]));
      const call = method => db.prepare(sql)[method](named);
      return { run: async () => ({ meta: { changes: Number(call('run').changes) } }), first: async () => call('get') ?? null, all: async () => ({ results: call('all') }) };
    },
  });
  return { prepare, batch: async list => { for (const s of list) await s.run(); } };
}

const SECRET = 'x'.repeat(32), CLIENT = 'tes.apps.googleusercontent.com';
const b64 = value => Buffer.from(typeof value === 'string' ? value : JSON.stringify(value)).toString('base64url');

async function google() {
  const { publicKey, privateKey } = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  const keys = [{ ...(await crypto.subtle.exportKey('jwk', publicKey)), kid: 'k1' }];
  const token = async claims => {
    const body = `${b64({ alg: 'RS256', kid: 'k1' })}.${b64({ iss: 'https://accounts.google.com', aud: CLIENT, exp: Date.now() / 1000 + 600, sub: '111', ...claims })}`;
    return `${body}.${Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey, Buffer.from(body))).toString('base64url')}`;
  };
  return { keys, token };
}

test('token Google dan sesi palsu ditolak', async () => {
  const { keys, token } = await google();
  assert.equal(await verifyGoogle(await token(), CLIENT, keys), '111');
  for (const bad of [await token({ aud: 'lain' }), await token({ exp: 1 }), await token({ iss: 'jahat' }), (await token()).slice(0, -4) + 'AAAA', 'x']) {
    assert.equal(await verifyGoogle(bad, CLIENT, keys), null);
  }
  const session = await makeSession('111', SECRET);
  assert.equal(await readSession(session, SECRET), '111');
  assert.equal(await readSession(session.replace('111', '222'), SECRET), null);
  assert.equal(await readSession(session, 'y'.repeat(32)), null);
  assert.equal(await readSession(session, SECRET, Date.now() + 31 * 864e5), null);
  assert.equal(await readSession(session.replace('111', 'tamu-1'), SECRET), null);
});

test('worker: simpanan per akun, menolak yang basi atau palsu', async () => {
  const { keys, token } = await google();
  const env = { DB: fakeD1(), SESSION_SECRET: SECRET, GOOGLE_CLIENT_ID: CLIENT };
  const worker = createWorker(async () => keys);
  const call = (path, { cookie, body, method = 'GET', type = 'application/json', base } = {}) => worker.fetch(new Request(`https://game.test/api${path}`, {
    method, body, headers: { ...(cookie && { cookie }), ...(body !== undefined && { 'Content-Type': type }), ...(base !== undefined && { 'X-Base': String(base) }) },
  }), env);
  const login = async sub => (await call('/login', { method: 'POST', body: JSON.stringify({ credential: await token({ sub }) }) })).headers.get('set-cookie');
  const set = await login('111');
  assert.match(set, /HttpOnly; Secure; SameSite=Lax/);
  const me = set.split(';')[0], other = (await login('222')).split(';')[0];
  const get = async (path, cookie = me) => (await call(path, { cookie })).json();
  const put = async (s, base, cookie = me) => (await call('/save', { cookie, method: 'PUT', body: JSON.stringify(s), base })).status;

  assert.equal((await call('/save')).status, 401);
  assert.deepEqual(await get('/config'), { clientId: CLIENT, signedIn: true, guest: false });
  assert.equal((await get('/save')).save, null);
  const s = Object.assign(rules.newState(), { run: 7, savedAt: 1000 });
  rules.build(s, 0, 'esteh');
  rules.finishWork(s);
  s.stock.teh = 5;
  s.time = rules.OPEN;
  rules.tick(s, 1000, () => 0);
  assert.equal(await put(s, 0), 200);
  assert.deepEqual((await get('/save')).save, s);
  assert.equal((await get('/save', other)).save, null, 'akun lain tidak melihatnya');
  assert.equal(await put({ ...s, savedAt: 1500 }, 0), 409, 'tab yang tidak tahu simpanan terbaru ditolak');
  const next = { ...s, day: 3, savedAt: 2000, history: [] };
  assert.equal(await put(next, 1000), 200);
  assert.equal((await get('/nights?run=7')).nights.length, 1);
  assert.deepEqual((await get('/backups')).backups.map(b => b.day), [3, 2]);
  assert.equal((await get('/backup?run=7&day=2')).save.savedAt, 1000);
  assert.equal((await call('/backup?run=7&day=2', { cookie: other })).status, 404);
  for (const bad of ['x', '{}', JSON.stringify({ ...next, money: -1 }), JSON.stringify({ ...next, stalls: [1] })]) {
    assert.equal((await call('/save', { cookie: me, method: 'PUT', body: bad })).status, 400, bad.slice(0, 40));
  }
  assert.equal((await call('/save', { cookie: me, method: 'PUT', body: '{}', type: 'text/plain' })).status, 415);
  for (let day = 4, base = 2000; day < 4 + KEEP_BACKUPS; day++, base++) assert.equal(await put({ ...next, day, savedAt: base + 1 }, base), 200);
  assert.equal((await get('/backups')).backups.length, KEEP_BACKUPS);
  assert.equal((await worker.fetch(new Request('https://game.test/api/config'), { ...env, SESSION_SECRET: 'pendek' })).status, 500);
});

test('tamu: main tanpa akun, lalu pindah ke akun Google tanpa menimpa', async () => {
  const { keys, token } = await google();
  let allowed = true;
  const env = { DB: fakeD1(), SESSION_SECRET: SECRET, GOOGLE_CLIENT_ID: CLIENT, GUEST_LIMIT: { limit: async () => ({ success: allowed }) } };
  const worker = createWorker(async () => keys);
  const call = (path, cookie, method = 'GET', body = method === 'GET' ? undefined : '{}', base = 0) => worker.fetch(new Request(`https://game.test/api${path}`, {
    method, body, headers: { ...(cookie && { cookie }), 'Content-Type': 'application/json', 'X-Base': String(base) },
  }), env);
  const cookieOf = res => res.headers.get('set-cookie')?.split(';')[0];
  const login = async (sub, cookie) => call('/login', cookie, 'POST', JSON.stringify({ credential: await token({ sub }) }));
  const latest = async cookie => (await (await call('/save', cookie)).json()).save;
  const s = Object.assign(rules.newState(), { run: 7, savedAt: 1000, history: [] });
  const save = async (cookie, extra = {}, base = 0) => assert.equal((await call('/save', cookie, 'PUT', JSON.stringify({ ...s, ...extra }), base)).status, 200);

  const a = cookieOf(await call('/guest', '', 'POST')), b = cookieOf(await call('/guest', '', 'POST'));
  assert.notEqual(a.split('.')[0], b.split('.')[0]);
  const config = await call('/config', a);
  assert.deepEqual(await config.json(), { clientId: CLIENT, signedIn: true, guest: true });
  assert.match(config.headers.get('set-cookie'), /Max-Age=31536000; HttpOnly/, 'diperpanjang tiap dibuka');
  assert.equal(cookieOf(await call('/guest', a, 'POST')), undefined, 'sesi yang ada tidak ditimpa');

  await save(a);
  await save(a, { day: 2, savedAt: 2000 }, 1000);
  assert.equal(await latest(b), null, 'tamu lain tidak melihatnya');
  const mine = cookieOf(await login('111', a));
  assert.equal((await latest(mine)).savedAt, 2000);
  assert.equal((await (await call('/backups', mine)).json()).backups.length, 2, 'cadangan ikut pindah');
  assert.equal(await latest(a), null);
  assert.equal((await (await call('/config', mine)).json()).guest, false);

  await save(b, { run: 8, savedAt: 3000 });
  const refused = await login('111', b);
  assert.equal(refused.status, 409);
  assert.equal(cookieOf(refused), undefined);
  assert.equal((await latest(mine)).run, 7, 'pasar akun tidak ditimpa');
  assert.equal((await latest(b)).run, 8, 'pasar tamu tetap ada');
  const empty = cookieOf(await call('/guest', '', 'POST'));
  assert.equal((await latest(cookieOf(await login('111', empty)))).run, 7, 'tamu tanpa pasar langsung masuk');
  allowed = false;
  assert.equal((await call('/guest', '', 'POST')).status, 429);
});
