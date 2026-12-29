// Satu perintah untuk pengembangan: Worker lokal (API + D1 lokal) dan Vite (muat ulang otomatis).
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';

fs.mkdirSync('dist', { recursive: true }); // wrangler menolak jalan tanpa folder aset
execSync('npm run db:local', { stdio: 'inherit' });
const children = [
  spawn('npx --yes wrangler@4 dev --port 8787', { stdio: 'inherit', shell: true }),
  spawn(process.execPath, ['node_modules/vite/bin/vite.js', ...process.argv.slice(2)], { stdio: 'inherit' }),
];
// Kalau salah satu berhenti, yang lain ikut dihentikan supaya tidak ada yang tertinggal memakai port.
children.forEach(child => child.on('exit', code => {
  children.forEach(other => other.kill());
  process.exit(code ?? 0);
}));
