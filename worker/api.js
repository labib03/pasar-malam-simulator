// API Cloudflare: login Google atau tamu, dan simpanan per akun di D1. Game statisnya disajikan Cloudflare dari dist/.
import * as rules from '../src/rules/index.js';

const MAX_BODY = 2 * 1024 * 1024;
export const KEEP_BACKUPS = 15, SESSION_DAYS = 30;
// Cookie adalah satu-satunya kunci pasar tamu, jadi berlaku lama dan diperpanjang tiap game dibuka.
const GUEST = 'tamu-', GUEST_DAYS = 365;
const CERTS = 'https://www.googleapis.com/oauth2/v3/certs';

const b64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = text => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const utf8 = text => new TextEncoder().encode(text);

const hmacKey = secret => crypto.subtle.importKey('raw', utf8(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);

// Sesi = pemilik (sub Google, atau tamu-<uuid>) + kedaluwarsa, ditandatangani. Email dan nama tidak disimpan.
export async function makeSession(sub, secret, days = SESSION_DAYS) {
  const body = `${sub}.${Date.now() + days * 864e5}`;
  return `${body}.${b64(await crypto.subtle.sign('HMAC', await hmacKey(secret), utf8(body)))}`;
}

export async function readSession(token, secret, now = Date.now()) {
  const [sub, until, sig] = (token ?? '').split('.');
  if (!sig || !(Number(until) > now)) return null;
  try {
    return (await crypto.subtle.verify('HMAC', await hmacKey(secret), unb64(sig), utf8(`${sub}.${until}`))) ? sub : null;
  } catch { return null; }
}

// Mengembalikan sub akun Google, atau null kalau token palsu, basi, atau untuk aplikasi lain.
export async function verifyGoogle(token, clientId, keys, now = Date.now()) {
  try {
    const [head, body, sig] = token.split('.');
    const read = part => JSON.parse(new TextDecoder().decode(unb64(part)));
    const { kid, alg } = read(head), claims = read(body);
    const jwk = keys.find(k => k.kid === kid);
    if (alg !== 'RS256' || !jwk) return null;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, unb64(sig), utf8(`${head}.${body}`)))) return null;
    const ok = ['accounts.google.com', 'https://accounts.google.com'].includes(claims.iss) && claims.aud === clientId && claims.exp * 1000 > now;
    return ok && /^\d{1,64}$/.test(claims.sub) ? claims.sub : null;
  } catch { return null; }
}

// Aturan game yang sama dipakai untuk memeriksa save sebelum disimpan.
export function validate(text) {
  let data;
  try { data = JSON.parse(text); } catch { return null; }
  if (!data || typeof data !== 'object' || data.v !== 2 || !Array.isArray(data.stalls)) return null;
  const clean = rules.load(data);
  const same = ['day', 'money', 'run', 'savedAt'].every(k => clean[k] === data[k]);
  return same && clean.run > 0 && clean.savedAt > 0 ? clean : null;
}

async function store(db, owner, s, base) {
  const json = JSON.stringify(s); // sekali saja: CPU paket gratis hanya 10 ms per permintaan
  // Satu pernyataan, jadi dua perangkat tidak bisa saling menyalip: ditolak kalau ada simpanan yang belum dilihat pengirim.
  const { meta } = await db.prepare(`INSERT INTO saves (owner, run, day, saved_at, data) SELECT ?1, ?2, ?3, ?4, ?5
      WHERE NOT EXISTS (SELECT 1 FROM saves WHERE owner = ?1 AND saved_at > ?6)
      ON CONFLICT (owner, run, day) DO UPDATE SET saved_at = excluded.saved_at, data = excluded.data`)
    .bind(owner, s.run, s.day, s.savedAt, json, base).run();
  if (!meta.changes) return false;
  await db.batch([
    db.prepare('DELETE FROM saves WHERE owner = ?1 AND rowid NOT IN (SELECT rowid FROM saves WHERE owner = ?1 ORDER BY saved_at DESC LIMIT ?2)')
      .bind(owner, KEEP_BACKUPS),
    // Catatan malam tidak pernah dihapus, walau save hanya menyimpan 90 terakhir.
    db.prepare(`INSERT OR IGNORE INTO nights (owner, run, day, data)
        SELECT ?1, ?2, json_extract(value, '$.day'), value FROM json_each(?3, '$.history')`).bind(owner, s.run, json),
  ]);
  return true;
}

const reply = (status, body, headers = {}) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers },
});

const cookie = (value, maxAge) => ({ 'Set-Cookie': `lm=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax` });

const guestCookie = async (owner, env) => cookie(await makeSession(owner, env.SESSION_SECRET, GUEST_DAYS), GUEST_DAYS * 86400);

