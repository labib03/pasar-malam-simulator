# Rancangan pengembangan Lentera Malam

Disepakati 28 Desember 2026. Dikerjakan bertahap; tiap tahap dicoba dulu sebelum lanjut. Angka jam dan biaya adalah sasaran awal, disetel lewat simulasi.

## Tahap

1. **Ekonomi dan konfirmasi beli.** Ongkir lebih murah (antar 1,05× + Rp3.000, kilat 1,15× + Rp5.000), untung lapak kecil naik sekitar 30%, semua pembelian dikonfirmasi, peringatan stok menampilkan untung, tombol belanja untuk besok.
2. **HUD dan panel.** Gaya properti pasar malam (kayu, tenda, lampion), ikon clay, tanpa library komponen, HP tetap didukung.
3. **Informasi.** Ramalan pembeli sebelum buka dan hitungan langsung, laporan detail, saran bahan, harga, dan bangunan dengan tombol Terapkan.
4. **Progresi.** Lihat di bawah.
5. **Event pasar.** Sekitar 8 event harga bahan dan daya beli, 1–3 hari, diumumkan sehari sebelumnya.
6. **Fitur tambahan.** Target harian, pembeli VIP, ulasan, dekorasi, pencapaian, level karyawan, Koin Lentera.

## Progresi

- **Level pemain 1–100**, 10 pangkat. EXP berhenti di batas pangkat sampai lulus Malam Ujian. EXP dari pembeli terlayani (VIP lebih besar), dikali kepuasan dan kondisi pasar, ditambah ragam, prestasi sekali saja, dan target harian; lapak yang itu-itu saja memberi makin sedikit; offline hanya 20%. Gerbang pangkat bisa meminta reputasi, blok, kota, wahana.
- **Sasaran jam aktif:** pangkat 2 = 6, 3 = 18, 4 = 40, 5 = 70, 6 = 115, 7 = 170, 8–10 = 250–500.
- **Pangkat membuka:** 1 ramalan dan saran, 2 target harian, 3 ulasan, 4 level karyawan, 5 pembeli VIP, 6 dekorasi, 7 pencapaian langka, 8–10 gelar dan bonus besar.
- **Gagal ujian:** hanya biaya pendaftaran hilang, coba lagi 3 malam game kemudian.
- **Balai Pasar Lv1–10** (seperti Town Hall): level bangunan lain tidak boleh melebihinya; menentukan jenis dan jumlah bangunan; Balai Lv N butuh pangkat N−1 (kalau butuh pangkat N, tidak ada upgrade sama sekali di 6 jam pertama).
- **Tukang** 2, bisa sampai 5. Lama kerja: Lv2–3 beberapa jam, Lv4–6 1–2 hari, Lv7–8 3–4 hari, Lv9–10 5–7 hari (waktu game).
- **Bangunan Lv1–10:** harga jual, kecepatan, kapasitas naik; 2 fitur unik per bangunan (Lv5 dan Lv10); 4 bentuk gambar (Lv1, 4, 7, 10), dibuat dari lantai, tiang, dan atap menurut kategori dan ukuran, bukan gambar terpisah per bangunan.
- **Koin Lentera** hanya dari bermain (ujian, pencapaian, level kelipatan 5, target mingguan, event). Untuk percepatan (satu-satunya cara), tukang ke-3 sampai ke-5, dekorasi eksklusif. Tidak bisa membeli EXP, pangkat, atau kelulusan.
- **Simpanan lama:** tidak ada yang turun atau terkunci; Lv3 tetap Lv3 dan Balai mulai di Lv3.

## Penyewa, Bursa, Koran Pagi, dan HUD (28 Desember 2026)

- **HUD:** tumpukan "Perlu tindakan" di kiri; lonceng berisi kabar, Koran Pagi, agenda, dan riwayat; kartu "Sedang berjalan" untuk kurir dan pembangunan; menu bawah Belanja, Kelola (+Saran), Juragan (+Kota), Bursa, Buka pasar. Sejak 29 Desember 2026: Misi yang aktif tampil di tumpukan kiri, dan tombol Bursa baru muncul di pangkat 4.
- **Penyewa:** Kios Sewa terbuka di Balai Lv3 (Rp1,5 juta). Tiga pelamar per hari, sewa tetap atau bagi hasil (15% lebih tinggi tetapi naik-turun dengan pengunjung), tawar naik 10% paling banyak 3 kali, kontrak 7 hari. Kios tanpa penyewa menghasilkan seperti dulu.
- **Bursa:** 5 saham fiktif, pangkat 4, biaya 2% tiap transaksi, dividen tiap 7 hari, modal tertanam Rp1 juta (Balai Lv1) berlipat dua tiap level.
- **Akibat yang diterima pemilik:** total pemasukan non-lapak bisa mencapai 65% laba lapak (25% + 40%), belum termasuk saham.

