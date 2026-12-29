# Lentera Malam

Game simulasi mengelola pasar malam di browser, berbahasa Indonesia. JavaScript ESM murni (tanpa React, tanpa TypeScript), Phaser 4 untuk peta, HTML/CSS biasa untuk panel, Vite, `node --test`. Simpanan online: Cloudflare Worker + D1 dengan login Google atau sebagai tamu (`worker/`).

## Wajib sebelum menambah atau mengubah fitur

1. Baca [docs/fitur.md](docs/fitur.md): cari fitur yang sudah ada dan lihat kolom **Bersinggungan dengan**.
2. Baca kode fitur itu dan fitur yang bersinggungan. Cari semua pemanggil fungsi yang akan diubah.
3. Kalau sudah ada yang mirip, kembangkan yang itu; jangan membuat sistem kedua.
4. Kalau perubahan menyentuh fitur lain, **perbarui keduanya** dalam pekerjaan yang sama: aturan, tampilan, teks bantuan, saran, laporan, tes.
5. Perbarui `docs/fitur.md` (dan `docs/rancangan.md` bila rancangannya berubah). `docs.test.js` gagal kalau ada modul yang belum tercatat.
6. Kalau permintaan bertentangan dengan keputusan di bawah, sebutkan dulu akibatnya, baru ikuti jawaban pemilik.

## Perintah

| Perintah | Guna |
| --- | --- |
| `npm test` | semua tes; harus lulus sebelum pekerjaan dianggap selesai |
| `npm run dev` | Worker lokal (D1 lokal) + Vite, muat ulang otomatis; game di port 5173 |
| `npm run dev:web` | Vite saja (proxy `/api` ke port `PORT`, bawaan 8787) |
| `npm run server` | hanya Worker lokal |
| `npm start` | build lalu Worker lokal (`.dev.vars`, contoh di `.dev.vars.example`) |
| `npm run deploy` | build, pasang skema, dan unggah ke Cloudflare |
| `npm run build` | hasil di `dist/` |

## Susunan kode

- `src/rules/` aturan game murni: **tanpa Phaser, tanpa DOM**, bisa dijalankan Node. `index.js` mengekspor semuanya; dipakai UI, Worker, dan tes.
- `src/game/` peta Phaser. Logika yang bisa dites (`routes.js`, `crowd.js`) dipisah dari Phaser.
- `src/ui/` panel HTML. Satu objek `ui`; metode ditempel dari berkas lain lewat `index.js`.
- `art/` pembuat aset; `src/assets/` hasilnya. `src/assets/frames.js` dibuat otomatis, jangan diedit.

## Aturan kode

- Angka permainan ada di `src/rules/`, jangan disalin ke UI; UI memanggil fungsi aturan (misalnya `buildCost`, `deliveryCost`, `fairPrice`).
- Nama dan komentar mengikuti gaya yang ada (Indonesia/Inggris campur). Komentar hanya untuk alasan yang tidak terlihat dari kode.
- Semua teks yang dilihat pemain berbahasa Indonesia; uang lewat `rp()`.
- Jangan menambah dependensi atau library komponen.
- Aturan baru yang bercabang atau menyangkut uang punya tes di `rules.test.js`.
- Acak di aturan lewat parameter `random`; hal yang bisa diturunkan dari nomor hari dibuat deterministik (lihat `market-events.js`).

## Simpanan pemain (jangan sampai hilang)

- State ada di `newState()` dan divalidasi `load()` di `src/rules/state.js`. **Setiap field baru harus ditambahkan di keduanya**, kalau tidak hilang saat dimuat.
- `load()` yang menolak simpanan mengembalikan permainan baru. Perubahan bentuk data wajib punya migrasi dan tes; yang sudah dimiliki pemain tidak boleh turun, terkunci, atau hilang.
- `load(JSON.stringify(s))` harus sama dengan `s`.
- Worker memakai aturan yang sama untuk memvalidasi: setelah mengubah bentuk data, Worker harus di-deploy ulang.
- Untuk pengujian pakai Worker lokal (D1 lokal), jangan akun dan alamat produksi: game langsung menyimpan.

## Keputusan desain pemilik

- Gaya HUD "properti pasar malam": papan kayu, tenda bergaris, kertas karcis, ikon clay. Scrollbar tidak boleh terlihat bawaan browser. Layar HP harus tetap bisa dipakai.
- Semua pembelian lewat konfirmasi (`ui.ask` / `ui.askCoins`).
- Santai tetapi menantang: level pemain 1–100 tidak boleh cepat tamat.
- Berjualan adalah inti: pemasukan non-lapak paling banyak 25% laba lapak. Sewa penyewa punya batas sendiri 40% laba lapak; untung dan dividen saham di luar kedua batas, dibatasi lewat modal tertanam.
- Tanpa hukuman bolos, hadiah acak berbayar, atau hitung mundur yang menekan. Pengecualian (28 Desember 2026): skenario kota punya batas malam, dihitung hanya pada malam pasar dibuka; gagal hanya kehilangan hadiah percobaan itu dan bisa diulang.
- HUD: yang menunggu keputusan ada di tumpukan "Perlu tindakan", informasi ada di lonceng.
- Koin Lentera hanya dari bermain; tidak bisa membeli EXP, pangkat, atau kelulusan.
- Pakaian karakter menyatu dengan model (dirender), bukan gambar tempelan.
- Animasi: hanya `transform`/`opacity`, di bawah 300 ms untuk UI, hormati `prefers-reduced-motion`, umpan balik `:active` pada tombol.

## Aset

- Sprite dirender dengan three-gpu-pathtracer lewat `python art/clay/render.py <sampel> <kelompok,...>` (butuh GPU, Chrome, playwright, pillow, numpy). Satu kelompok bisa beberapa menit; jalankan di latar.
- Kelompok di luar lembar peta (`ui`, `balai`, `tier2..4`, `income`) dipindahkan dari `art/clay/out/` ke `src/assets/{ui,tier}/`. Pakaian (`wear_*`) digabung dengan `python art/clay/wear-pack.py`.
- Sesudah memindahkan hasil render ke `src/assets/`, jalankan `python art/compress.py` (palet 256 warna).

## Git

- Jangan bekerja langsung di `main`; buat branch. Commit atau push hanya kalau diminta.
- Jangan commit `.env`, `.dev.vars`, atau `dist/`.

## Selesai berarti

Tes lulus, `npm run build` berhasil, perubahan tampilan sudah dilihat di browser (desktop dan lebar 390 px), dan dokumen diperbarui. Sebutkan terus terang apa yang belum diuji.
