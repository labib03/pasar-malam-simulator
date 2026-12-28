// Server lokal: menyajikan game dan menyimpan progres ke PostgreSQL. Jalankan: npm start
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import * as rules from './src/rules/index.js';

const { Pool, Client } = pg;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(ROOT, 'dist');

try { process.loadEnvFile(path.join(ROOT, '.env')); } catch (e) { if (e.code !== 'ENOENT') throw e; }

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const MAX_BODY = 2 * 1024 * 1024;

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS saves (run bigint, day int, saved_at bigint NOT NULL, data jsonb NOT NULL, PRIMARY KEY (run, day));
  CREATE TABLE IF NOT EXISTS nights (run bigint, day int, data jsonb NOT NULL, PRIMARY KEY (run, day));
`;

// Membuat database dan tabel kalau belum ada.
async function connect() {
  const database = process.env.PGDATABASE || 'lentera_malam';
  const probe = new Client({ database });
  try {
    await probe.connect();
  } catch (e) {
    if (e.code !== '3D000') throw e;
    const admin = new Client({ database: 'postgres' });
    await admin.connect();
    await admin.query(`CREATE DATABASE "${database.replaceAll('"', '""')}"`);
    await admin.end();
  }
  await probe.end().catch(() => {});
  const pool = new Pool({ database });
  pool.on('error', e => console.error('Koneksi database putus:', e.message));
  await pool.query(SCHEMA);
  return pool;
}

// Aturan game yang sama dipakai untuk memeriksa save sebelum disimpan.
function validate(data) {
  if (!data || typeof data !== 'object' || data.v !== 2 || !Array.isArray(data.stalls)) return null;
  const clean = rules.load(JSON.stringify(data));
  const same = ['day', 'money', 'run', 'savedAt'].every(k => clean[k] === data[k]);
  return same && clean.run > 0 && clean.savedAt > 0 ? clean : null;
}

async function store(pool, s, base) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('LOCK TABLE saves IN SHARE ROW EXCLUSIVE MODE'); // dua tab tidak boleh saling menyalip
    const { rows } = await client.query('SELECT max(saved_at) AS latest FROM saves');
    const latest = Number(rows[0].latest ?? 0);
    if (latest >= s.savedAt || latest > base) {
      await client.query('ROLLBACK');
      return false;
    }
    await client.query(`INSERT INTO saves VALUES ($1, $2, $3, $4)
      ON CONFLICT (run, day) DO UPDATE SET saved_at = EXCLUDED.saved_at, data = EXCLUDED.data`, [s.run, s.day, s.savedAt, s]);
    // Catatan malam tidak pernah dihapus, walau save hanya menyimpan 90 terakhir.
    for (const night of s.history) {
      await client.query('INSERT INTO nights VALUES ($1, $2, $3) ON CONFLICT (run, day) DO UPDATE SET data = EXCLUDED.data', [s.run, night.day, night]);
    }
    await client.query('COMMIT');
    return true;
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

const readBody = req => new Promise((resolve, reject) => {
  let size = 0;
  const chunks = [];
  req.on('data', chunk => {
    size += chunk.length;
    if (size > MAX_BODY) return reject(Object.assign(new Error('terlalu besar'), { status: 413 }));
    chunks.push(chunk);
  });
  req.on('end', () => resolve(Buffer.concat(chunks).toString()));
  req.on('error', reject);
});

async function api(pool, req, url) {
  if (req.method === 'PUT' && url.pathname === '/api/save') {
    // Wajib JSON: halaman asing tidak bisa mengirimnya tanpa preflight, dan CORS tidak dibuka.
    if (!req.headers['content-type']?.startsWith('application/json')) return [415, {}];
    let data = null;
    try { data = JSON.parse(await readBody(req)); } catch (e) { if (e.status) throw e; }
    const clean = validate(data);
    if (!clean) return [400, { error: 'save tidak valid' }];
    return (await store(pool, clean, Number(req.headers['x-base']) || 0)) ? [200, { ok: true }] : [409, { error: 'ada simpanan yang lebih baru' }];
  }
  if (req.method !== 'GET') return [405, {}];
  if (url.pathname === '/api/save') {
    const { rows } = await pool.query('SELECT data FROM saves ORDER BY saved_at DESC LIMIT 1');
    return [200, { save: rows[0]?.data ?? null }];
  }
  if (url.pathname === '/api/backups') {
    const { rows } = await pool.query(`SELECT run::text, day, (data->>'city')::int AS city, (data->>'money')::float AS money, saved_at::float AS "savedAt"
      FROM saves ORDER BY saved_at DESC LIMIT 15`);
    return [200, { backups: rows }];
  }
  const run = url.searchParams.get('run'), day = url.searchParams.get('day');
  const digits = v => /^\d{1,15}$/.test(v ?? '');
  if (url.pathname === '/api/backup' && digits(run) && digits(day)) {
    const { rows } = await pool.query('SELECT data FROM saves WHERE run = $1 AND day = $2', [run, day]);
    return rows[0] ? [200, { save: rows[0].data }] : [404, {}];
  }
  if (url.pathname === '/api/nights' && digits(run)) {
    const { rows } = await pool.query('SELECT data FROM nights WHERE run = $1 ORDER BY day', [run]);
    return [200, { nights: rows.map(r => r.data) }];
  }
  return [404, {}];
}

function createServer(pool) {
  return http.createServer(async (req, res) => {
    const send = (status, body, type = 'application/json') => {
      res.writeHead(status, { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      res.end(body);
    };
    try {
      // Menolak nama host lain, supaya situs luar tidak bisa menjangkau server lewat DNS rebinding.
      if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host ?? '')) return send(403, '{}');
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname === '/favicon.ico') return send(204, '');
      if (url.pathname.startsWith('/api/')) {
        const [status, body] = await api(pool, req, url);
        return send(status, JSON.stringify(body));
      }
      // Hanya hasil build di dist/ yang disajikan; nama file dibatasi supaya tidak bisa keluar folder.
      const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
      if (!/^(index\.html|sw\.js|manifest\.webmanifest|icon-\d+\.png|assets\/[\w-]+\.(js|css))$/.test(file)) return send(404, 'Tidak ditemukan', 'text/plain');
      const body = await fs.promises.readFile(path.join(DIST, file)).catch(() => null);
      if (!body) return send(404, 'Belum di-build: jalankan npm run build', 'text/plain');
      send(200, body, TYPES[path.extname(file)]);
    } catch (e) {
      console.error(e.message);
      if (!res.headersSent) send(e.status ?? 500, '{}');
    }
  });
}

export { connect, createServer, validate };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000;
  connect().then(pool => createServer(pool).listen(port, '127.0.0.1', () => console.log(`Lentera Malam: http://localhost:${port}`)))
    .catch(e => {
      console.error(`Tidak bisa tersambung ke PostgreSQL: ${e.message}\nPeriksa file .env (contoh ada di .env.example).`);
      process.exit(1);
    });
}