## Ponsel Juragan (29 Desember 2026)

- Lonceng menjadi ponsel berisi aplikasi. Atas permintaan pemilik, ponsel tampil seperti HP asli (bingkai, bar status, ikon aplikasi); pengecualian dari gaya papan kayu, ikonnya tetap clay. Tahap 1: ulasan yang bisa dibalas. Tahap berikutnya (Linimasa, Grup Lapak, Grosir dan pasar sebelah): `docs/superpowers/specs/2026-12-29-ponsel-juragan-design.md`.
- Balasan hanya untuk ulasan semalam, sebelum buka. Kabar +0,03 (balas), +0,10 (voucher Rp10.000 × kota), janji +0,15 bila ditepati, -0,10 bila tidak. Tidak dibalas tidak berakibat.
- Linimasa (pangkat 3): satu lapak per hari, pengunjung +8% dan bobot lapak ×1,3. Lebih dari 10% pembelinya pergi karena habis atau antre: kabar -0,15; harga di atas wajar: -0,05.
- Grup Lapak (setelah punya karyawan): keluhan diturunkan dari keadaan. Traktir sekali sehari sebelum buka, Rp5.000 per karyawan × kota, tenaga +15.
- Grosir (hari ke-4, ±3 hari sekali): satu bahan 25% di bawah harga pasar induk, maksimal 50 porsi, sebelum buka. Pasar sebelah (±5 hari sekali): kerelaan bayar satu golongan ×0,9.

## Ponsel Juragan (29 Desember 2026)

- Lonceng menjadi ponsel berisi aplikasi. Tahap 1: ulasan yang bisa dibalas. Tahap berikutnya (Linimasa, Grup Lapak, Grosir dan pasar sebelah): `docs/superpowers/specs/2026-12-29-ponsel-juragan-design.md`.
- Balasan hanya untuk ulasan semalam, sebelum buka. Kabar +0,03 (balas), +0,10 (voucher Rp10.000 × kota), janji +0,15 bila ditepati, -0,10 bila tidak. Tidak dibalas tidak berakibat.

## Kejadian malam dan penambah pembeli

- 1–3 kejadian per malam mulai hari ke-3 (minimal 2 lapak); dua atau lebih selalu memuat satu peluang. Pilihan terakhir selalu gratis dan berlaku bila tidak dijawab dalam 60 menit game.
- Mini game: jadwal peluang berpeluang 60% menjadi tantangan berhadiah (rata-rata dua malam sekali, paling banyak sekali semalam, tidak mengulang permainan terakhir). Hadiahnya keramaian sejam +5/10/20/30% menurut skor (batas 0,4 / 0,7 / 1) dan 1 Koin Lentera hanya untuk skor sempurna; tanpa uang, biaya, hukuman, atau hitung mundur. Satu percobaan per kejadian, dicatat saat mulai. Kesulitan naik per kota. Lima masalah (anak, copet, listrik, uang palsu, kebakaran) bisa ditangani sendiri: berhasil berarti selesai gratis tanpa bonus, gagal berarti kembali ke pilihan biasa.
- Promo malam ini: harga dipotong 15%, pengunjung +25%, peluang beli tetap dari harga pasang. Sasaran: laba kira-kira setara, penjualan dan EXP lebih banyak.
- Kabar mulut ke mulut: −1..1, mengubah pengunjung paling banyak ±12%.
- Tamu istimewa: hanya untuk pasar yang dirawat, tiap jenis sekali semalam (VIP pangkat 5 di luar itu). Sasaran: tambahan laba sekitar 10% pada pasar prima.

## Penanggalan

- Hari ke-1 = Minggu, 1 Juli; bulan 30 hari, setahun 360 hari. Hari kelipatan 7 = Sabtu (Malam Minggu).
- 17 Agustus, Malam Lebaran (1 September, tanggal karangan), dan Malam Tahun Baru (30 Desember) setahun sekali; acara lain bergiliran tiap 6 hari.
- Event pasar di kalender hanya sampai besok. Spanduk acara muncul 3 hari sebelum, sehari sebelum, dan pada harinya.

## Fasilitas bertingkat dan hubungan warga

