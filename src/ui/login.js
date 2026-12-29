// Masuk dengan Google atau sebagai tamu sebelum permainan dimuat. Sesi disimpan server di cookie HttpOnly, bukan di browser.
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

const button = (box, text, onclick) => {
  const el = Object.assign(document.createElement('button'), { textContent: text, onclick });
  box.append(el);
  return el;
};

// Tombol Google di dalam dialog; enter(credential) yang gagal ditampilkan di teksnya.
async function googleButton(p, slot, clientId, enter) {
  slot.replaceChildren();
  try { await script(); } catch {
    return void button(slot, 'Tombol Google gagal dimuat. Coba lagi', () => googleButton(p, slot, clientId, enter));
  }
  window.google.accounts.id.initialize({
    client_id: clientId,
    callback: async ({ credential }) => {
      try { await enter(credential); } catch (e) {
        p.textContent = e.status === 409
          ? 'Akun Google itu sudah punya pasar sendiri, jadi pasar tamu ini tidak dipindahkan. Pakai akun lain, atau keluar dulu untuk membuka pasar akun itu.'
          : 'Gagal masuk. Coba lagi.';
      }
    },
  });
  window.google.accounts.id.renderButton(slot, { theme: 'filled_blue', size: 'large', locale: 'id' });
}

export async function signIn(force = false) {
  const { clientId, signedIn, guest } = await store.api('/config');
  if (signedIn) store.guest = guest;
  if (signedIn && !force) return;
  const { d, p, box } = gate('Lentera Malam', 'Masuk dengan Google supaya pasarmu bisa dilanjutkan di perangkat mana pun. Pasar tamu hanya bisa dibuka di browser ini, dan bisa dipindahkan ke akun Google nanti.');
  const slot = document.createElement('div');
  box.append(slot);
  await new Promise(done => {
    googleButton(p, slot, clientId, async credential => {
      await store.post('/login', { credential });
      store.guest = false;
      done();
    });
    // Sesi akun Google yang habis di tengah permainan tidak boleh berlanjut sebagai tamu: pasarnya jadi bercabang.
    if (force && !store.guest) return;
    const play = button(box, 'Main sebagai tamu', async () => {
      play.disabled = true;
      try {
        await store.post('/guest');
        store.guest = true;
        done();
      } catch (e) {
        play.disabled = false;
        p.textContent = e.status === 429 ? 'Terlalu banyak tamu baru dari jaringan ini. Coba lagi semenit lagi.' : 'Server tidak terjangkau. Coba lagi.';
      }
    });
  });
  d.remove();
}

// Tamu memindahkan pasarnya ke akun Google. before() dijalankan sebelum pindah. false = dibatalkan.
export async function linkGoogle(before) {
  const { clientId } = await store.api('/config');
  const { d, p, box } = gate('Simpan ke akun Google', 'Pasar tamu ini pindah ke akunmu dan bisa dilanjutkan di perangkat mana pun.');
  const slot = document.createElement('div');
  box.append(slot);
  const linked = await new Promise(done => {
    googleButton(p, slot, clientId, async credential => {
      await before();
      store.online = false; // tidak ada yang boleh terkirim atas nama tamu selama pindah
      try { await store.post('/login', { credential }); } catch (e) { store.online = true; throw e; }
      done(true);
    });
    button(box, 'Batal', () => done(false));
  });
  d.remove();
  return linked;
}
