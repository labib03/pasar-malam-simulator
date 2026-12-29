// Masuk dengan Google sebelum permainan dimuat. Sesi disimpan server di cookie HttpOnly, bukan di browser.
import { store } from '../store.js';

const GSI = 'https://accounts.google.com/gsi/client';

function gate(title, text) {
  const d = document.createElement('dialog');
  d.className = 'card login';
  d.oncancel = e => e.preventDefault();
  const h = document.createElement('h2'), p = document.createElement('p'), box = document.createElement('div');
  h.textContent = title;
  p.textContent = text;
  d.append(h, p, box);
  document.body.append(d);
  d.showModal();
  return { d, p, box };
}

// Menunggu pemain menekan "Coba lagi"; dipakai saat server tidak terjangkau.
export const retry = () => new Promise(done => {
  const { d, box } = gate('Tidak tersambung', 'Lentera Malam butuh internet untuk memuat permainanmu.');
  const button = Object.assign(document.createElement('button'), { className: 'primary', textContent: 'Coba lagi' });
  button.onclick = () => { d.remove(); done(); };
  box.append(button);
});

const script = () => new Promise((done, fail) => {
  if (window.google?.accounts) return done();
  const el = Object.assign(document.createElement('script'), { src: GSI, onload: done, onerror: () => { el.remove(); fail(new Error('Google tidak terjangkau')); } });
  document.head.append(el);
});

export async function signIn(force = false) {
  const { clientId, signedIn } = await store.api('/config');
  if (signedIn && !force) return;
  await script();
  const { d, p, box } = gate('Lentera Malam', 'Masuk dengan Google supaya pasarmu tersimpan dan bisa dilanjutkan di perangkat mana pun.');
  await new Promise(done => {
    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: async ({ credential }) => {
        try {
          await store.api('/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ credential }) });
          done();
        } catch { p.textContent = 'Gagal masuk. Coba lagi.'; }
      },
    });
    window.google.accounts.id.renderButton(box, { theme: 'filled_blue', size: 'large', locale: 'id' });
  });
  d.remove();
}