- Pos Karyawan dan Pangkalan Kurir: 5 tingkat, tingkat n butuh Balai 2n, satu per kota.
- Karyawan per tingkat: layanan −6%, lelah −12%. Kurir: 60/50/42/35/28/20 menit (kilat 15/13/12/10/9/7), ongkir −10% per tingkat.
- Warga: Taman Peredam meredam setengah bising kompleknya; genset Lv2+ senyap; Balai Warga +6..+18 per malam.
- Ambang warga: 50 izin 20% lebih murah, 70 kebersihan +15 per malam, 85 pengunjung +8% dan tamu istimewa.

## Siap dicoba orang lain (28 Desember 2026)

Tujuan: publik dan gratis lewat tautan, HP lebih dulu. Urutan:

1. **Cadangan simpanan**: sudah ada ("Unduh cadangan", "Muat dari file" di Kelola).
2. **Pasang di HP dan main tanpa internet** (PWA, tanpa dependensi baru).
3. **Audio**: tombol musik dan efek terpisah, lagu siang dan malam, tetap disintesis.
4. **Publikasi statis** (Cloudflare Pages, tanpa `server.js`), lalu diamati 3–5 orang selama 20 menit.
5. **Tutorial malam pertama**: di dalam permainan, bisa dilewati, tidak muncul untuk simpanan lama; isinya mengikuti hasil pengamatan.
6. **Tahap berikutnya**: simulasi ulang tempo, lalu isi pertengahan dan akhir permainan.

Di luar tahap ini: akun, peringkat, pelacak pemakaian, monetisasi.

## Petugas keliling (28 Desember 2026)

Rancangan lengkap: `docs/superpowers/specs/2026-12-28-petugas-keliling-design.md`. Irisan 1 (kebersihan, satpam) dan irisan 2–3 (medis, manajer stok) dikerjakan.

- Petugas kebersihan mendatangi lapak makanan di bawah kelaikan 70, gratis, juga saat game ditutup. Satpam berangkat sendiri kalau ada copet.
- Waktu tempuh 2..40 menit game menurut jarak ubin (+10 beda komplek); tiap level pos memangkasnya 7%.
- Peningkatan pos berpetugas 3× biaya dan 2× lama.
- Petugas medis (Posko Medis) menjemput yang pingsan tanpa diminta, lalu membawanya ke posko.
- Manajer stok ada di Pangkalan Kurir, mati secara bawaan; menyalakannya lewat konfirmasi (pengecualian dari "semua pembelian dikonfirmasi"). Tiap jam sampai 21.00, stok di bawah seperempat kebutuhan dipesan kurir biasa dengan ongkir. Kios Sewa tidak terlibat. Saat game ditutup manajer tidak belanja (itu bagian langganan jasa antar).

## Pindah dan putar bangunan (28 Desember 2026)

- Tahap 1 (dikerjakan): bangunan bisa dipindah antar komplek, hanya siang hari. Ongkos 10% × harga bangun × level, 1 tukang selama 120 menit, tutup selama dikerjakan, tidak bisa dibatalkan. Lembar "Pindahkan" menampilkan sebelum → sesudah (daya tarik, lapak tertarik, lapak sekomplek, bising). Dalam komplek yang sama tetap gratis dan langsung.
- Tahap 2 (dikerjakan): putar 4 arah asli untuk 34 bangunan (wahana tidak), gratis dan langsung, antrean ikut ke sisi muka. Gambarnya `src/assets/tier/<jenis>_d1..d3.png`: lapak dari set render `putar` (arah 1 cermin arah 0 dengan penjual dicerminkan, arah 2 dan 3 memakai sprite pejalan tampak punggung), fasilitas dan bangunan pemasukan dari set `balik` (bangunan beralas hanya badannya yang diputar; papan nama terbaca dari belakang).

- Saat kebersihan pasar di bawah 60 (`SWEEP_BELOW`), petugas yang tidak punya tugas lapak keliling menyapu di depan bangunan semua komplek. Hanya tontonan; butuh Pos Kebersihan.
- Daftar bangun punya kotak pencarian nama (bersama filter kategori).

## Efek karyawan

- Karyawan segar selalu memangkas layanan minimal 1 menit; Cekatan 12% per bintang, lainnya 6%.
- Ramah menambah pengunjung seluruh pasar 3% per bintang (maksimal 20%). Rapi dan Teliti memperlambat kotor atau aus 25% per bintang (maksimal 90%).

## Ikon Dunia (28 Desember 2026)

