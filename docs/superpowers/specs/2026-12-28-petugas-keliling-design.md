# Petugas keliling, irisan 1: petugas kebersihan dan satpam

Status: dikerjakan (irisan 1). Tanggal: 28 Desember 2026.

## Tujuan

Pemilik merasa pasar statis: hanya bangunan dan klik, jadi monoton. Fasilitas harus punya orang yang bergerak, bekerja, dan hasilnya terlihat.

## Sasaran dan bukan sasaran

- Sasaran: petugas berjalan dari posnya, efek berlaku setelah sampai, letak pos berpengaruh.
- Bukan sasaran: medis dan manajer stok (irisan 2 dan 3), perbaikan efek karyawan (pekerjaan terpisah), kejadian baru, upah petugas.
- Gagal kalau: petugas cuma mondar-mandir tanpa akibat, atau pemain jadi harus lebih sering mengeklik.

## Pendekatan

| Pendekatan | Untung dan rugi |
| --- | --- |
| A. Hiasan | Cepat dan aman, tetapi permainan tidak berubah |
| **B. Petugas benar-benar bekerja (dipilih pemilik)** | Gerak punya arti dan letak pos penting; aturan, simpanan, dan keseimbangan ikut berubah |
| C. Pemain turun tangan sendiri | Interaktif, tetapi menambah klik |

## Aturan (`src/rules/`, modul baru `crew.js`)

Angka di bawah adalah sasaran awal.

**Jarak.** Waktu tempuh = jarak ubin antara pos dan tujuan (selisih kolom + selisih baris), 1 menit game per ubin, ditambah 10 menit kalau beda komplek. Minimal 2, maksimal 40 menit.

**Petugas kebersihan.** Setiap Pos Kebersihan yang selesai dibangun punya satu petugas.
- Kalau menganggur, ia memilih lapak makanan paling kotor dengan `kondisi` di bawah 70 yang belum dituju petugas lain.
- Setelah perjalanan, ia bekerja 15 menit, lalu `kondisi` lapak itu jadi 100. Gratis.
- Bekerja kapan saja, termasuk siang dan saat game ditutup (lewat `tick`).
- Berangkat lagi dari posnya (perjalanan pulang tidak dihitung).
- Waktu tempuh dan kerja di atas adalah untuk Lv1; level pos mempercepatnya.
- Lapak yang dibongkar atau sudah bersih membatalkan tugas.
- Efek lama Pos Kebersihan (+45 kebersihan pasar tiap malam) tetap.
- Tombol "Bersihkan" berbayar tetap ada, untuk yang mau seketika.

**Satpam.** Kalau kejadian copet muncul dan ada Pos Keamanan, satpam dari pos terdekat berangkat sendiri.
- Saat ia sampai di tempat adegan kejadian (depan komplek pertama), kejadian selesai dengan hasil pilihan `satpam` yang sudah ada (gratis, reputasi +0,5).
- Pemain tetap boleh memilih lebih dulu lewat tombol yang ada.
- Pilihan "Kerahkan petugas pos keamanan" tetap ada dan berlaku seketika.
- Kejadian tidak muncul saat game ditutup, jadi tidak ada perubahan offline.
- Preman dan razia tetap keputusan pemain.

**Peningkatan pos.** Bangunan yang punya petugas lebih sulit ditingkatkan daripada bangunan lain (permintaan pemilik). Berlaku untuk Pos Kebersihan dan Pos Keamanan; Posko Medis menyusul di irisan 2.
- Biaya peningkatan 3× dan lama pengerjaan 2× dari rumus biasa. Harga bangun tidak berubah.
- Imbalannya: tiap level di atas 1 memangkas waktu tempuh 7% (Lv10 sekitar 63% dari Lv1 hilang). Untuk petugas kebersihan, waktu bekerja dipangkas sama.
- Level yang sudah dimiliki tidak berubah. Peningkatan yang sedang berjalan selesai dengan waktu lamanya.
- Level maksimal, syarat Balai, dan fitur unik Lv5/Lv10 tetap.

**Simpanan.** Tugas petugas kebersihan disimpan di bangunan posnya (`job: { plot, left }`), waktu tiba satpam di `incident`. Keduanya divalidasi di `load()`; isi yang rusak dibuang tanpa membuang bangunan. Simpanan lama tidak punya field ini dan berjalan seperti biasa. `load(JSON.stringify(s))` harus sama dengan `s`.

## Tampilan (`src/game/`)

- Petugas berjalan di jalur yang sama dengan pembeli (`routes.js`, `pathTo`), posisinya mengikuti sisa menit tugas, jadi benar pada kecepatan apa pun dan setelah muat ulang.
- Bekerja: petugas berdiri di depan lapak dengan efek sapuan; selesai: kilau kecil dan noda hilang.
- Menganggur: berdiri di depan pos.
- `prefers-reduced-motion`: petugas langsung berada di tujuan.
- Satpam memakai gambar `satpam` di `cast.png`. Petugas kebersihan perlu karakter baru di `CAST` (dirender, butuh GPU); adegan copet yang ada dipakai untuk pengejarannya.

## Teks

Lembar Pos Kebersihan dan Pos Keamanan menjelaskan apa yang dilakukan petugas dan sedang menuju mana. Keterangan `effect` di `GOODS` diperbarui. Tidak ada notifikasi tiap kali membersihkan.

## Bersinggungan

`simulation.js` (`tick`), `state.js`, `stalls.js` (bongkar), `incidents.js`, `scenes.js`, `world.js`, `sheets.js`, `insights.js` dan peringatan "lapak kotor" di `night.js`, `art/clay/`, `docs/fitur.md`, `docs/rancangan.md`.

## Pemeriksaan

- Tes aturan: pemilihan lapak, dua petugas tidak menuju lapak yang sama, efek baru berlaku setelah sampai, tugas batal saat lapak dibongkar, satpam menyelesaikan copet, simpan lalu muat di tengah tugas, simpanan lama.
- Browser: desktop dan lebar 390 px.

## Akibat yang perlu disadari

- Pos Kebersihan (Rp100.000) jadi jauh lebih berharga: menghemat biaya bersihkan Rp10.000 per lapak.
- Copet jadi otomatis kalau ada pos, jadi satu keputusan pemain berkurang.

## Diserahkan ke pelaksana

Bentuk efek sapuan dan kilau, rupa petugas kebersihan, penempatan fungsi di dalam modul.