async function api(request, env, getKeys) {
  const url = new URL(request.url), route = `${request.method} ${url.pathname}`, db = env.DB;
  const owner = await readSession(/(?:^|;\s*)lm=([^;]+)/.exec(request.headers.get('cookie') ?? '')?.[1], env.SESSION_SECRET);
  const guest = !!owner?.startsWith(GUEST);
  if (route === 'GET /api/config') return reply(200, { clientId: env.GOOGLE_CLIENT_ID, signedIn: !!owner, guest }, guest ? await guestCookie(owner, env) : {});
  let body = '';
  if (request.method !== 'GET') {
    // Wajib JSON: halaman asing tidak bisa mengirimnya tanpa preflight, dan CORS tidak dibuka.
    if (!request.headers.get('content-type')?.startsWith('application/json')) return reply(415, {});
    body = await request.text();
    if (body.length > MAX_BODY) return reply(413, {});
  }
  if (route === 'POST /api/login') {
    let credential;
    try { ({ credential } = JSON.parse(body)); } catch {}
    const sub = credential && await verifyGoogle(credential, env.GOOGLE_CLIENT_ID, await getKeys());
    if (!sub) return reply(401, {});
    if (guest) {
      // Pasar tamu pindah ke akun Google-nya; pasar yang sudah ada di akun itu tidak pernah ditimpa.
      const has = who => db.prepare('SELECT 1 FROM saves WHERE owner = ?1 LIMIT 1').bind(who).first();
      if (await has(owner)) {
        if (await has(sub)) return reply(409, { error: 'akun sudah punya simpanan' });
        await db.batch(['saves', 'nights'].map(table => db.prepare(`UPDATE ${table} SET owner = ?2 WHERE owner = ?1`).bind(owner, sub)));
      }
    }
    return reply(200, { ok: true }, cookie(await makeSession(sub, env.SESSION_SECRET), SESSION_DAYS * 86400));
  }
  if (route === 'POST /api/guest') {
    if (owner) return reply(200, { ok: true }); // sesi yang ada tidak ditimpa
    if (!(await env.GUEST_LIMIT.limit({ key: request.headers.get('cf-connecting-ip') ?? '' })).success) return reply(429, {});
    return reply(200, { ok: true }, await guestCookie(GUEST + crypto.randomUUID(), env));
  }
  if (route === 'POST /api/logout') return reply(200, { ok: true }, cookie('', 0));
  if (!owner) return reply(401, {});

  if (route === 'PUT /api/save') {
    const clean = validate(body);
    if (!clean) return reply(400, { error: 'save tidak valid' });
    return (await store(db, owner, clean, Number(request.headers.get('x-base')) || 0)) ? reply(200, { ok: true }) : reply(409, { error: 'ada simpanan yang lebih baru' });
  }
  const one = async (sql, ...args) => { const row = await db.prepare(sql).bind(owner, ...args).first(); return row ? JSON.parse(row.data) : null; };
  const all = async (sql, ...args) => (await db.prepare(sql).bind(owner, ...args).all()).results;
  const run = url.searchParams.get('run'), day = url.searchParams.get('day');
  const digits = v => /^\d{1,15}$/.test(v ?? '');
  if (route === 'GET /api/save') return reply(200, { save: await one('SELECT data FROM saves WHERE owner = ?1 ORDER BY saved_at DESC LIMIT 1') });
  if (route === 'GET /api/backups') {
    return reply(200, { backups: await all(`SELECT run, day, json_extract(data, '$.city') AS city, json_extract(data, '$.money') AS money, saved_at AS savedAt
      FROM saves WHERE owner = ?1 ORDER BY saved_at DESC LIMIT ${KEEP_BACKUPS}`) });
  }
  if (route === 'GET /api/backup' && digits(run) && digits(day)) {
    const save = await one('SELECT data FROM saves WHERE owner = ?1 AND run = ?2 AND day = ?3', Number(run), Number(day));
    return save ? reply(200, { save }) : reply(404, {});
  }
  if (route === 'GET /api/nights' && digits(run)) {
    return reply(200, { nights: (await all('SELECT data FROM nights WHERE owner = ?1 AND run = ?2 ORDER BY day', Number(run))).map(r => JSON.parse(r.data)) });
  }
  return reply(404, {});
}

const googleKeys = async () => (await (await fetch(CERTS, { cf: { cacheTtl: 3600, cacheEverything: true } })).json()).keys;

export function createWorker(getKeys = googleKeys) {
  return {
    async fetch(request, env) {
      if (!new URL(request.url).pathname.startsWith('/api/')) return new Response('Tidak ditemukan', { status: 404 });
      // Tanpa rahasia sesi, siapa pun bisa memalsukan cookie: lebih baik mati.
      if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) return reply(500, { error: 'SESSION_SECRET belum diatur' });
      try {
        return await api(request, env, getKeys);
      } catch (e) {
        console.error(e.message);
        return reply(500, {});
      }
    },
  };
}