- Satu ikon per kota: Stupa Borobudur, Mercusuar, Monas, Menara Kembar, Wat Arun, Taipei 101, Menara Jam. Murni koleksi: tidak menghasilkan uang.
- Terbuka di pangkat 3, pangkat yang sama dengan syarat pindah pertama. Miniatur 100 Koin Lentera (+1% pengunjung di semua kota); kota yang sudah dilewati tetap bisa dibeli.
- Bangunan besar seharga target kota, butuh miniaturnya, hanya bisa dibangun dan tampil di kotanya (+3% di sana).
- Gedung komersial modern memakai nama umum; Merlion dan Sydney Opera House sengaja tidak dipakai (dilindungi).
- Akibat yang diketahui: pemain yang pindah tanpa membangunnya tidak bisa lagi membangun bangunan besar kota itu.

## Peta diperluas dan parkiran bertingkat (28 Desember 2026)

- Komplek 15×11 menjadi 20×14 ubin; jarak antar komplek 1 menjadi 4. Komplek hanya diperbesar, jadi posisi bangunan lama tetap sah tanpa migrasi.
- Parkiran pindah ke barat daya, seberang jalan dari Balai: motor (dulu satu-satunya) dan mobil, masing-masing 3 tingkat (angka di `src/rules/parking.js`). Tingkat 1 langsung jadi, tingkat berikutnya dikerjakan tukang dan parkiran tetap buka.
- Parkiran motor tingkat 1 sama persis dengan yang lama. Uang parkir tambahan (tingkat 2–3 dan mobil) ikut batas 25% pemasukan non-lapak.
- Pengunjung datang berkendara, parkir, berjalan ke komplek, lalu pulang. Hanya tontonan; dimatikan bila pemain meminta gerak dikurangi.
- Semua Ikon Dunia berada di komplek tersendiri di barat Balai Pasar (`ICON_PARK`), tidak lagi tersebar di utara peta.

## Kota yang berbeda dan pos pendukung (28 Desember 2026)

Terinspirasi Age of Empires. Dikerjakan bertahap.

- **Tahap 1 (dikerjakan):** Bengkel, Pos Promosi, Pos Air Minum. Efek hanya di kompleknya sendiri; beberapa pos sejenis sekomplek tidak menumpuk.
- **Tahap 2 (dikerjakan, menunggu dicoba pemilik):** Teluk Biru sebagai percontohan. Set gambar dibuat perender dengan tema (`art/clay/theme.js`: bahan dan warna diganti, ditambah ornamen; bentuk tetap) ke `src/assets/kota1/`, dipakai menggantikan gambar bawaan bernama sama. Simulasi: 10 lapak dengan 2 ikan bakar menjual ±600 porsi dalam 20 malam.
  - Inti bangunan tetap, ditambah 4 jualan khas menggantikan 4 jualan umum. Sidomulyo tidak berubah.
  - Semua bangunan digambar dengan set arsitektur kota (bentuk dasar sama; atap, bahan, warna, ornamen khas). Balai, gapura, rumah latar, hiasan ikut.
  - Pembeli dan penjual memakai pakaian sehari-hari khas kota dengan aksen budaya yang sopan.
  - Satu keuntungan dan satu tantangan per kota; angkanya diusulkan per kota sebelum dipasang.
  - Skenario: cerita, 3 tujuan, 2 kejadian khas, hadiah Koin Lentera. Mulai otomatis saat tiba, batas dalam malam pasar dibuka, gagal bisa diulang setelah 3 malam, hangus bila pindah (diperingatkan), bukan syarat pindah.
  - Bangunan umum yang sudah dibangun pemain tidak hilang.
- **Tahap 3 (dikerjakan):** Kota Raya, Kuala Lumpur, Bangkok, Taipei, Hong Kong. Semua data kota ada di `src/rules/khas.js`; angkanya ditetapkan pelaksana dan boleh disetel.
  - Jualan khas memakai harga yang sama per slot di semua kota.
  - Hiasan hadiah hanya ada di Teluk Biru; kota lain hadiahnya Koin Lentera (80 naik 20 per kota).
  - Lapak khas lima kota baru memakai satu pembangun model generik (`khasStall` di `art/clay/pack2.js`).

## Tantangan, tahap 1: cabang dan biaya (29 Desember 2026)

Keluhan pemilik: uang dan bangunan terlalu cepat terkumpul, permainan monoton.

