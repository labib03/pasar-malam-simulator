# Lentera Malam

## Menjalankan dengan database

1. Isi `PGPASSWORD` di file `.env` (contoh: `.env.example`). Port PostgreSQL di komputer ini 5433.
2. `npm install`, lalu `npm start` (build otomatis, lalu server menyala).
3. Buka <http://localhost:3000>.

Database `lentera_malam` dan tabelnya dibuat otomatis. Server hanya bisa diakses dari komputer ini dan tidak memakai login.

- Satu cadangan per hari game (Kelola → Cadangan database). Memulihkan hari lama akan menimpa cadangan hari sesudahnya begitu hari itu dimainkan lagi.
- Catatan penjualan semua malam disimpan tanpa batas.
- Kalau database mati, progres tetap tersimpan di browser.

## Tanpa database

Jalankan `npm run build` sekali, lalu buka `dist/index.html` langsung. Progres hanya ada di browser.
`index.html` di folder utama adalah sumbernya dan tidak bisa dibuka langsung.

Browser memisahkan simpanan file dan `localhost`. Untuk memindahkan permainan lama: buka lewat file, **Kelola → Unduh cadangan**, lalu di `localhost` pilih **Muat dari file**.

## Progres saat game ditutup

Dihitung saat game dibuka lagi: 1 menit game untuk tiap setengah detik nyata, paling banyak **8 jam nyata**, yaitu sekitar 56 hari game (`AWAY_HOURS` di `src/rules/offline.js`). Sewa, upah, izin, dan keausan ikut berjalan selama itu. Kejadian mendadak tidak muncul. Stok dibeli otomatis hanya kalau **langganan jasa antar** aktif (menu Jasa antar: 1 hari, 1 minggu, 1 bulan, atau 3 bulan waktu game; membeli lagi memperpanjang).

## Mengembangkan

- `npm run server` di satu terminal (untuk `/api`), `npm run dev` di terminal lain. Keduanya memakai variabel `PORT` yang sama (bawaan 3000), jadi dev server **memakai database yang sama dengan permainanmu**. Untuk mencoba-coba, set `PGDATABASE` lain.
- `npm run art` membuat ulang lembar sprite (butuh Python dengan `playwright` dan `pillow`, serta Chrome).
- `npm run art:clay` merender ulang sprite 3D (`art/clay/scene.js`) dengan path tracing, lalu menyusun lembarnya. Butuh GPU dan `numpy`; sekitar 12 menit. Bisa per kelompok: `python art/clay/render.py 64 rides`, lalu `npm run art`. PNG di `art/clay/out/` menimpa gambar vektor yang namanya sama.

| Folder | Isi |
|---|---|
| `src/rules/` | Aturan game tanpa DOM, dipakai juga oleh server dan tes |
| `src/ui/` | Panel HTML, simpan dan muat |
| `src/game/` | Peta Phaser |
| `src/assets/` | Hasil `npm run art` |
| `art/` | Sumber gambar |

## Tes

`npm test`. Tes server dilewati kecuali `PGTEST=1`; tes itu **mengosongkan** tabel, jadi arahkan `PGDATABASE` ke database khusus tes.

## Progresi

Level pemain (1–100) terbagi 10 pangkat; naik pangkat lewat Malam Ujian. Balai Pasar membatasi level bangunan (1–10), tukang membatasi pekerjaan yang berjalan bersamaan, dan Koin Lentera (hanya dari bermain) mempercepatnya. Rancangannya di `docs/rancangan.md`, aturannya di `src/rules/{progress,balai,perks,market-events,insights}.js`.

Sprite tahapan bangunan dan ikon HUD: `python art/clay/render.py 48 balai,tier2,tier3,tier4` dan `... 96 ui`, lalu pindahkan PNG dari `art/clay/out` ke `src/assets/tier` dan `src/assets/ui`.

## Lahan bebas dan jalan NPC

Bangunan boleh ditaruh di ubin mana saja dalam komplek (aturannya di `src/rules/land.js`): tidak menimpa, depannya kosong, dan semua tetap bisa didatangi dari pintu masuk. NPC menunggu orang di depannya (`src/game/crowd.js`) dan berpakaian sesuai suasana. Sprite bangunan pemasukan: `python art/clay/render.py 64 income`, lalu pindahkan PNG-nya ke `src/assets/tier`. Pakaian: `python art/clay/render.py 48 wear_rain,wear_hot,wear_fest,wear_merdeka` lalu `python art/clay/wear-pack.py`.
