# Rumusan masalah: lima menit pertama pemain baru

29 Desember 2026. Lanjutan dari [benchmark.md](benchmark.md). Belum ada pengamatan pemain, jadi masalahnya masih **dugaan** dari pemeriksaan layar dan kode.

## Pernyataan masalah

Pemain baru yang membuka tautan di HP tanpa konteks tidak diberi urutan yang jelas menuju malam pertama yang menghasilkan uang. Layarnya menampilkan hal yang belum berlaku, sementara petunjuk yang berlaku sekilas atau tersembunyi. Dugaan akibatnya: pemain berhenti sebelum merasakan inti permainan, yaitu berjualan.

**Bagaimana kita bisa** membuat pemain baru selalu tahu satu langkah berikutnya, tanpa memaksa mereka mengikuti tutorial dan tanpa membuat sistem tuntunan kedua?

## Yang sudah diketahui

| Fakta | Dari |
| --- | --- |
| Petunjuk awal hanya satu pesan sekilas dan satu tulisan kecil di lahan | layar 390 px |
| Ketuk lahan langsung membuka daftar bangun, dan "Buka pasar" tanpa lapak ditolak dengan penjelasan. Keduanya sudah baik | dicoba di browser |
| Misi pertama "Punya 2 lapak" hanya terlihat lewat lonceng, tab Kabar | `src/ui/inbox.js` |
| Target Rp150.000.000, lima angka status tanpa label, dan menu Bursa (pangkat 4) tampil sejak awal | layar pertama |
| Daftar bangun menampilkan puluhan hal sekaligus; baris "daya tarik ×1.15, bising ke warga ×2" muncul sebelum pemain paham istilahnya | daftar bangun |
| Satu menit game = 0,5 detik, jadi pagi sampai buka 5,5 menit pada 1×. Ada tombol "Ke sore" | `src/rules/offline.js` |

## Asumsi yang belum diuji

1. Pemain bingung soal urutan bangun, beli bahan, buka. (Mungkin daftar bangun yang menyebut "butuh …" sudah cukup.)
2. Target besar membuat ciut, bukan memancing.
3. Kebanyakan pemain datang dari HP.
4. Pemain tidak membuka lonceng dengan sendirinya.

Belum diketahui: di langkah mana orang berhenti, apakah belanja (pasar induk atau jasa antar) dimengerti, dan apakah jeda sebelum jam 17.00 terasa membosankan.

## Pihak terkait

| Pihak | Kepentingan | Peran |
| --- | --- | --- |
| Pemilik | Santai tetapi menantang, berjualan inti | Memutuskan |
| Pemain baru | Cepat paham, tidak digurui | Diamati |
| Pemain lama | Simpanan utuh, tidak muncul tuntunan ulang | Tidak boleh terganggu |
| 3–5 penguji | Sesi 20 menit | Sumber bukti |

## Batasan

- **Ruang lingkup:** dari muat pertama sampai laporan malam pertama. Di luar itu: tempo pertengahan permainan, akun, pelacak pemakaian, monetisasi.
- **Teknis:** JavaScript, Phaser, HTML/CSS tanpa dependensi baru. Field simpanan baru harus ada di `newState()` dan `load()`. Misi hanya boleh ditambah di akhir `MISSIONS`.
- **Desain:** HP 390 px, gaya pasar malam, Bahasa Indonesia, animasi di bawah 300 ms. Keputusan menunggu ada di "Perlu tindakan", informasi di lonceng.
- **Rancangan:** tuntunan bisa dilewati, tidak muncul untuk simpanan lama, isinya mengikuti hasil pengamatan.

## Prinsip (urut prioritas bila bertabrakan)

1. **Satu langkah berikutnya.** Selalu ada satu tindakan yang jelas. Contoh: "Beli teh & es batu". Bukan: tiga pesan sekaligus. Ongkosnya: pemain cepat melihat lebih sedikit pilihan.
2. **Belajar dengan berjualan.** Ajarkan lewat tindakan nyata, bukan halaman teks. Ongkosnya: istilah lanjutan dijelaskan belakangan.
3. **Tampilkan saat berlaku.** Yang belum bisa dipakai tidak meminta perhatian. Ongkosnya: kedalaman kurang terlihat di awal.
4. **Pakai yang sudah ada.** Misi, "Perlu tindakan", dan lembar yang ada lebih dulu daripada sistem baru.

## Ukuran berhasil

| Ukuran | Sasaran (usulan, belum ada data awal) |
| --- | --- |
| Utama: malam pertama menghasilkan penjualan, tanpa dibantu | 4 dari 5 orang |
| Waktu sampai lapak pertama berdiri | di bawah 2 menit |
| Bisa mengatakan apa yang akan dilakukan besok | 4 dari 5 orang |
| Ingin lanjut sesudah 20 menit | 3 dari 5 orang |
| Penjaga: pemain lama tidak melihat perubahan yang mengganggu | simpanan lama dimuat utuh |

## Submasalah, urut prioritas

| # | Submasalah | Dampak | Usaha | Keyakinan |
| --- | --- | --- | --- | --- |
| 0 | Belum ada bukti: amati 3–5 orang | Tinggi | Kecil | Tinggi |
| 1 | Urutan bangun, belanja, buka tidak dituntun | Tinggi | Sedang | Sedang |
| 2 | Sasaran dekat (Misi) tersembunyi, sasaran jauh menonjol | Sedang | Kecil | Sedang |
| 3 | Hal yang belum berlaku ikut tampil (Bursa, angka status) | Sedang | Kecil | Rendah |
| 4 | Daftar bangun terlalu penuh untuk pilihan pertama | Sedang | Sedang | Rendah |

## Panduan pengamatan

Simpanan baru, HP penguji sendiri, tanpa penjelasan selain "coba mainkan, ucapkan yang kamu pikirkan". Catat: waktu lapak pertama, di mana berhenti atau salah ketuk, apakah lonceng dibuka, apa yang dikira arti angka status. Sesudah 20 menit tanyakan: "Besok mau ngapain?" dan "Mau lanjut?"