- Setoran semua cabang paling banyak 25% laba lapak malam itu di kota yang dimainkan. Batas ini berdiri sendiri, di luar batas pemasukan non-lapak (25%) dan sewa (40%). Pemilik menerima bahwa setoran pemain lama turun; uang yang sudah terkumpul tidak diambil. Malam tanpa jualan tidak menerima setoran.
- Upah tambahan penjual mengikuti level: `UPKEEP_PORTIONS` porsi harga wajar (level 1 nol), hanya untuk lapak yang laku malam itu. Sasaran bahan + biaya sekitar 45–50% omzet pada level menengah (simulasi 41–55% untuk level 2–7).
- Harga bangun dan upgrade sengaja belum diubah; dilihat lagi sesudah dicoba.
- Tahap berikutnya: selera pembeli harian, lalu pesanan khusus opsional.

## Tantangan, tahap 2: selera pembeli harian (29 Desember 2026)

- Empat golongan: manis dan es, camilan bakar dan tusuk, makanan berat, permainan dan wahana. Mulai hari ke-3.
- Pagi diberi dua golongan. Malamnya satu laris (bobot pilihan 2×, mau bayar 1,2×) dan satu lesu (0,7×, 0,85×). Ditentukan dari nomor hari, tidak disimpan.
- Ramalan, daftar belanja, dan saran hanya memakai petunjuk (bobot 1,35× untuk keduanya). Jawabannya dibuka di laporan.
- Jumlah pengunjung tidak berubah; yang berubah adalah lapak mana yang mereka pilih. Tahap berikutnya: pesanan khusus opsional.

## Tantangan, tahap 3: pesanan khusus (29 Desember 2026)

- Sekitar tiap tiga hari ada tawaran porsi satu jenis lapak makanan (80% penjualan jenis itu semalam, paling sedikit 15).
- Bayaran 1,25× harga wajar per porsi dan 5 Koin Lentera. Sengaja sedang: keluhan awalnya uang terlalu cepat terkumpul.
- Gagal hanya menghanguskan bahan yang ada di gudang untuk pesanan. Libur atau game ditutup tidak merugikan.

## Simpanan online (29 Desember 2026)

- Atas permintaan pemilik: PostgreSQL dan simpanan di browser diganti Cloudflare Worker + D1 dengan login Google. Akibat yang diterima: wajib online, main tanpa internet hilang.
- Riwayat penjualan hanya 10 malam terakhir, atas permintaan pemilik; tidak ada lagi salinan semua malam di server. Malam terbaik disimpan sebagai `rekor` karena pencapaian memakainya.
- Server hanya menyimpan `sub` akun Google (bukan email atau nama). 15 cadangan per akun. Pengaturan suara tetap di browser.
- Main sebagai tamu (atas permintaan pemilik): sesi anonim di server, bukan simpanan di browser, supaya cadangan, progres offline, dan validasinya satu sistem dengan akun Google. Pasar tamu bisa dipindah ke akun Google yang belum punya pasar; pasar yang sudah ada tidak pernah ditimpa. Akibat yang diterima: data browser dihapus berarti pasar tamu hilang.

## Penghasilan offline dibatasi (31 Desember 2026)

- Atas permintaan pemilik: uang dari offline terlalu cepat terkumpul. Dulu offline secepat main 1× selama 8 jam (56 malam); sekarang 1 jam nyata = 1 hari pasar, paling banyak 4 jam (4 malam, setara ±34 menit main aktif di 1×).
- Hanya waktunya yang dikurangi, bukan uangnya dipotong: sewa, upah, stok, dan dividen tetap satu aturan dengan main aktif.
- Lama pergi diukur dengan jam server, supaya jam perangkat yang dimajukan tidak menghasilkan uang.
- Akibat yang diterima: bangun dan peningkatan yang ditinggal offline juga lebih lambat.

## Lapangan Acara (29 Desember 2026)

- Atas permintaan pemilik: acara terjadwal punya tempat, dibangun dicicil, dan penontonnya mampir ke pasar. Tidak ada jadwal kedua: semuanya diturunkan dari `events.js`.
- Total pengunjung semalam tidak berubah; hanya jamnya bergeser (lengang 19.00–21.00, ramai sesudah bubar). Pasar yang siap melayani antrean lebih untung.
- Dukungan (umbul-umbul, sponsor, pengatur arus) satu per acara. Biayanya mengikuti ramalan omzet: kira-kira impas kalau persiapan acara belum lengkap, sekitar 2–3 kali lipat kalau lengkap. Tidak mendukung tidak merugikan.
