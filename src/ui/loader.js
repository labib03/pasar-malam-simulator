// Layar muat: markup dan geraknya ada di index.html supaya tampil sebelum skrip selesai dibaca.
// Berkas ini hanya mengisi bilah kemajuan lalu membuka tirai.
const MIN_MS = 1400; // supaya tidak sekadar berkedip di perangkat cepat
const TEXT = [[0.3, 'Menyiapkan lapak…'], [0.6, 'Memanggil para penjual…'], [0.9, 'Menyalakan lampion…'], [1, 'Pasar siap!']];

// revealed = tirai mulai terbuka (kamera mulai mendekat); opened = tirai sudah hilang (boleh ada dialog).
let shown, gone;
export const revealed = new Promise(done => { shown = done; });
export const opened = new Promise(done => { gone = done; });

export function progress(value) {
  const root = document.getElementById('loader');
  if (!root) return;
  root.querySelector('.ld-bar i').style.transform = `scaleX(${value})`;
  root.querySelector('.ld-bar').setAttribute('aria-valuenow', Math.round(value * 100));
  root.querySelector('.ld-text').textContent = TEXT.find(([until]) => value <= until)[1];
}

// Dipanggil setelah peta selesai dibuat; menunggu dua frame supaya teksturnya benar-benar tergambar.
export function reveal() {
  const root = document.getElementById('loader');
  if (!root || root.dataset.leaving) return;
  root.dataset.leaving = '1';
  progress(1);
  setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(() => {
    root.classList.add('out');
    document.body.classList.add('entering');
    shown();
    setTimeout(() => {
      root.remove();
      document.body.classList.remove('entering');
      gone();
    }, 900);
  })), Math.max(0, MIN_MS - performance.now()));
}
