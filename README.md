# Lentera Malam

## Menjalankan di komputer

Progres disimpan online per akun Google atau per tamu (Cloudflare Worker + D1). Game tidak bisa dimainkan tanpa internet.

1. Di Google Cloud Console buat **OAuth client ID** jenis *Web application*, dengan *Authorized JavaScript origins* `http://localhost`, `http://localhost:5173`, `http://localhost:8787`.
2. Isi `GOOGLE_CLIENT_ID` di `wrangler.jsonc`.
3. Salin `.dev.vars.example` menjadi `.dev.vars` dan isi `SESSION_SECRET` (minimal 32 karakter acak).
4. `npm install`, lalu `npm run dev` dan buka <http://localhost:5173>. Database lokal terpisah dari yang online.

## Deploy

1. `npx wrangler@4 login`
2. `npx wrangler@4 d1 create lentera-malam`, salin `database_id` ke `wrangler.jsonc`.
3. `npx wrangler@4 secret put SESSION_SECRET` (nilai acak yang lain dari lokal).
4. `npm run deploy`, lalu tambahkan alamat `https://….workers.dev` ke *Authorized JavaScript origins*.

## Memindahkan permainan lama

Di versi lama (commit `7bd8b98`): **Kelola → Unduh cadangan**. Di versi online: masuk, lalu **Kelola → Muat dari file**.
Simpanan yang masih ada di browser pada alamat yang sama dipindahkan otomatis saat pertama masuk, kalau akunnya belum punya simpanan.

- Tamu: kuncinya cookie di browser itu (365 hari, diperpanjang tiap game dibuka). Data browser dihapus berarti pasarnya tidak bisa dibuka lagi. **Kelola → Simpan ke akun Google** memindahkannya ke akun yang belum punya pasar.
- Cadangan: 15 hari game terakhir (Kelola → Cadangan harian). Riwayat penjualan: 10 malam terakhir, di dalam simpanan.
- Pemain masih bisa mengubah simpanannya sendiri; server hanya memeriksa bentuknya.

## Progres saat game ditutup

Dihitung saat game dibuka lagi: **1 jam nyata = 1 hari pasar**, paling banyak **4 jam**, jadi sekali pulang paling banyak 4 malam (`AWAY_HOURS` dan `awayMinutes` di `src/rules/offline.js`). Lama pergi diukur dengan jam server, bukan jam perangkat. Jeda di bawah sekitar 4 menit diabaikan; bangun dan peningkatan juga berjalan selambat ini selama pergi. Sewa, upah, izin, dan keausan ikut berjalan selama itu. Kejadian mendadak tidak muncul. Stok dibeli otomatis hanya kalau **langganan jasa antar** aktif (menu Jasa antar: 1 hari, 1 minggu, 1 bulan, atau 3 bulan waktu game; membeli lagi memperpanjang).

## Mengembangkan

- `npm run dev` menjalankan Worker lokal (port 8787) dan Vite (port 5173).
- `npm run art` membuat ulang lembar sprite (butuh Python dengan `playwright` dan `pillow`, serta Chrome).
- `npm run art:clay` merender ulang sprite 3D (`art/clay/scene.js`) dengan path tracing, lalu menyusun lembarnya. Butuh GPU dan `numpy`; sekitar 12 menit. Bisa per kelompok: `python art/clay/render.py 64 rides`, lalu `npm run art`. PNG di `art/clay/out/` menimpa gambar vektor yang namanya sama.

| Folder | Isi |
|---|---|
| `src/rules/` | Aturan game tanpa DOM, dipakai juga oleh Worker dan tes |
| `src/ui/` | Panel HTML, simpan dan muat |
| `src/game/` | Peta Phaser |
| `src/assets/` | Hasil `npm run art` |
| `art/` | Sumber gambar |

## Tes

`npm test`.

## Progresi

Level pemain (1–100) terbagi 10 pangkat; naik pangkat lewat Malam Ujian. Balai Pasar membatasi level bangunan (1–10), tukang membatasi pekerjaan yang berjalan bersamaan, dan Koin Lentera (hanya dari bermain) mempercepatnya. Rancangannya di `docs/rancangan.md`, aturannya di `src/rules/{progress,balai,perks,market-events,insights}.js`.

Sprite tahapan bangunan dan ikon HUD: `python art/clay/render.py 48 balai,tier2,tier3,tier4` dan `... 96 ui`, lalu pindahkan PNG dari `art/clay/out` ke `src/assets/tier` dan `src/assets/ui`.

## Lahan bebas dan jalan NPC

Bangunan boleh ditaruh di ubin mana saja dalam komplek (aturannya di `src/rules/land.js`): tidak menimpa, depannya kosong, dan semua tetap bisa didatangi dari pintu masuk. NPC menunggu orang di depannya (`src/game/crowd.js`) dan berpakaian sesuai suasana. Sprite bangunan pemasukan: `python art/clay/render.py 64 income`, lalu pindahkan PNG-nya ke `src/assets/tier`. Pakaian: `python art/clay/render.py 48 wear_rain,wear_hot,wear_fest,wear_merdeka` lalu `python art/clay/wear-pack.py`.
