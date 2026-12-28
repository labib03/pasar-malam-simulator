// Simpan halaman dan asetnya supaya game bisa dibuka tanpa internet. /api tidak pernah disimpan.
const CACHE = 'lentera-malam';

// Aset disimpan dulu, baru halamannya, supaya halaman tersimpan tidak pernah menunjuk berkas yang belum ada.
async function refresh() {
  const res = await fetch('./', { cache: 'no-store' });
  if (!res.ok) throw new Error(`halaman ${res.status}`);
  const html = await res.clone().text();
  const files = [...new Set([...html.matchAll(/(?:src|href)="(?:\.\/)?((?:assets\/|icon-|manifest)[^"]*)"/g)].map(m => new URL(m[1], self.registration.scope).href))];
  const cache = await caches.open(CACHE);
  const have = (await cache.keys()).map(r => r.url);
  await cache.addAll(files.filter(url => !have.includes(url)));
  await cache.put('./', res.clone());
  await Promise.all(have.filter(url => url.includes('/assets/') && !files.includes(url)).map(url => cache.delete(url)));
  return res;
}

self.addEventListener('install', e => e.waitUntil(refresh().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/api/')) return;
  // Halaman: ambil yang terbaru, pakai simpanan kalau jaringan mati. Aset bernama hash: simpanan dulu.
  if (e.request.mode === 'navigate') e.respondWith(refresh().catch(() => caches.match('./')));
  else e.respondWith(caches.match(e.request).then(hit => hit ?? fetch(e.request)));
});
