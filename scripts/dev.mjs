// Satu perintah untuk pengembangan: server API (mulai ulang sendiri) dan Vite (muat ulang otomatis).
import { spawn } from 'node:child_process';

const run = args => spawn(process.execPath, args, { stdio: 'inherit' });
const children = [run(['--watch', 'server.js']), run(['node_modules/vite/bin/vite.js', ...process.argv.slice(2)])];
// Kalau salah satu berhenti, yang lain ikut dihentikan supaya tidak ada yang tertinggal memakai port.
children.forEach(child => child.on('exit', code => {
  children.forEach(other => other.kill());
  process.exit(code ?? 0);
}));
