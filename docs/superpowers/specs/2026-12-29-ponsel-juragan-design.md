# Ponsel Juragan

Rancangan, 29 Desember 2026. Pilihan dibuat oleh Claude atas permintaan pemilik ("rancang versi pilihanmu, tanpa tanya jawab"). Tahap 1-4 dikerjakan.

## Tujuan

Ulasan sekarang hanya 3 kalimat di laporan, tanpa tanggapan dan tanpa akibat. Ponsel membuat suara pembeli, karyawan, dan pemasok jadi bahan keputusan siang hari, sebelum pasar buka.

Bukan tujuan: chat bebas ketik, chat real-time, pemasukan baru, sistem reputasi kedua.

## Pendekatan

| Pendekatan | Untung | Rugi |
| --- | --- | --- |
| A. Umpan teks saja di lonceng | kecil, cepat | tidak ada keputusan, cepat diabaikan |
| **B. Lonceng jadi ponsel berisi aplikasi, dikerjakan bertahap (dipilih)** | satu kotak kabar, memakai `buzz`, `factors`, `willing` yang sudah ada | menyentuh banyak UI |
| C. Chat hidup dengan batas waktu balas | ramai | melanggar "tanpa hitung mundur yang menekan" |

## Aturan bersama

- Tidak dibalas atau tidak dibuka = tidak ada akibat.
- Keputusan hanya sebelum jam 17.00.
- Efek hanya ke keramaian, kerelaan bayar, dan harga bahan. Batas 25% dan 40% pemasukan tidak tersentuh.
- Semua yang berbayar lewat `ui.ask`.
- Semua opsional, jadi hanya memberi titik angka di ikon ponsel, tidak masuk "Perlu tindakan". Ini tafsiran atas keputusan HUD ("yang menunggu keputusan ada di Perlu tindakan"); pemilik boleh membalik.

## Bentuk

Tombol lonceng diganti ikon ponsel (ikon clay). Isinya kisi aplikasi; di HP selebar layar. Kabar, Hari ini, Koran Pagi, dan Kalender pindah ke sini tanpa perubahan isi.

```
┌ Ponsel Juragan ─────────┐
│ Kabar  Hari ini  Koran  │
│ Kalender  Ulasan②  Linimasa │
│ Grup Lapak①  Grosir     │
└─────────────────────────┘
```

## Tahap 1: Ulasan (pangkat 3)

- `reviews()` di `progress.js` diperluas: nama pembeli, lapak, jenis keluhan (`habis`, `antre`, `mahal`, `kotor`) atau pujian. Disimpan 10 terakhir. Laporan tetap menampilkan yang malam itu.
- Tiap ulasan dibalas paling banyak sekali, dan hanya ulasan semalam (yang lama tidak bisa ditimbun):

| Balasan | Biaya | Efek pada `buzz` |
| --- | --- | --- |
| Terima kasih / minta maaf | gratis | +0,03 |
| Kirim voucher (keluhan) | Rp10.000 × (kota + 1) | +0,10 |
| Janji perbaiki (keluhan) | gratis | dinilai saat tutup: masalahnya tidak terulang +0,15, terulang −0,10 |

- `buzz` tetap dibatasi −1..1 (paling banyak ±12% pengunjung) dan separuhnya hilang tiap malam, jadi membalas tidak bisa ditimbun. Bintang reputasi tidak diubah.

## Tahap 2: Linimasa (pangkat 3)

- Satu unggahan per hari, menonjolkan satu lapak: pengunjung +8% malam itu (lewat `factors`, jadi ramalan ikut) dan bobot lapak itu ×1,3.
- Risiko: kalau lebih dari 10% pembeli lapak itu pergi karena habis atau antre, `buzz` −0,15. Harga di atas wajar: komentar protes, `buzz` −0,05.
- Komentar muncul besok pagi.
- Promo malam ini mendapat tombol kedua di sini; aturannya tetap `promo()`.

## Tahap 3: Grup Lapak (setelah punya karyawan)

- Pesan karyawan diturunkan dari keadaan (lelah, stok menipis, lapak kotor, listrik), tidak disimpan, seperti Koran Pagi. Tiap pesan punya tombol ke tindakan yang sudah ada (belanja, bersihkan, pindah tugas).
- Satu tindakan baru: "Traktir", sekali sehari, Rp5.000 per karyawan × (kota + 1), tenaga +15.

## Tahap 4: Grosir dan pasar sebelah (mulai hari ke-4)

Keduanya ditentukan dari nomor hari, seperti event pasar.

- **Grosir:** pemasok menawarkan satu bahan 25% lebih murah, ±tiap 3 hari, jumlah terbatas, hari itu saja.
- **Pasar sebelah:** ±tiap 5 hari mengumumkan diskon satu golongan (golongan `TASTES`); kerelaan bayar untuk golongan itu ×0,9 malam itu. Diumumkan pagi, jadi bisa dijawab dengan harga atau promo. Saran harga harus memakai angka yang sama.

## Simpanan

Field baru di `newState()` dan `load()`, direset saat pindah kota: `ulasan` (daftar), `unggah` (`{day, plot}` atau null), `traktir` (hari terakhir), `grosir` (`{day, qty}` terbeli). Simpanan lama mendapat nilai kosong. `moveStall` harus ikut memindahkan `unggah.plot` (ulasan menyimpan jenis lapak, bukan petak).

## Yang tersentuh

`progress.js`, `night.js`, `conditions.js`, `simulation.js`, `economy.js`, `insights.js`, `news.js`, `state.js`, `land.js`, modul baru `src/rules/ponsel.js`; `inbox.js`, `sheets.js`, `hud.js`, `bindings.js`, `report.js`, `index.html`, `style.css`; teks bantuan yang menyebut lonceng; `docs/fitur.md`, `docs/rancangan.md`; tes di `rules.test.js`.

## Diserahkan ke pengerjaan

Teks pesan dan ulasan, nama pembeli, tata letak kisi. Semua angka di atas adalah sasaran awal, disetel lewat simulasi.
