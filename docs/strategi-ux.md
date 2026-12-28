# Strategi UX Lentera Malam

29 Desember 2026. Usulan, belum disetujui pemilik. Tidak mengubah keputusan di `AGENTS.md`. Rincian: [benchmark.md](benchmark.md) (pesaing) dan [masalah-pemain-baru.md](masalah-pemain-baru.md) (masalah, prinsip, ukuran).

## Arah

> Siapa pun yang membuka tautannya di HP bisa menjadi juragan pasar malam yang terasa Indonesia: paham dalam satu malam, masih menemukan hal baru setelah berminggu-minggu, tanpa pernah didesak.

| Pilar | Artinya | Bukan |
| --- | --- | --- |
| Paham dalam satu malam | Selalu ada satu langkah berikutnya | Tutorial panjang |
| Berjualan adalah inti | Tiap sistem terasa pengaruhnya pada malam jualan | Sistem sampingan yang berdiri sendiri |
| Pasar yang hidup | Kota, jajanan, kejadian, orang yang dikenali | Angka di atas peta kosong |
| Santai tanpa desakan | Boleh ditinggal, tanpa iklan atau hukuman | Hitung mundur yang menekan |

**Seperti apa jadinya:** Seorang teman membuka tautan sambil menunggu. Ia menaruh gerobak es teh, diberi tahu bahannya kurang, membelinya, dan sebelum sepuluh menit melihat pembeli pertama antre. Seminggu kemudian ia kembali karena ingin ke Teluk Biru, bukan karena takut kehilangan sesuatu.

## Lanskap singkat

Ruang yang tersedia: simulasi pasar malam Indonesia yang dalam, gratis, dan jalan di HP. Pencarian terbatas tidak menemukan pesaing komersialnya. Yang perlu dikejar adalah kemudahan awal (acuan: Good Pizza, Hay Day). Yang perlu dihindari adalah grind (Mineko's Night Market). Kedalaman sudah cukup, jadi **strategi ini tidak menambah sistem baru**.

## Peta pengalaman

| Fase | Yang dilakukan | Titik sentuh | Perasaan (dugaan) | Hambatan | Peluang |
| --- | --- | --- | --- | --- | --- |
| Tahu | Menerima tautan | Pratinjau tautan | Penasaran | Tidak ada jalur penemuan lain | Judul, gambar, dan satu kalimat di pratinjau |
| Menimbang | Membuka, melihat layar muat | Browser HP | Sabar sebentar | Lama muat di HP belum diukur | Ukur |
| Mulai | Bangun, belanja, buka | Peta, lembar, pesan | Bingung | Urutan tidak dituntun | Tuntunan malam pertama |
| Rutin | Siapkan, jual, baca laporan | HUD, laporan, saran | Terlibat | Banyak hal sekaligus | Tampilkan saat berlaku |
| Lanjut | Pangkat, kota, penyewa, bursa | Juragan, Bursa | Tertantang atau jenuh | Tempo belum diuji | Simulasi tempo dan isi pertengahan |
| Kembali atau pergi | Membuka lagi setelah lama | Dialog "Selama kamu pergi" | Lega | Lupa sedang mengejar apa | Misi atau skenario aktif di dialog itu |
| Mengajak | Bercerita ke teman | Tautan | Bangga | Kemajuan tidak ikut di tautan | Belum dikerjakan; tunggu ada yang mau mengajak |

## Prinsip

Urut prioritas: **satu langkah berikutnya**, **belajar dengan berjualan**, **tampilkan saat berlaku**, **pakai yang sudah ada**. Penjelasannya di rumusan masalah.

## Peluang dan urutan

| Tahap | Isi | Lanjut kalau |
| --- | --- | --- |
| 1. Bisa dicoba | Publikasi statis (sudah direncanakan), pratinjau tautan, amati 3–5 orang | Tahu di langkah mana orang berhenti |
| 2. Malam pertama | Tuntunan bangun, belanja, buka di "Perlu tindakan"; Misi tampil di layar utama; sembunyikan Bursa dan angka status yang belum berlaku | 4 dari 5 orang menjual di malam pertama tanpa dibantu |
| 3. Alasan kembali | Simulasi tempo, isi pertengahan, sasaran aktif di dialog kembali | Penguji mau lanjut setelah beberapa hari |
| 4. Pasar yang hidup | Pedagang dan pelanggan bernama, dikembangkan dari penyewa dan tamu istimewa | Ada bukti pemain mengingat atau menanyakan orangnya |

**Tidak dikerjakan sekarang:** sistem permainan baru, akun, peringkat, fitur sosial, pelacak pemakaian, monetisasi.

## Ukuran

| Ukuran | Cara | Sasaran (usulan) |
| --- | --- | --- |
| **Utama:** malam pertama menjual tanpa dibantu | Pengamatan | 4 dari 5 |
| Waktu sampai lapak pertama | Pengamatan | di bawah 2 menit |
| Tahu apa yang dikejar besok | Tanya | 4 dari 5 |
| Membuka lagi sendiri dalam 3 hari | Tanya sesudahnya | 2 dari 5 |

Lima orang hanya cukup untuk menemukan hambatan, bukan membuktikan angka.

## Brief tahap 1 dan 2

- **Masalah:** pemain baru tidak diberi urutan jelas menuju malam pertama yang menghasilkan.
- **Untuk siapa:** pemain kasual berbahasa Indonesia di HP (dugaan). Pemain lama tidak boleh terganggu.
- **Hasil:** tautan publik, catatan pengamatan, lalu tuntunan yang bisa dilewati.
- **Batasan:** tanpa dependensi baru; simpanan lama utuh dan tidak melihat tuntunan; 390 px; `npm test` dan `npm run build` lulus.
- **Risiko:** tuntunan dibuat sebelum pengamatan bisa memperbaiki masalah yang salah. Publikasi statis menyimpan hanya di browser, jadi penguji kehilangan progres kalau datanya terhapus.
- **Jadwal:** tidak ditetapkan; tiap tahap dicoba dulu sebelum lanjut.

## Menunggu keputusan pemilik

1. Arah dan empat pilar di atas sesuai?
2. ~~Amati dulu atau langsung?~~ Diputuskan 29 Desember 2026: Misi ditampilkan dan Bursa disembunyikan sekarang.
3. Siapa 3–5 pengujinya?
